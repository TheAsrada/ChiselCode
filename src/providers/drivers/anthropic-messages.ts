import Anthropic from "@anthropic-ai/sdk";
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
import type { ModelCapabilities, TokenCountRequest } from "../capabilities.js";
import type { ProviderDriver } from "../contracts.js";
import {
  normalizeProviderError,
  ProviderError,
  providerErrorEvent,
} from "../errors.js";
import { loadImageInputs } from "../image-input.js";
import { catalogModelLimits, modelInfo } from "../model-metadata.js";
import { stableCacheEnds } from "../prompt-cache.js";
import {
  type AnthropicStreamBlock,
  type AnthropicStreamUsage,
  normalizeStreamError,
  parseAnthropicStreamEvent,
} from "../stream-validation.js";
import { parseToolArguments } from "../tool-arguments.js";
import { ProviderToolNames } from "../tool-names.js";
import { reasoningEffortOptions } from "./reasoning-effort.js";

const effortLevels = ["low", "medium", "high", "xhigh", "max"] as const;
type Effort = (typeof effortLevels)[number];
type AnthropicCapabilities = ModelCapabilities & { adaptiveThinking?: boolean };

export interface AnthropicAdapterOptions {
  apiKey?: string | null;
  authToken?: string;
  baseUrl?: string;
  providerId?: string;
  adaptiveThinking?: boolean;
  reasoningEffort?: Record<string, { levels: Effort[]; defaultLevel?: Effort }>;
  nativeTokenCounting?: boolean;
  allowModelMetadata?: boolean;
  imageInputModels?: string[];
  maxRetries?: number;
  timeoutMs?: number;
  fetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

export class AnthropicProtocolAdapter implements ProviderAdapter {
  readonly kind: string;
  readonly providerId: string;
  private readonly options: AnthropicAdapterOptions;
  private readonly client: Anthropic;
  private readonly metadata = new Map<string, Promise<AnthropicCapabilities>>();

  constructor(options: AnthropicAdapterOptions = {}) {
    this.options = options;
    this.kind = this.providerId = options.providerId ?? "anthropic";
    this.client = new Anthropic({
      apiKey: options.apiKey,
      authToken: options.authToken,
      baseURL: options.baseUrl,
      maxRetries: options.maxRetries ?? 2,
      timeout: options.timeoutMs ?? 10 * 60 * 1_000,
      fetch: options.fetch ?? enterpriseFetch,
    });
  }

  private get nativeEndpoint() {
    return (
      this.providerId === "anthropic" &&
      this.client.baseURL.replace(/\/$/, "") === "https://api.anthropic.com"
    );
  }

