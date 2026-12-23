import OpenAI from "openai";
import { z } from "zod";
import { imageLabel } from "../../media/image-attachment.js";
import { enterpriseFetch } from "../../network/fetch.js";
import type {
  ChatContent,
  ChatMessage,
  ModelInfo,
  ProviderAdapter,
  ProviderRequest,
  StreamEvent,
  TokenUsage,
  ToolDefinition,
} from "../../types/domain.js";
import { ToolNameSchema } from "../../types/domain.js";
import type {
  ModelCapabilities,
  ReasoningEffortCapability,
} from "../capabilities.js";
import type { ProviderDriver } from "../contracts.js";
import {
  normalizeProviderError,
  ProviderError,
  providerErrorEvent,
} from "../errors.js";
import { loadImageInputs } from "../image-input.js";
import { catalogModelLimits, modelInfo } from "../model-metadata.js";
import {
  hasExplicitOpenAICache,
  openAICacheMark,
  stableCacheEnds,
} from "../prompt-cache.js";
import { responsesInput } from "../responses-input.js";
import { responsesOutput } from "../responses-output.js";
import {
  normalizeStreamError,
  type OpenAIStreamUsage,
  parseOpenAIStreamChunk,
} from "../stream-validation.js";
import { parseToolArguments } from "../tool-arguments.js";
import { ProviderToolNames } from "../tool-names.js";
import { reasoningEffortOptions } from "./reasoning-effort.js";

