import { isDeepStrictEqual } from "node:util";
import type { AgentEventPort } from "../extensions/agent-events.js";
import {
  finishAgentModelResponse,
  prepareAgentModelRequest,
  syntheticModelEvents,
} from "../extensions/agent-provider.js";
import {
  normalizeProviderError,
  ProviderError,
  providerErrorDiagnostic,
  providerErrorFromEvent,
} from "../providers/errors.js";
import type {
  ProviderAdapter,
  ProviderRequest,
  StreamEvent,
  TokenUsage,
} from "../types/domain.js";
import { RuntimeError } from "./errors.js";
import type { RuntimeEventBus } from "./events.js";
import {
  PROVIDER_IDLE_TIMEOUT_MS,
  retryProviderStream,
} from "./provider-stream.js";
export type AssistantTurn = Extract<StreamEvent, { type: "turn_complete" }>;
/**
 * Hooks do not attest cache boundaries. They may still add guidance without
 * invalidating a real tool image: require the authentic call/result unit and
 * the complete request-only suffix to remain at the end in their original order.
 */
function historyForToolDelivery(
  original: ProviderRequest,
  final: ProviderRequest,
) {
  if (original.historyLength === undefined) return final.messages;
  if (final.historyLength !== undefined || original.messages === final.messages)
    return final.messages.slice(0, original.historyLength);
  const end = original.historyLength;
  const last = original.messages[end - 1];
  if (!last?.content.some((block) => block.type === "tool_result")) return [];
  let start = end - 1;
  while (start > 0 && original.messages[start]?.role !== "assistant") start--;
  const unitAndSuffix = original.messages.slice(start);
  if (
    !isDeepStrictEqual(
      final.messages.slice(-unitAndSuffix.length),
      unitAndSuffix,
    )
  )
    return [];
  return final.messages.slice(
    0,
    final.messages.length - (original.messages.length - end),
  );
}