  async *streamChat(request: ProviderRequest): AsyncIterable<StreamEvent> {
    const names = new ProviderToolNames(request.tools, request.messages);
    const wireRequest = {
      ...request,
      tools: names.tools(request.tools),
      messages: names.messages(request.messages),
    };
    let usage: AnthropicStreamUsage | undefined;
    try {
      const maxTokens =
        request.maxTokens ??
        (await this.getCapabilities(request.model)).maxOutputTokens;
      if (maxTokens === undefined)
        throw new ProviderError(
          "unsupported",
          "Anthropic API требует max_tokens, но предел ответа этой модели неизвестен. Укажите context.maxOutputTokens в .chiselrc или используйте API с метаданными модели.",
        );
      const adaptive =
        request.purpose !== "context_summary" &&
        this.options.adaptiveThinking &&
        (await this.getCapabilities(request.model)).adaptiveThinking;
      // Read raw events: MessageStream's eager partial-JSON parser can fail before
      // max_tokens is known, and must not decide whether a tool call is complete.
      const stream = await this.client.messages.create(
        {
          stream: true,
          model: request.model,
          max_tokens: maxTokens,
          system: request.system,
          messages: toAnthropicMessages(
            wireRequest.messages,
            await loadImageInputs(wireRequest.messages, request.signal),
            request.toolImages,
            this.nativeEndpoint ? stableCacheEnds(wireRequest) : undefined,
          ),
          tools: toAnthropicTools(wireRequest.tools),
          ...(adaptive ? { thinking: { type: "adaptive" } } : {}),
          ...(request.reasoningEffort !== undefined
            ? { output_config: { effort: request.reasoningEffort as Effort } }
            : {}),
        },
        {
          signal: request.signal,
          ...(request.transport
            ? {
                maxRetries: request.transport.maxRetries,
                ...(request.transport.timeoutMs === undefined
                  ? {}
                  : { timeout: request.transport.timeoutMs }),
              }
            : {}),
        },
      );

      const blocks = new Map<
        number,
        { block: AnthropicStreamBlock; json: string; closed: boolean }
      >();
      let stopReason: string | undefined;
      let terminated = false;
      let started = false;
      for await (const value of stream) {
        if (request.signal?.aborted)
          throw new ProviderError("cancelled", "Provider request cancelled.");
        const event = parseAnthropicStreamEvent(value);
        if (terminated)
          throw new ProviderError(
            "transport",
            "Provider emitted data after its terminal message.",
          );
        if (!started && event.type !== "message_start")
          throw new ProviderError(
            "transport",
            "Provider emitted data before message_start.",
          );
        if (event.type === "message_start") {
          if (started)
            throw new ProviderError(
              "transport",
              "Provider emitted multiple messages.",
            );
          started = true;
          usage = event.message.usage;
        }
        if (event.type === "message_delta") {
          if (usage && event.usage)
            usage = {
              ...usage,
              input_tokens: event.usage.input_tokens ?? usage.input_tokens,
              output_tokens: event.usage.output_tokens ?? usage.output_tokens,
              cache_read_input_tokens:
                event.usage.cache_read_input_tokens ??
                usage.cache_read_input_tokens,
              cache_creation_input_tokens:
                event.usage.cache_creation_input_tokens ??
                usage.cache_creation_input_tokens,
            };
          stopReason = event.delta.stop_reason ?? stopReason;
        }
        if (event.type === "message_stop") terminated = true;
        if (event.type === "content_block_start") {
          if (blocks.has(event.index))
            throw new ProviderError(
              "transport",
              "Duplicate provider content block index.",
            );
          blocks.set(event.index, {
            block: { ...event.content_block },
            json: "",
            closed: false,
          });
          if (event.content_block.type === "tool_use")
            yield { type: "tool_delta" };
          if (event.content_block.type === "thinking")
            yield { type: "thinking_start" };
        }
        if (event.type === "content_block_stop") {
          const current = blocks.get(event.index);
          if (!current || current.closed)
            throw new ProviderError(
              "transport",
              "Invalid or duplicate provider content block stop.",
            );
          current.closed = true;
        }
        if (event.type !== "content_block_delta") continue;
        const current = blocks.get(event.index);
        if (!current || current.closed)
          throw new ProviderError(
            "transport",
            "Provider delta has no open content block.",
          );
        if (event.delta.type === "input_json_delta") {
          if (current.block.type !== "tool_use")
            throw new ProviderError(
              "transport",
              "Tool arguments delta has an invalid block type.",
            );
          current.json += event.delta.partial_json;
          if (event.delta.partial_json) yield { type: "tool_delta" };
        }
        if (event.delta.type === "text_delta") {
          if (current.block.type !== "text")
            throw new ProviderError(
              "transport",
              "Text delta has an invalid block type.",
            );
          current.block.text += event.delta.text;
          yield { type: "text_delta", text: event.delta.text };
        }
        if (event.delta.type === "thinking_delta") {
          if (current.block.type !== "thinking")
            throw new ProviderError(
              "transport",
              "Thinking delta has an invalid block type.",
            );
          yield { type: "thinking_delta", text: event.delta.thinking };
        }
      }

      if (request.signal?.aborted)
        throw new ProviderError("cancelled", "Provider request cancelled.");
      if (!terminated || !usage)
        throw new ProviderError(
          "transport",
          "Provider stream ended without a message_stop marker.",
          undefined,
          true,
        );
      if (stopReason === "max_tokens")
        throw new ProviderError(
          "output_truncated",
          "Ответ провайдера обрезан по лимиту токенов. Неполные вызовы инструментов не выполнены; большую правку нужно разбить на части.",
        );
      if (stopReason === "model_context_window_exceeded")
        throw new ProviderError(
          "context_overflow",
          "Provider context window exceeded.",
        );
      const content = [...blocks.entries()]
        .sort(([a], [b]) => a - b)
        .map(([, { block, json }]) => {
          if (block.type === "tool_use" && json.trim())
            block.input = parseToolArguments(json, block.name);
          return block;
        });
      const normalized = fromAnthropicContent(content).map((block) =>
        block.type === "tool_use"
          ? { ...block, name: names.domain(block.name) }
          : block,
      );
      const ids = new Set<string>();
      for (const content of normalized) {
        if (content.type === "tool_use") {
          if (ids.has(content.id))
            throw new ProviderError(
              "transport",
              "Duplicate provider tool call ID.",
            );
          ids.add(content.id);
        }
      }
      for (const content of normalized) {
        if (content.type === "tool_use") {
          yield {
            type: "tool_call",
            call: { id: content.id, name: content.name, input: content.input },
          };
        }
      }

      yield {
        type: "turn_complete",
        message: { role: "assistant", content: normalized },
        stopReason: stopReason ?? "unknown",
        usage: normalizeAnthropicUsage(usage),
        usageObserved: true,
      };
    } catch (error) {
      const failure = normalizeStreamError(error, request.signal);
      if (failure.code === "quota_exhausted")
        failure.message = "Квота провайдера исчерпана.";
      else if (!(error instanceof SyntaxError))
        failure.message = formatAnthropicError(error);
      yield providerErrorEvent(
        failure,
        usage ? normalizeAnthropicUsage(usage) : undefined,
      );
    }
  }