const effortLevels = [
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;
type Effort = (typeof effortLevels)[number];
const standardEffort = {
  levels: ["low", "medium", "high"],
  defaultLevel: "medium",
};
const gpt5Effort = {
  ...standardEffort,
  levels: ["minimal", ...standardEffort.levels],
};
const gpt51Effort = {
  levels: ["none", ...standardEffort.levels],
  defaultLevel: "none",
};
const gpt52Effort = {
  ...gpt51Effort,
  levels: [...gpt51Effort.levels, "xhigh"],
};
const gpt55Effort = { ...gpt52Effort, defaultLevel: "medium" };
const gpt56Effort = { ...gpt55Effort, levels: [...gpt55Effort.levels, "max"] };
// Exact Chat Completions IDs with documented effort and tool calling.
// https://developers.openai.com/api/docs/models
const nativeEffort = new Map<string, ReasoningEffortCapability>([
  ...["o1", "o3", "o3-mini", "o4-mini"].map(
    (id) => [id, standardEffort] as const,
  ),
  ...[
    "gpt-5",
    "gpt-5-mini",
    "gpt-5-nano",
    "gpt-5-2025-08-07",
    "gpt-5-mini-2025-08-07",
    "gpt-5-nano-2025-08-07",
  ].map((id) => [id, gpt5Effort] as const),
  ["gpt-5.1", gpt51Effort],
  ["gpt-5.1-2025-11-13", gpt51Effort],
  ...[
    "gpt-5.2",
    "gpt-5.2-2025-12-11",
    "gpt-5.4",
    "gpt-5.4-mini",
    "gpt-5.4-nano",
  ].map((id) => [id, gpt52Effort] as const),
  ["gpt-5.5", gpt55Effort],
  ["gpt-5.6", gpt56Effort],
  ["gpt-5.6-sol", gpt56Effort],
]);

export interface OpenAIAdapterOptions {
  maxRetries?: number;
  timeoutMs?: number;
  fetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  apiKey?: string;
  baseUrl?: string;
  providerId?: string;
  includeUsage?: boolean;
  tokenLimitFallback?: boolean;
  allowModelMetadata?: boolean;
  imageInputModels?: string[];
  reasoningEffort?: Record<string, { levels: Effort[]; defaultLevel?: Effort }>;
}

/** prompt_tokens already contains cached tokens in OpenAI completions. */
export function normalizeOpenAIUsage(
  usage: OpenAIStreamUsage,
  previous?: TokenUsage,
): TokenUsage {
  const inputTokens = usage.prompt_tokens ?? previous?.inputTokens ?? 0;
  return {
    inputTokens,
    contextInputTokens: inputTokens,
    outputTokens: usage.completion_tokens ?? previous?.outputTokens ?? 0,
    cacheReadTokens:
      usage.prompt_tokens_details?.cached_tokens ?? previous?.cacheReadTokens,
    cacheCreationTokens:
      usage.prompt_tokens_details?.cache_write_tokens ??
      previous?.cacheCreationTokens,
  };
}

export class OpenAIProtocolAdapter implements ProviderAdapter {
  readonly kind: string;
  readonly providerId: string;
  private readonly options: OpenAIAdapterOptions;
  private readonly client: OpenAI;
  private metadata?: Promise<ModelInfo[]>;
  private usageSupported = true;

  constructor(options: OpenAIAdapterOptions = {}) {
    this.options = options;
    this.kind = this.providerId = options.providerId ?? "openai";
    this.client = new OpenAI({
      apiKey: options.apiKey,
      baseURL: options.baseUrl,
      maxRetries: options.maxRetries ?? 2,
      timeout: options.timeoutMs ?? 600_000,
      fetch: options.fetch ?? enterpriseFetch,
    });
  }

  private get nativeEndpoint() {
    return (
      this.providerId === "openai" &&
      this.client.baseURL.replace(/\/$/, "") === "https://api.openai.com/v1"
    );
  }
  private explicitCache(request: ProviderRequest) {
    return this.nativeEndpoint &&
      hasExplicitOpenAICache(request.model) &&
      !request.purpose &&
      request.historyLength !== undefined
      ? stableCacheEnds(request)
      : undefined;
  }

  /**
   * Создаёт стриминговый completion. Для совместимых шлюзов при 400
   * на параметр лимита токенов повторяет запрос один раз с другим именем
   * параметра: часть шлюзов принимает только `max_tokens`, часть
   * (новые модели OpenAI) — только `max_completion_tokens`. AgentRouter —
   * такой же шлюз (Claude-модели за ним понимают только `max_tokens`),
   * поэтому повтор включён и для него; настоящий OpenAI — без повтора.
   */
  private async createCompletionStream(
    request: ProviderRequest,
    useLegacyMaxTokens: boolean,
    includeUsage = this.usageSupported && (this.options.includeUsage ?? true),
  ): Promise<AsyncIterable<unknown>> {
    const ends = this.explicitCache(request);
    const params: OpenAI.Chat.Completions.ChatCompletionCreateParamsStreaming =
      {
        model: request.model,
        ...(request.reasoningEffort !== undefined
          ? { reasoning_effort: request.reasoningEffort as Effort }
          : {}),
        stream: true,
        ...(ends
          ? { prompt_cache_options: { mode: "explicit" as const } }
          : {}),
        messages: toOpenAIMessages(
          request.system,
          request.messages,
          await loadImageInputs(request.messages, request.signal),
          ends,
        ),
        ...(request.tools.length
          ? { tools: toOpenAITools(request.tools) }
          : {}),
        ...(includeUsage ? { stream_options: { include_usage: true } } : {}),
        ...(request.maxTokens === undefined
          ? {}
          : useLegacyMaxTokens
            ? { max_tokens: request.maxTokens }
            : { max_completion_tokens: request.maxTokens }),
      };
    try {
      return await this.client.chat.completions.create(params, {
        signal: request.signal,
        ...(request.transport
          ? {
              maxRetries: request.transport.maxRetries,
              ...(request.transport.timeoutMs === undefined
                ? {}
                : { timeout: request.transport.timeoutMs }),
            }
          : {}),
      });
    } catch (error) {
      if (
        request.transport?.compatibilityRetries === false ||
        normalizeProviderError(error, request.signal).code !== "bad_request"
      )
        throw error;
      if (
        includeUsage &&
        error instanceof OpenAI.APIError &&
        error.status === 400 &&
        /stream_options|include_usage/i.test(error.message) &&
        takeCompatibilityRetry(request)
      ) {
        this.usageSupported = false;
        return this.createCompletionStream(request, useLegacyMaxTokens, false);
      }
      if (
        !useLegacyMaxTokens &&
        request.maxTokens !== undefined &&
        this.options.tokenLimitFallback &&
        isTokenLimitError(error) &&
        takeCompatibilityRetry(request)
      ) {
        return this.createCompletionStream(request, true, includeUsage);
      }
      throw error;
    }
  }

  async *streamChat(request: ProviderRequest): AsyncIterable<StreamEvent> {
    const names = new ProviderToolNames(request.tools, request.messages);
    const wireRequest = {
      ...request,
      tools: names.tools(request.tools),
      messages: names.messages(request.messages),
    };
    let observedUsage: TokenUsage | undefined;
    try {
      if (
        request.toolImages?.size &&
        (await this.getCapabilities(request.model)).toolImages
      ) {
        yield* this.streamImageResponse(request, names);
        return;
      }
      const stream = await this.createCompletionStream(wireRequest, false);
      const toolCalls = new Map<
        number,
        { id: string; name: string; arguments: string }
      >();
      let text = "";
      let usage: TokenUsage = { inputTokens: 0, outputTokens: 0 };
      let finishReason = "end_turn";
      let terminated = false;
      let refused = false;

      for await (const value of stream) {
        if (request.signal?.aborted)
          throw new ProviderError("cancelled", "Provider request cancelled.");
        const chunk = parseOpenAIStreamChunk(value);
        if (chunk.usage) {
          usage = normalizeOpenAIUsage(chunk.usage, observedUsage);
          observedUsage = usage;
        }
        const choice = chunk.choices?.[0];
        if (!choice) continue;
        if (
          terminated &&
          (choice.finish_reason ||
            choice.delta.content ||
            choice.delta.refusal ||
            reasoningText(choice.delta) ||
            choice.delta.tool_calls?.length)
        )
          throw new ProviderError(
            "transport",
            "Provider emitted data after its terminal message.",
          );
        if (choice.finish_reason) terminated = true;
        if (choice.delta.refusal) {
          text += choice.delta.refusal;
          refused = true;
          finishReason = "refusal";
        }
        finishReason = refused
          ? "refusal"
          : (normalizeFinishReason(choice.finish_reason) ?? finishReason);
        const reasoning = reasoningText(choice.delta);
        if (reasoning) yield { type: "thinking_delta", text: reasoning };
        if (choice.delta.content) {
          text += choice.delta.content;
          yield { type: "text_delta", text: choice.delta.content };
        }
        for (const call of choice.delta.tool_calls ?? []) {
          const index = call.index;
          const current = toolCalls.get(index) ?? {
            id: "",
            name: "",
            arguments: "",
          };
          if (
            (call.id && current.id && call.id !== current.id) ||
            (call.function?.name &&
              current.name &&
              call.function.name !== current.name)
          )
            throw new ProviderError(
              "transport",
              "Provider changed a tool call ID or name during streaming.",
            );
          if (call.id) current.id = call.id;
          if (call.function?.name) current.name = call.function.name;
          if (call.function?.arguments)
            current.arguments += call.function.arguments;
          toolCalls.set(index, current);
          if (call.function?.arguments || call.function?.name)
            yield { type: "tool_delta" };
        }
      }

      if (request.signal?.aborted)
        throw new ProviderError("cancelled", "Provider request cancelled.");
      if (!terminated)
        throw new ProviderError(
          "transport",
          "Provider stream ended without a finish marker.",
          undefined,
          true,
        );
      if (finishReason === "length")
        throw new ProviderError(
          "output_truncated",
          "Ответ провайдера обрезан по лимиту токенов. Неполные вызовы инструментов не выполнены; большую правку нужно разбить на части.",
        );
      const content: ChatContent[] = text ? [{ type: "text", text }] : [];
      const ids = new Set<string>();
      for (const [, call] of [...toolCalls.entries()].sort(
        ([a], [b]) => a - b,
      )) {
        const parsedName = ToolNameSchema.safeParse(names.domain(call.name));
        if (!parsedName.success || !call.id || ids.has(call.id))
          throw new ProviderError(
            "transport",
            "Malformed provider tool call: missing or duplicate ID, or invalid name.",
          );
        ids.add(call.id);
        const input = parseToolArguments(call.arguments, call.name);
        content.push({
          type: "tool_use",
          id: call.id,
          name: parsedName.data,
          input,
        });
      }

      for (const item of content) {
        if (item.type === "tool_use")
          yield {
            type: "tool_call",
            call: { id: item.id, name: item.name, input: item.input },
          };
      }
      yield {
        type: "turn_complete",
        message: { role: "assistant", content },
        stopReason: finishReason,
        usage,
        usageObserved: observedUsage !== undefined,
      };
    } catch (error) {
      const failure = normalizeStreamError(error, request.signal);
      if (failure.code === "quota_exhausted")
        failure.message = "Квота провайдера исчерпана.";
      else if (!(error instanceof SyntaxError))
        failure.message = formatOpenAIError(error);
      yield providerErrorEvent(failure, observedUsage);
    }
  }

  // Chat Completions tool messages are text-only. Use native Responses for
  // the single turn containing an opted-in image, preserving tool call IDs.
  private async *streamImageResponse(
    request: ProviderRequest,
    names: ProviderToolNames,
  ): AsyncIterable<StreamEvent> {
    const ends = this.explicitCache(request);
    const input = responsesInput(
      request,
      names,
      await loadImageInputs(request.messages, request.signal),
      true,
      ends,
    );
    if (ends)
      input.unshift({
        role: "developer",
        content: [
          { type: "input_text", text: request.system, ...openAICacheMark },
        ],
      });
    const stream = await this.client.responses.create(
      {
        stream: true,
        store: false,
        ...(ends
          ? { prompt_cache_options: { mode: "explicit" as const } }
          : { instructions: request.system }),
        model: request.model,
        input: input as unknown as OpenAI.Responses.ResponseInput,
        ...(request.maxTokens ? { max_output_tokens: request.maxTokens } : {}),
        ...(request.reasoningEffort
          ? { reasoning: { effort: request.reasoningEffort as Effort } }
          : {}),
        tools: names.tools(request.tools).map((tool) => ({
          type: "function" as const,
          name: tool.name,
          description: tool.description,
          parameters: tool.inputSchema,
          strict: false,
        })),
      },
      {
        signal: request.signal,
        maxRetries: request.transport?.maxRetries ?? 0,
        timeout:
          request.transport?.timeoutMs ?? this.options.timeoutMs ?? 600000,
      },
    );
    let text = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") {
        text += event.delta;
        yield { type: "text_delta", text: event.delta };
      }
      if (event.type === "response.incomplete")
        throw new ProviderError(
          "output_truncated",
          "Ответ OpenAI не завершён.",
        );
      if (event.type === "error" || event.type === "response.failed")
        throw new ProviderError("transport", "Ошибка обработки снимка OpenAI.");
      if (event.type !== "response.completed") continue;
      const response = event.response;
      const {
        content,
        text: finalText,
        hasCalls,
      } = responsesOutput(
        response.output.filter(
          (item) => item.type === "message" || item.type === "function_call",
        ),
        names,
      );
      if (
        response.status !== "completed" ||
        !finalText.startsWith(text) ||
        (!finalText && !hasCalls)
      )
        throw new ProviderError("transport", "Неполный ответ OpenAI.");
      if (finalText !== text)
        yield { type: "text_delta", text: finalText.slice(text.length) };
      for (const block of content)
        if (block.type === "tool_use")
          yield {
            type: "tool_call",
            call: { id: block.id, name: block.name, input: block.input },
          };
      const usage = response.usage;
      yield {
        type: "turn_complete",
        message: { role: "assistant", content },
        stopReason: hasCalls ? "tool_use" : "end_turn",
        usage: {
          inputTokens: usage?.input_tokens ?? 0,
          contextInputTokens: usage?.input_tokens ?? 0,
          outputTokens: usage?.output_tokens ?? 0,
          cacheReadTokens: usage?.input_tokens_details?.cached_tokens,
          cacheCreationTokens: usage?.input_tokens_details?.cache_write_tokens,
        },
        usageObserved: !!usage,
      };
      return;
    }
    throw new ProviderError(
      "transport",
      "Поток OpenAI завершился преждевременно.",
    );
  }

  async listModels(): Promise<ModelInfo[]> {
    try {
      const models = await this.client.models.list();
      return models.data.flatMap((model) => {
        const info = modelInfo(model, this.providerId);
        return info ? [info] : [];
      });
    } catch (error) {
      throw normalizeProviderError(error);
    }
  }

  async getCapabilities(model: string): Promise<ModelCapabilities> {
    let limits: Partial<ModelInfo> = catalogModelLimits(this.providerId, model);
    if (this.options.allowModelMetadata !== false) {
      this.metadata ??= this.client.models
        .list({ timeout: 5000, maxRetries: 0 })
        .then((page) =>
          page.data.flatMap((item) => {
            const info = modelInfo(item, this.providerId);
            return info ? [info] : [];
          }),
        )
        .catch(() => []);
      const known = (await this.metadata).find((info) => info.id === model);
      if (known) limits = { ...limits, ...known };
    }
    const native = this.nativeEndpoint;
    const capability: ModelCapabilities = {
      ...limits,
      imageInput:
        limits.imageInput ??
        (this.options.imageInputModels?.includes(model) ||
        (native &&
          ((nativeEffort.has(model) && model !== "o3-mini") ||
            /^(gpt-4o(?:-mini)?|gpt-4\.1(?:-mini|-nano)?)(?:-\d{4}-\d{2}-\d{2})?$/.test(
              model,
            )))
          ? true
          : undefined),
      tokenCounting: "local_estimate" as const,
      reasoningEffort: Object.hasOwn(this.options.reasoningEffort ?? {}, model)
        ? this.options.reasoningEffort?.[model]
        : native
          ? (nativeEffort.get(model) ?? {
              reason:
                "Для этой модели OpenAI Chat Completions нет подтверждённых уровней.",
            })
          : {
              reason:
                "Для этой модели на шлюзе уровни не объявлены в provider.json.",
            },
    };
    return {
      ...capability,
      toolImages: native && capability.imageInput === true,
    };
  }
  async countTokens(): Promise<undefined> {
    return undefined;
  }
}