export class TurnRunner {
  constructor(
    readonly provider: ProviderAdapter,
    private readonly events: RuntimeEventBus,
    private readonly hooks?: AgentEventPort,
    private readonly finalize?: (
      request: ProviderRequest,
      estimated: number,
    ) => Promise<{ request: ProviderRequest; estimated: number }>,
    private readonly providerIdleTimeoutMs = PROVIDER_IDLE_TIMEOUT_MS,
    private readonly takeToolImages?: import("./agent-runtime.js").RuntimeTools["takeToolImages"],
  ) {}
  async run(
    request: ProviderRequest,
    estimatedInputTokens: number,
    previewText = false,
  ): Promise<AssistantTurn> {
    const started = performance.now();
    let observedUsage: TokenUsage | undefined;
    let completed: AssistantTurn | undefined;
    const filterText = !!this.hooks?.has("model.response");
    try {
      const context = {
        sessionId: this.events.sessionId,
        turnId: this.events.turnId,
      };
      const original = request;
      const prepared = await prepareAgentModelRequest(
        request,
        this.hooks,
        context,
      );
      request = prepared.request;
      if (this.finalize) {
        const final = await this.finalize(request, estimatedInputTokens);
        request = final.request;
        estimatedInputTokens = final.estimated;
      }
      const history = historyForToolDelivery(original, request);
      await this.events.emit({
        type: "provider_request_started",
        estimatedInputTokens,
        maxOutputTokens: request.maxTokens,
        ...(history
          .at(-1)
          ?.content.some((block) => block.type === "tool_result")
          ? { afterToolResults: true }
          : {}),
      });
      if (request.signal?.aborted)
        throw new ProviderError("cancelled", "Provider request cancelled.");
      if (!prepared.synthetic && this.takeToolImages) {
        const toolImages = await this.takeToolImages(history);
        if (toolImages) request = { ...request, toolImages };
      }
      let preparingTool = false;
      let hasPreview = false;
      for await (const event of prepared.synthetic
        ? syntheticModelEvents(prepared.synthetic)
        : retryProviderStream(this.provider, request, {
            idleTimeoutMs: this.providerIdleTimeoutMs,
            previewText: previewText && !filterText,
            onRetry: async (failure, waitMs) => {
              preparingTool = false;
              if (hasPreview) {
                hasPreview = false;
                await this.events.emit({
                  type: "provider_response_recovery",
                  errorCode: failure.code,
                });
              }
              await this.events.emit({
                type: "provider_request_retrying",
                errorCode: failure.code,
                upstreamCode: failure.upstreamCode,
                providerStatus: failure.status,
                retryAfterMs: failure.retryAfterMs,
                durationMs: waitMs,
                usage: failure.usage,
                model: request.model,
              });
            },
          })) {
        if (event.type === "error" && event.usage) observedUsage = event.usage;
        if (event.type === "turn_complete" && !completed)
          observedUsage = event.usage;
        if (request.signal?.aborted)
          throw new ProviderError("cancelled", "Provider request cancelled.");
        if (event.type === "error") {
          throw providerErrorFromEvent(event);
        }
        if (event.type === "tool_delta") {
          if (!preparingTool)
            await this.events.emit({ type: "provider_tool_delta" });
          preparingTool = true;
          continue;
        }
        preparingTool = false;
        if (event.type === "text_delta" && !filterText) {
          hasPreview = previewText;
          await this.events.emit({
            type: "provider_text_delta",
            text: event.text,
          });
        } else if (event.type === "thinking_start")
          await this.events.emit({ type: "provider_thinking_delta" });
        else if (event.type === "thinking_delta")
          await this.events.emit({
            type: "provider_thinking_delta",
            text: event.text,
          });
        else if (event.type === "turn_complete") {
          if (completed)
            throw new ProviderError(
              "transport",
              "Multiple terminal messages in one stream.",
            );
          completed = event;
        }
      }
      if (completed?.message.role !== "assistant")
        throw new ProviderError(
          "transport",
          "Provider stream ended without a final assistant message.",
        );
      if (["length", "max_tokens"].includes(completed.stopReason))
        throw new ProviderError(
          "output_truncated",
          "Ответ провайдера обрезан по лимиту токенов; неполные вызовы инструментов не выполнены.",
        );
      // Commentary preceding a missing call is not a finished task.
      if (
        ["tool_use", "tool_calls"].includes(completed.stopReason) &&
        !completed.message.content.some((block) => block.type === "tool_use")
      )
        throw new ProviderError(
          "invalid_tool_arguments",
          "Провайдер сообщил о вызове инструмента, но не передал сам вызов.",
        );
      completed = await finishAgentModelResponse(
        completed,
        this.hooks,
        context,
        request.signal,
      );
      if (filterText)
        for (const block of completed.message.content)
          if (block.type === "text")
            await this.events.emit({
              type: "provider_text_delta",
              text: block.text,
            });
    } catch (error) {
      if (
        error instanceof RuntimeError &&
        (error.code.startsWith("EXTENSION_") ||
          error.code.startsWith("SUBAGENT_"))
      ) {
        if (observedUsage)
          await this.events.emit({
            type: "extension_notice",
            usage: observedUsage,
            model: request.model,
          });
        throw error;
      }
      const failure = normalizeProviderError(error, request.signal);
      await this.events.emit({
        type: "provider_failed",
        errorCode: failure.code,
        upstreamCode: failure.upstreamCode,
        providerStatus: failure.status,
        retryAfterMs: failure.retryAfterMs,
        text: providerErrorDiagnostic(failure),
        usage: observedUsage,
        model: request.model,
        durationMs: performance.now() - started,
      });
      throw failure;
    }
    // A completion listener can fail after the recorder has accepted the usage.
    // Keep that path outside the provider failure handler.
    await this.events.emit({
      type: "provider_turn_completed",
      message: completed.message,
      usage: completed.usage,
      model: request.model,
      durationMs: performance.now() - started,
    });
    return completed;
  }
}