  async listModels(): Promise<ModelInfo[]> {
    try {
      const page = await this.client.models.list();
      return page.data.flatMap((model) => {
        const info = modelInfo(model, this.providerId);
        return info ? [info] : [];
      });
    } catch (error) {
      throw normalizeProviderError(error);
    }
  }

  async getCapabilities(model: string): Promise<AnthropicCapabilities> {
    const existing = this.metadata.get(model);
    if (existing) return existing;
    const request = (async (): Promise<AnthropicCapabilities> => {
      const native = this.nativeEndpoint;
      const declared = Object.hasOwn(this.options.reasoningEffort ?? {}, model)
        ? this.options.reasoningEffort?.[model]
        : undefined;
      const fallback: AnthropicCapabilities = {
        reasoningEffort: declared ?? {
          reason: native
            ? "Каталог Anthropic не сообщил уровни для этой модели."
            : "Для этой модели на шлюзе уровни не объявлены в provider.json.",
        },
        adaptiveThinking: !native && declared !== undefined,
        ...catalogModelLimits(this.providerId, model),
        imageInput:
          this.options.imageInputModels?.includes(model) ||
          (native && /^claude-(?:3[-.5]|(?:haiku|sonnet|opus)-4)/.test(model))
            ? true
            : undefined,
        tokenCounting: this.options.nativeTokenCounting
          ? ("provider" as const)
          : ("local_estimate" as const),
      };
      fallback.toolImages = fallback.imageInput === true;
      if (this.options.allowModelMetadata === false) return fallback;
      try {
        const raw = await this.client.models.retrieve(model, undefined, {
          timeout: 5000,
          maxRetries: 0,
        });
        const info = modelInfo(raw, this.providerId);
        const effort = native ? raw.capabilities?.effort : undefined;
        const levels =
          effort?.supported === true
            ? effortLevels.filter((level) => effort[level]?.supported === true)
            : [];
        return {
          ...fallback,
          ...info,
          toolImages: (info?.imageInput ?? fallback.imageInput) === true,
          reasoningEffort: levels.length
            ? { levels }
            : effort?.supported === false
              ? { reason: "Модель Anthropic не поддерживает reasoning effort." }
              : fallback.reasoningEffort,
          adaptiveThinking: native
            ? raw.capabilities?.thinking?.types?.adaptive?.supported === true
            : fallback.adaptiveThinking,
        };
      } catch {
        return fallback;
      }
    })();
    this.metadata.set(model, request);
    return request;
  }

  async countTokens(request: TokenCountRequest): Promise<number | undefined> {
    if (!this.options.nativeTokenCounting) return undefined;
    try {
      const names = new ProviderToolNames(request.tools, request.messages);
      const result = await this.client.messages.countTokens(
        {
          model: request.model,
          system: request.system,
          messages: toAnthropicMessages(
            names.messages(request.messages),
            await loadImageInputs(request.messages, request.signal),
          ),
          tools: toAnthropicTools(names.tools(request.tools)),
        },
        { signal: request.signal, timeout: 5000, maxRetries: 0 },
      );
      return result.input_tokens;
    } catch (error) {
      throw normalizeProviderError(error, request.signal);
    }
  }
}

export function normalizeAnthropicUsage(usage: {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
}): TokenUsage {
  const inputTokens =
    (usage.input_tokens ?? 0) +
    (usage.cache_read_input_tokens ?? 0) +
    (usage.cache_creation_input_tokens ?? 0);
  return {
    inputTokens,
    outputTokens: usage.output_tokens ?? 0,
    cacheReadTokens: usage.cache_read_input_tokens ?? undefined,
    cacheCreationTokens: usage.cache_creation_input_tokens ?? undefined,
    contextInputTokens: inputTokens,
  };
}

function toAnthropicTools(tools: ToolDefinition[]): Anthropic.Tool[] {
  return tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: tool.inputSchema,
  })) as Anthropic.Tool[];
}