function takeCompatibilityRetry(request: ProviderRequest): boolean {
  if (request.signal?.aborted) return false;
  const budget = request.transport?.retryBudget;
  if (!budget) return true;
  if (budget.remaining === 0) return false;
  budget.remaining--;
  return true;
}

/**
 * Ошибка 400 про лимит токенов: шлюз не принимает выбранное имя параметра.
 * Работает и с настоящими OpenAI.APIError, и с похожими объектами.
 */
export function isTokenLimitError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status =
    error instanceof OpenAI.APIError
      ? error.status
      : (error as { status?: unknown }).status;
  if (status !== 400) return false;
  const message =
    error instanceof Error
      ? error.message
      : String((error as { message?: unknown }).message ?? "");
  return /max_(completion_)?tokens/i.test(message);
}

function toOpenAITools(
  tools: ToolDefinition[],
): OpenAI.Chat.Completions.ChatCompletionTool[] {
  return tools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.inputSchema,
    },
  }));
}

function toOpenAIMessages(
  system: string,
  messages: ChatMessage[],
  images: ReadonlyMap<string, string>,
  ends?: ReadonlySet<ChatContent>,
): OpenAI.Chat.Completions.ChatCompletionMessageParam[] {
  const result: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    ends
      ? {
          role: "developer",
          content: [{ type: "text", text: system, ...openAICacheMark }],
        }
      : { role: "system", content: system },
  ];
  for (const message of messages) {
    const text = message.content
      .filter(
        (content): content is Extract<ChatContent, { type: "text" }> =>
          content.type === "text",
      )
      .map((content) => content.text)
      .join("\n");
    const toolUses = message.content.filter(
      (content): content is Extract<ChatContent, { type: "tool_use" }> =>
        content.type === "tool_use",
    );
    const toolResults = message.content.filter(
      (content): content is Extract<ChatContent, { type: "tool_result" }> =>
        content.type === "tool_result",
    );

    if (message.role === "assistant") {
      result.push({
        role: "assistant",
        content: text || null,
        ...(toolUses.length
          ? {
              tool_calls: toolUses.map((tool) => ({
                type: "function" as const,
                id: tool.id,
                function: {
                  name: tool.name,
                  arguments: JSON.stringify(tool.input),
                },
              })),
            }
          : {}),
      });
    }
    // Tool replies must immediately follow the assistant's calls, before any
    // user text sharing the domain message. Never discard failed tool output.
    for (const tool of toolResults) {
      result.push({
        role: "tool",
        tool_call_id: tool.toolUseId,
        content: ends
          ? [
              {
                type: "text",
                text: tool.content,
                ...(ends.has(tool) ? openAICacheMark : {}),
              },
            ]
          : tool.content,
      });
    }
    if (message.role !== "user") continue;
    if (
      message.content.some((block) => block.type === "image") ||
      (ends && text)
    ) {
      const parts: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [];
      for (const block of message.content) {
        if (block.type === "text")
          parts.push({
            type: "text",
            text: block.text,
            ...(ends?.has(block) ? openAICacheMark : {}),
          });
        if (block.type !== "image") continue;
        const data = images.get(block.image.id);
        parts.push(
          data
            ? {
                type: "image_url",
                ...(ends?.has(block) ? openAICacheMark : {}),
                image_url: {
                  url: `data:${block.image.mimeType};base64,${data}`,
                },
              }
            : {
                type: "text",
                ...(ends?.has(block) ? openAICacheMark : {}),
                text: `[Фото недоступно в запросе: ${imageLabel(block.image)}]`,
              },
        );
      }
      result.push({ role: "user", content: parts });
    } else if (text) result.push({ role: "user", content: text });
  }
  return result;
}

function reasoningText(delta: unknown): string | undefined {
  if (!delta || typeof delta !== "object") return undefined;
  const candidate = delta as Record<string, unknown>;
  const value =
    candidate.reasoning_content ?? candidate.reasoning ?? candidate.thinking;
  return typeof value === "string" && value ? value : undefined;
}

function normalizeFinishReason(reason?: string | null): string | undefined {
  if (!reason) return undefined;
  if (reason === "tool_calls") return "tool_use";
  if (reason === "content_filter") return "refusal";
  if (reason === "stop") return "end_turn";
  return reason;
}

function formatOpenAIError(error: unknown): string {
  if (error instanceof OpenAI.AuthenticationError)
    return "Provider authentication failed.";
  if (error instanceof OpenAI.RateLimitError)
    return "Provider rate limit exceeded. Try again later.";
  if (
    error instanceof OpenAI.APIError &&
    error.status === 400 &&
    /^(?:400\s+)?data:\s*\[DONE\]\s*$/.test(error.message)
  )
    return "Провайдер отклонил запрос (HTTP 400), но не сообщил причину: тело ответа содержит только data: [DONE]. Проверьте совместимость Chat Completions и поддержку инструментов выбранной моделью на шлюзе. Это не успешное завершение генерации.";
  if (error instanceof OpenAI.APIError)
    return `Provider API error (${error.status ?? "unknown"}): ${error.message}`;
  return error instanceof Error ? error.message : "Unknown provider error.";
}