function toAnthropicMessages(
  messages: ChatMessage[],
  images: ReadonlyMap<string, string>,
  toolImages?: ProviderRequest["toolImages"],
  ends?: ReadonlySet<ChatContent>,
): Anthropic.MessageParam[] {
  return messages.map((message) => ({
    role: message.role,
    content: message.content.map((block) => {
      const part = toAnthropicContent(block, images, toolImages);
      return ends?.has(block)
        ? { ...part, cache_control: { type: "ephemeral" as const } }
        : part;
    }),
  }));
}

function toAnthropicContent(
  content: ChatContent,
  images: ReadonlyMap<string, string>,
  toolImages?: ProviderRequest["toolImages"],
): Anthropic.ContentBlockParam {
  switch (content.type) {
    case "text":
      return { type: "text", text: content.text };
    case "image": {
      const data = images.get(content.image.id);
      return data
        ? {
            type: "image",
            source: {
              type: "base64",
              media_type: content.image.mimeType,
              data,
            },
          }
        : {
            type: "text",
            text: `[Фото недоступно в запросе: ${imageLabel(content.image)}]`,
          };
    }
    case "tool_use":
      return {
        type: "tool_use",
        id: content.id,
        name: content.name,
        input: content.input,
      };
    case "tool_result": {
      const image = toolImages?.get(content.toolUseId);
      return {
        type: "tool_result",
        tool_use_id: content.toolUseId,
        content:
          image && !content.isError
            ? [
                { type: "text", text: content.content },
                {
                  type: "image",
                  source: {
                    type: "base64",
                    media_type: image.mimeType,
                    data: Buffer.from(image.bytes).toString("base64"),
                  },
                },
              ]
            : content.content,
        is_error: content.isError ?? false,
      };
    }
  }
}

function fromAnthropicContent(content: AnthropicStreamBlock[]): ChatContent[] {
  return content.flatMap((block): ChatContent[] => {
    if (block.type === "text") return [{ type: "text", text: block.text }];
    if (block.type !== "tool_use") return [];

    const parsedName = ToolNameSchema.safeParse(block.name);
    if (
      !parsedName.success ||
      !block.id ||
      !block.input ||
      typeof block.input !== "object" ||
      Array.isArray(block.input)
    )
      throw new ProviderError("transport", "Malformed provider tool call.");

    return [
      {
        type: "tool_use",
        id: block.id,
        name: parsedName.data,
        input: block.input as Record<string, unknown>,
      },
    ];
  });
}

function formatAnthropicError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError)
    return "Anthropic authentication failed.";
  if (error instanceof Anthropic.RateLimitError)
    return "Anthropic rate limit exceeded. Try again later.";
  if (error instanceof Anthropic.BadRequestError)
    return `Anthropic rejected the request: ${error.message}`;
  if (error instanceof Anthropic.APIError)
    return `Anthropic API error (${error.status ?? "unknown"}): ${error.message}`;
  return error instanceof Error ? error.message : "Unknown Anthropic error.";
}

const optionsSchema = z
  .object({
    reasoningEffort: reasoningEffortOptions(effortLevels),
    imageInputModels: z
      .array(z.string().trim().min(1).max(200))
      .max(200)
      .optional(),
    authMode: z.enum(["api-key", "bearer"]).optional(),
    adaptiveThinking: z.boolean().optional(),
    nativeTokenCounting: z.boolean().optional(),
  })
  .strict();
export const anthropicMessagesDriver: ProviderDriver = {
  id: "anthropic-messages",
  validateDefinition(definition) {
    return optionsSchema.safeParse(definition.driverOptions ?? {}).success
      ? []
      : [
          {
            severity: "error",
            code: "invalid_driver_options",
            providerId: definition.id,
            message:
              "Invalid anthropic-messages driverOptions; check authMode, adaptiveThinking, nativeTokenCounting and reasoningEffort.",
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
    const adapter: ProviderAdapter = new AnthropicProtocolAdapter({
      ...options,
      nativeTokenCounting:
        options.nativeTokenCounting ??
        definition.capabilities.tokenCounting === "native",
      providerId: definition.id,
      allowModelMetadata: definition.capabilities.modelListing,
      baseUrl,
      ...(options.authMode === "bearer"
        ? { apiKey: null, authToken: apiKey ?? "chisel-no-auth" }
        : { apiKey: apiKey ?? "chisel-no-auth" }),
    });
    if (!definition.capabilities.modelListing) adapter.listModels = undefined;
    if (definition.capabilities.tokenCounting !== "native")
      adapter.countTokens = undefined;
    return adapter;
  },
};