const optionsSchema = z
  .object({
    reasoningEffort: reasoningEffortOptions(effortLevels),
    imageInputModels: z
      .array(z.string().trim().min(1).max(200))
      .max(200)
      .optional(),
    includeUsage: z.boolean().optional(),
    tokenLimitFallback: z.boolean().default(true),
  })
  .strict();
export const openaiChatDriver: ProviderDriver = {
  id: "openai-chat",
  validateDefinition(definition) {
    return optionsSchema.safeParse(definition.driverOptions ?? {}).success
      ? []
      : [
          {
            severity: "error",
            code: "invalid_driver_options",
            providerId: definition.id,
            message:
              "Invalid openai-chat driverOptions; check includeUsage, tokenLimitFallback and reasoningEffort.",
          },
        ];
  },
  create({ definition, apiKey, baseUrl }) {
    if (!baseUrl)
      throw new ProviderError(
        "invalid_endpoint",
        "This HTTP protocol requires an effective baseUrl; configure definition endpoint or profile.baseUrl.",
      );
    const options = optionsSchema.parse(definition.driverOptions ?? {});
    const adapter: ProviderAdapter = new OpenAIProtocolAdapter({
      ...options,
      providerId: definition.id,
      allowModelMetadata: definition.capabilities.modelListing,
      apiKey: apiKey ?? "chisel-no-auth",
      baseUrl,
    });
    if (!definition.capabilities.modelListing) adapter.listModels = undefined;
    adapter.countTokens = undefined;
    return adapter;
  },
};
