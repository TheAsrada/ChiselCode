import { execa } from "execa";
import { readBrowserPolicy } from "../browser/config.js";
import {
  loadGlobalConfig,
  loadProjectConfig,
  loadProjectInstructions,
} from "../config/load.js";
import { ContextManager } from "../context/context-manager.js";
import { modelSummarizer } from "../context/model-summary.js";
import {
  buildSystemPrompt,
  type DynamicContext,
  workspaceObservation,
} from "../core/prompt.js";
import {
  applicationExtensions,
  contextCollection,
  type ExtensionDependencies,
  withExtensionWorkspace,
} from "../extensions/composition.js";
import type { WorkspaceExtensionScope } from "../extensions/host.js";
import { ExtensionLifecycleError } from "../extensions/lifecycle.js";
import { protectImages } from "../media/image-attachment.js";
import { hostShell } from "../processes/shell.js";
import { admitWorkspace } from "../projects/admission.js";
import { resolveCredential } from "../providers/auth.js";
import {
  type ModelCapabilities,
  reasoningEffortKey,
  unknownReasoningEffort,
} from "../providers/capabilities.js";
import { getProviderCatalog } from "../providers/catalog.js";
import type { ProviderProfile } from "../providers/contracts.js";
import { resolveEndpoint } from "../providers/endpoint.js";
import { catalogModelLimits } from "../providers/model-metadata.js";
import {
  checkAdapterHealth,
  resolveProviderRuntime,
} from "../providers/runtime.js";
import { SecretRedactor } from "../security/redaction.js";
import {
  mcpSkillFromPrompt,
  mcpSkillPrompt,
  type parseMcpSkillCommand,
} from "../skills/mcp.js";
import type { Skill } from "../skills/skills.js";
import { delegationOutcome } from "../subagents/outcome.js";
import { cleanAnswer, waitingQuestion } from "../tools/ask-user.js";
import { THEME_PREVIEW, ToolImageOutput } from "../tools/image-output.js";
import type { GlobalConfig } from "../types/domain.js";
import {
  type CapturedModelConfiguration,
  captureModelConfiguration,
  resolveCapturedModelRuntime,
  withModelCapabilities,
} from "./model-runtime.js";
import { subagentControls } from "./subagent-inspection.js";

export { MissingApiKeyError } from "../providers/runtime.js";

import { subagentServiceToken } from "../extensions/builtins/subagents.js";
import type { McpConnectionManager } from "../mcp/manager.js";
import {
  type ConversationSource,
  captureConversation,
} from "../models/context.js";
import { type AgentMode, DEFAULT_AGENT_MODE } from "../runtime/agent-mode.js";
import { AgentRuntime } from "../runtime/agent-runtime.js";
import { RuntimeError } from "../runtime/errors.js";
import { type RuntimeEvent, RuntimeEventBus } from "../runtime/events.js";
import type { ApprovalResolver } from "../security/approval.js";
import {
  type ApprovalModeInput,
  resolveApprovalMode,
} from "../security/approval-mode.js";
import { CredentialStore } from "../security/credentials.js";
import { attachSessionRecorder } from "../sessions/checkpoints.js";
import { projectSessionStore } from "../sessions/project-store.js";
import { createSession, sessionTitleForPrompt } from "../sessions/store.js";
import type {
  AgentResult,
  ModelInfo,
  ProviderAdapter,
  ProviderId,
  Session,
  ToolExecutionResult,
} from "../types/domain.js";
import { exitCodeFor, OneShotRenderer } from "../ui/one-shot.js";
import type { WebConfig } from "../web/schema.js";
import { acquireExecutionLease, withLeaseResult } from "./execution-lease.js";
import { createSessionToolRuntime } from "./tool-runtime.js";

export interface RunEventHandlers {
  onBackground?(
    event: import("../background/contracts.js").BackgroundEvent,
  ): void;
  onBackgroundControls?(
    controls: import("../background/binding.js").BackgroundControls,
  ): void;
  onSubagent?(event: import("../subagents/contracts.js").SubagentEvent): void;
  onSubagentControls?(
    controls: import("./subagent-binding.js").SubagentControls,
  ): void;
  onOpenWorktree?(
    descriptor: Readonly<import("../worktrees/service.js").WorktreeDescriptor>,
  ): Promise<void>;
  /** Core-only live snapshot bridge; never passed to an extension callback. */
  onConversation?(source: ConversationSource): void;
  /** Called after the session recorder accounts for one model request. */
  onSessionUsage?(session: Session): void;
  onEvent?(event: RuntimeEvent): void | Promise<void>;
  onText?(text: string): void;
  onThinking?(text: string): void;
  onToolStart?(
    name: string,
    input: Record<string, unknown>,
    source?: import("../tools/types.js").ToolSource,
    invocationId?: string,
  ): void;
  onToolResult?(
    name: string,
    result: ToolExecutionResult,
    invocationId?: string,
  ): void;
}

export interface RunOptions {
  /** Explicitly attached by the terminal composer. */
  images?: readonly import("../media/image-attachment.js").ImageAttachment[];
  /** Internal foreground action; does not submit a user message or request an answer. */
  compactOnly?: boolean;
  /** Core submit snapshot, including an explicit Auto. */
  capturedModel?: CapturedModelConfiguration;
  reasoningEffort?: string;
  uiSnapshot?: import("../runtime/environment.js").UiSnapshotPort;
  /** Recovery bootstrap: disables all external imports while retaining builtins. */
  externalExtensions?: boolean;
  /** Conversation lifetime, deliberately separate from a foreground turn signal. */
  subagentOwner?: {
    conversationId: string;
    generation: number;
    signal: AbortSignal;
    assertAvailable(): void;
    /** Core-only current picker capture; evaluated synchronously at child submit. */
    modelOptions?(): Pick<
      RunOptions,
      "provider" | "profile" | "model" | "baseUrl"
    >;
  };
  /** Internal TUI composition; a headless run never sets this. */
  interactive?: boolean;
  /** Core TUI dispatch may wrap the input with active local skills. */
  mcpSkillCommand?: ReturnType<typeof parseMcpSkillCommand>;
  /** Snapshot from explicit local slash dispatch. Never derived from prompt text. */
  invokedSkill?: Skill;
  /** Shared across TUI turns/tabs of a project; headless runs own their manager. */
  mcpManager?: McpConnectionManager;
  /** Live user network configuration; repository restrictions are always reapplied. */
  getWebConfig?: () => WebConfig | undefined;
  mode?: AgentMode;
  approvalMode?: ApprovalModeInput;
  /** Internal live revocation hook; user config must also permit Bypass. */
  isBypassAllowed?: () => boolean;
  /** Internal harness override; not a CLI flag. */
  configPath?: string;
  provider?: ProviderId;
  profile?: string;
  model?: string;
  baseUrl?: string;
  yes?: boolean;
  allow?: string;
  json?: boolean;
  questions?: "ask" | "assume";
  answer?: string;
  resume?: string;
  cwd?: string;
  /** Explicit launcher intent; absence of cwd is a real application-only home. */
  launcher?: boolean;
}

export async function hasApiKey(
  provider: ProviderId,
  keyRef?: string,
): Promise<boolean> {
  const { registry } = await getProviderCatalog();
  const d = registry.get(provider);
  if (!d) return false;
  if (d.auth.type === "subscription")
    return keyRef
      ? (await registry.connection(d.id)?.status(keyRef))?.connected === true
      : false;
  if (!d.auth.required) return true;
  return Boolean(
    await resolveCredential(
      d,
      { providerId: provider, apiKeyRef: keyRef },
      new CredentialStore(),
    ),
  );
}

export interface ConnectionCheckInput {
  provider: ProviderId;
  profileId?: string;
  baseUrl?: string;
  model?: string;
  /**
   * Ключ, введённый, но ещё не сохранённый (из /settings). Приоритет над
   * сохранённым: проверка тестирует то, что на экране, а не прошлое.
   */
  apiKey?: string;
}

export interface ConnectionCheckResult {
  ok: boolean;
  message: string;
}

const CONNECTION_CHECK_TIMEOUT_MS = 25_000;

/** Read model limits through the configured connection, without a generation request. */
export async function getModelCapabilities(
  input: ConnectionCheckInput,
  options?: { configPath?: string },
): Promise<ModelCapabilities> {
  const fallback: ModelCapabilities = {
    tokenCounting: "local_estimate",
    ...catalogModelLimits(input.provider, input.model ?? ""),
    reasoningEffort: unknownReasoningEffort,
  };
  try {
    const runtime = await resolveConnectionRuntime(input, options?.configPath);
    return {
      ...fallback,
      ...(await runtime.adapter.getCapabilities?.(input.model ?? "")),
    };
  } catch {
    return {
      ...fallback,
      reasoningEffort: {
        reason:
          "Не удалось проверить возможности подключения. Проверьте профиль и доступ к API.",
      },
    };
  }
}

/**
 * Проверка подключения к провайдеру: ключ + адрес + список моделей.
 * Используется кнопкой «Проверить подключение» в /settings, чтобы вместо
 * «не работает» показать точную причину: 401 — ключ, 404 — адрес
 * (для OpenAI нужен /v1 в конце), model_not_found — название модели.
 */
export async function checkProviderConnection(
  input: ConnectionCheckInput,
  options?: { configPath?: string },
): Promise<ConnectionCheckResult> {
  let adapter: ProviderAdapter;
  let baseUrl: string | undefined;
  try {
    const runtime = await resolveConnectionRuntime(input, options?.configPath);
    adapter = runtime.adapter;
    baseUrl = runtime.profile.baseUrl;
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : String(error),
    };
  }
  if (adapter.checkConnection || !adapter.listModels) {
    let health: Awaited<ReturnType<typeof checkAdapterHealth>>;
    try {
      health = await withTimeout(
        checkAdapterHealth(adapter),
        CONNECTION_CHECK_TIMEOUT_MS,
        "Connection check timeout.",
      );
    } catch (error) {
      return { ok: false, message: formatConnectionError(error, baseUrl) };
    }
    return { ok: health.status !== "unhealthy", message: health.message };
  }
  let models: { id: string }[];
  try {
    models = await withTimeout(
      adapter.listModels
        ? adapter.listModels()
        : Promise.reject(
            new Error("Model listing unsupported; введите модель вручную."),
          ),
      CONNECTION_CHECK_TIMEOUT_MS,
      `Превышено время ожидания (${CONNECTION_CHECK_TIMEOUT_MS / 1000}с): проверьте адрес API и доступность сервера.`,
    );
  } catch (error) {
    return { ok: false, message: formatConnectionError(error, baseUrl) };
  }
  const shown = models.slice(0, 3).map((model) => model.id);
  let message =
    `Подключение OK${baseUrl ? `: ${baseUrl}` : ""} — моделей доступно: ${models.length}` +
    (shown.length ? ` (первые: ${shown.join(", ")})` : "");
  const wanted = input.model?.trim();
  if (
    wanted &&
    models.length > 0 &&
    !models.some(
      (model) =>
        model.id === wanted ||
        model.id.toLowerCase().includes(wanted.toLowerCase()),
    )
  )
    message += ` — модели «${wanted}» нет в списке шлюза, сверьте название в консоли провайдера.`;
  return { ok: true, message };
}

export type ModelListOutcome =
  | { ok: true; models: ModelInfo[] }
  | { ok: false; error: string };

/**
 * Список моделей провайдера для интерактивного выбора в /model.
 * Та же резолюция ключа и адреса, что и в checkProviderConnection:
 * введённый (но ещё не сохранённый) ключ приоритетнее сохранённого.
 * Сеть трогает только при наличии ключа и адреса.
 */
export async function listProviderModels(
  input: ConnectionCheckInput,
  options?: { configPath?: string },
): Promise<ModelListOutcome> {
  let runtime: Awaited<ReturnType<typeof resolveConnectionRuntime>>;
  try {
    runtime = await resolveConnectionRuntime(input, options?.configPath);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
  const { adapter, definition, profile } = runtime;
  try {
    const models = await withTimeout(
      adapter.listModels
        ? adapter.listModels()
        : Promise.reject(
            new Error("Model listing unsupported; введите модель вручную."),
          ),
      CONNECTION_CHECK_TIMEOUT_MS,
      `Превышено время ожидания (${CONNECTION_CHECK_TIMEOUT_MS / 1000}с): проверьте адрес API и доступность сервера.`,
    );
    return { ok: true, models };
  } catch (error) {
    return {
      ok: false,
      error: formatConnectionError(
        error,
        profile.baseUrl,
        definition.auth.type === "subscription",
      ),
    };
  }
}

function connectionProfile(
  global: GlobalConfig,
  input: ConnectionCheckInput,
): ProviderProfile {
  if (input.profileId) {
    const profile = global.profiles[input.profileId];
    if (profile && profile.providerId !== input.provider)
      throw new Error("Profile/provider mismatch.");
    return profile ?? { providerId: input.provider };
  }
  const matches = Object.values(global.profiles).filter(
    (p) => p.providerId === input.provider,
  );
  if (matches.length > 1)
    throw new Error(
      "Multiple profiles; choose a profile before checking connection.",
    );
  return matches[0] ?? { providerId: input.provider };
}
async function resolveConnectionRuntime(
  input: ConnectionCheckInput,
  configPath?: string,
) {
  const global = await loadGlobalConfig(configPath);
  const { registry, drivers } = await getProviderCatalog();
  const profile = {
    ...connectionProfile(global, input),
    ...(input.baseUrl !== undefined ? { baseUrl: input.baseUrl } : {}),
  };
  return resolveProviderRuntime({
    profile,
    profileId: input.profileId ?? profile.apiKeyRef,
    registry,
    drivers,
    apiKey: input.apiKey,
  });
}

async function withTimeout<T>(
  task: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function formatConnectionError(
  error: unknown,
  baseUrl?: string,
  subscription = false,
): string {
  const message = error instanceof Error ? error.message : String(error);
  if (subscription) return message;
  const status = (error as { status?: number } | null)?.status;
  if (
    status === 401 ||
    /unauthenticated|unauthorized|incorrect api key|invalid api key|authentication/i.test(
      message,
    )
  )
    return `Сервер отклонил API-ключ (401): вставьте действующий ключ через «Пройти настройку заново». ${message}`;
  if (status === 404)
    return (
      `Сервер не нашёл адрес API (404${baseUrl ? `: ${baseUrl}` : ""}): ` +
      "для OpenAI-совместимого адрес должен заканчиваться /v1 " +
      "(например https://agentrouter.org/v1), для Anthropic-совместимого — быть корнем без /v1."
    );
  if (/model_not_found|no available channel|does not exist/i.test(message))
    return `Сервер не знает такую модель: ${message}`;
  return message;
}

export async function runPrompt(
  prompt: string,
  options: RunOptions,
  resolver: ApprovalResolver,
  events: RunEventHandlers = {},
  signal?: AbortSignal,
  extensions?: ExtensionDependencies,
): Promise<{ result: AgentResult; exitCode: number }> {
  const admitted = await admitWorkspace(
    options.launcher && !options.cwd
      ? undefined
      : (options.cwd ?? process.cwd()),
    {
      configPath: options.configPath,
      signal,
    },
  );
  options = { ...options, cwd: admitted.root };
  let completed: { result: AgentResult; exitCode: number } | undefined;
  const release = await acquireExecutionLease(options.cwd ?? process.cwd());
  let children: import("./subagent-binding.js").SubagentControls | undefined;
  let background:
    | import("../background/binding.js").BackgroundControls
    | undefined;
  const trackedEvents: RunEventHandlers = {
    ...events,
    onSubagentControls: (controls) => {
      children = controls;
      events.onSubagentControls?.(controls);
    },
    onBackgroundControls: (controls) => {
      background = controls;
      events.onBackgroundControls?.(controls);
    },
  };
  const outcome = await withLeaseResult(
    async () => {
      try {
        return await withExtensionWorkspace(
          options.cwd ?? process.cwd(),
          extensions ?? { extensions: await applicationExtensions(options) },
          signal,
          async (scope, operation) => {
            completed = await runPromptInWorkspace(
              prompt,
              options,
              resolver,
              trackedEvents,
              operation,
              scope,
            );
            return completed;
          },
        );
      } catch (error) {
        if (
          completed &&
          error instanceof ExtensionLifecycleError &&
          error.cleanupFailures.length
        ) {
          if (options.interactive) {
            if (!completed.result.error) throw error;
            throw new ExtensionLifecycleError(
              `${completed.result.error} ${error.message}`,
              error.extensionId,
              completed.result,
              error.cleanupFailures,
            );
          }
          completed.result.cleanupError = {
            code: "EXTENSION_CLEANUP_FAILED",
            message: error.message,
          };
          completed.exitCode ||= 1;
          return completed;
        }
        throw error;
      }
    },
    release,
    () => [children, background],
    Boolean(options.interactive),
    (value, cleanupError) => ({
      result: {
        ...value.result,
        cleanupError: value.result.cleanupError
          ? {
              ...cleanupError,
              message:
                value.result.cleanupError.message + "; " + cleanupError.message,
            }
          : cleanupError,
      },
      exitCode: value.exitCode || 1,
    }),
  );
  if (
    !events.onText &&
    !events.onThinking &&
    !events.onToolStart &&
    !events.onToolResult
  )
    new OneShotRenderer({ json: Boolean(options.json) }).complete(
      outcome.result,
    );
  return outcome;
}

async function runPromptInWorkspace(
  prompt: string,
  options: RunOptions,
  resolver: ApprovalResolver,
  events: RunEventHandlers,
  signal: AbortSignal,
  extensionScope: WorkspaceExtensionScope,
): Promise<{ result: AgentResult; exitCode: number }> {
  const startedAt = performance.now();
  const projectRoot = extensionScope.workspaceRoot;
  const sessionStore = await projectSessionStore(projectRoot);
  const config = await loadProjectConfig(projectRoot);
  const global = await loadGlobalConfig(options.configPath);
  const { registry } = await getProviderCatalog();
  const previous = options.resume
    ? await sessionStore.load((await sessionStore.resolve(options.resume)).id)
    : undefined;
  const waiting = waitingQuestion(previous);
  let answer: string | undefined;
  if (options.answer !== undefined) {
    const prefix = waiting?.questionId && `${waiting.questionId}:`;
    answer =
      prefix && options.answer.startsWith(prefix)
        ? cleanAnswer(options.answer.slice(prefix.length))
        : undefined;
    if (!answer || prompt.trim())
      throw new Error(
        "Укажите --resume и --answer ID:текст для текущего вопроса без новой задачи.",
      );
  }
  const questions = options.questions ?? config.questions ?? "ask";
  if (options.compactOnly && !previous)
    throw new RuntimeError(
      "CONTEXT_COMPACTION_UNAVAILABLE",
      "Сначала отправьте сообщение в разговор, затем используйте /compact.",
    );
  if (previous?.subagent || previous?.backgroundExecution)
    throw new RuntimeError(
      "SUBAGENT_RECOVERY_REQUIRED",
      "История помощника доступна для просмотра; обычный --resume не повторяет его инструменты. Создайте новое поручение после проверки результата.",
    );
  if (previous && !options.provider && !options.profile)
    registry.require(previous.providerId);
  const capturedModel =
    options.capturedModel ??
    captureModelConfiguration(global, registry, options, previous);
  const selected = {
    profile: capturedModel.profile,
    profileId: capturedModel.profileId,
  };
  const model = capturedModel.model;
  const session =
    previous ?? createSession(projectRoot, selected.profile.providerId, model);
  const mode =
    waiting && session.runtime?.turnMode === "plan"
      ? "plan"
      : (options.mode ?? session.mode ?? DEFAULT_AGENT_MODE);
  session.mode = mode;
  const approvalMode = resolveApprovalMode({
    ...options,
    saved: session.approvalMode,
    autoApprove: config.autoApprove,
    allowBypassPermissions:
      global.permissions?.allowBypassPermissions === true &&
      (options.isBypassAllowed?.() ?? true),
  });
  session.approvalMode = approvalMode;
  if (
    session.model !== model ||
    session.providerId !== selected.profile.providerId ||
    session.profileId !== selected.profileId
  )
    session.contextSnapshot = undefined;
  session.model = model;
  session.providerId = selected.profile.providerId;
  session.profileId = selected.profileId;
  // Persist allocation without copying the submitted question into a title before
  // credential redaction is available.
  await sessionStore.save(session);
  const initialMessages = session.messages.length;
  events.onConversation?.(
    Object.freeze({
      sessionId: session.id,
      capture: () => {
        const accepted = session.messages
          .slice(initialMessages)
          .some(
            (message) =>
              message.role === "user" &&
              message.content.some((block) => block.type === "text"),
          );
        return captureConversation(session, accepted ? undefined : prompt);
      },
    }),
  );

  const modelRedactor = new SecretRedactor();
  const { adapter: provider, definition } = await resolveCapturedModelRuntime(
    capturedModel,
    modelRedactor,
  );
  const renderer = new OneShotRenderer({ json: Boolean(options.json) });
  const onText = events.onText ?? ((text: string) => renderer.text(text));
  const onThinking = events.onThinking ?? (() => renderer.thinking());
  const onToolStart =
    events.onToolStart ??
    ((
      name: string,
      input: Record<string, unknown>,
      source?: import("../tools/types.js").ToolSource,
    ) => renderer.toolStart(name, input, source));
  const onToolResult =
    events.onToolResult ??
    ((name: string, result: ToolExecutionResult) =>
      renderer.toolResult(name, result));
  const eventBus = new RuntimeEventBus(session.id);
  const subagents = extensionScope.services.lookup(subagentServiceToken);
  const owner: NonNullable<RunOptions["subagentOwner"]> =
    options.subagentOwner ?? {
      conversationId: session.id,
      generation: 0,
      signal,
      assertAvailable: () => extensionScope.assertUsable(),
    };
  const childOwner = {
    session,
    store: sessionStore,
    root: extensionScope.workspaceRoot,
    ...owner,
    scope: extensionScope,
    capturedModel,
    captureModel: owner.modelOptions
      ? () =>
          captureModelConfiguration(
            global,
            registry,
            { ...options, ...owner.modelOptions?.() },
            session,
          )
      : undefined,
    config,
    global,
    options,
    approvalMode,
    resolver,
    redactor: modelRedactor,
    instructions: await loadProjectInstructions(projectRoot),
    onEvent: events.onSubagent,
  };
  const subagentTools = subagents
    ? await subagents.bind(childOwner)
    : undefined;
  if (subagents)
    events.onSubagentControls?.(subagentControls(subagents, childOwner));
  let supportsImages: boolean | undefined;
  const imageOutput = new ToolImageOutput(async (origin) => {
    if (signal.aborted) return false;
    try {
      supportsImages ??=
        (await provider.getCapabilities?.(model))?.toolImages === true;
    } catch {
      return false;
    }
    if (!supportsImages || signal.aborted) return false;
    if (origin === THEME_PREVIEW) return provider.providerId === "chatgpt";
    if (
      !global.browser?.imageProfiles.includes(selected.profileId) ||
      !extensionScope.activation("builtin.browser")
    )
      return false;
    try {
      const [current, policy] = await Promise.all([
        loadGlobalConfig(options.configPath),
        readBrowserPolicy(extensionScope.workspaceRoot, options.configPath),
      ]);
      return (
        !signal.aborted &&
        !!extensionScope.activation("builtin.browser") &&
        policy.enabled &&
        policy.origins.includes(origin) &&
        current.browser?.imageProfiles.includes(selected.profileId) === true
      );
    } catch {
      return false;
    }
  });
  const remoteCommand = options.mcpSkillCommand;
  const historicalSkill = session.messages
    .slice()
    .reverse()
    .filter((message) => message.role === "user")
    .flatMap((message) => message.content)
    .find((block) => block.type === "text" && mcpSkillFromPrompt(block.text));
  let invokedSkill: Skill | undefined;
  const tools = await createSessionToolRuntime({
    askUser:
      waiting ||
      (questions === "ask" &&
        (!options.interactive || resolver.requestQuestion))
        ? async (request, signal) => {
            if (answer && request.question.id === waiting?.questionId)
              return answer;
            return resolver.requestQuestion?.(request, signal);
          }
        : undefined,
    invokedSkill: () => invokedSkill,
    mcpSkillName: remoteCommand?.name,
    mcpSkillApproval:
      historicalSkill?.type === "text"
        ? mcpSkillFromPrompt(historicalSkill.text)
        : undefined,
    imageOutput,
    subagentTools,
    backgroundOwner: { redactor: modelRedactor },
    onBackground: events.onBackground,
    onBackgroundControls: events.onBackgroundControls,
    sanitizeExtra: (value) => modelRedactor.value(value),
    root: projectRoot,
    session,
    store: sessionStore,
    config,
    global,
    options,
    mode,
    approvalMode,
    scope: extensionScope,
    events: eventBus,
    resolver: subagents?.foregroundResolver(resolver) ?? resolver,
    approvalOwner: {
      rootOwnerId: session.id,
      sessionId: session.id,
      generation: owner.generation,
      mode,
      cwd: extensionScope.workspaceRoot,
    },
    signal,
  });
  const { sanitize, saveCheckpoint, skills } = tools;
  if (
    !session.messages.length &&
    session.titleSource !== "user" &&
    (prompt.trim() || options.images?.length)
  ) {
    session.title = sessionTitleForPrompt(sanitize(prompt) || "Фото");
    session.titleSource = "auto";
  }

  const detachEvents = eventBus.subscribe(async (event) => {
    await events.onEvent?.(event);
    if (
      !events.onEvent &&
      event.type === "context_compaction_completed" &&
      event.compaction
    )
      renderer.compaction(event.compaction);
    if (event.type === "provider_text_delta") onText(event.text ?? "");
    if (event.type === "provider_thinking_delta" && event.text !== undefined)
      onThinking(event.text);
    if (event.type === "tool_started")
      onToolStart(
        event.name ?? "",
        event.input ?? {},
        event.toolSource,
        event.invocationId,
      );
    if (
      (event.type === "tool_completed" || event.type === "tool_failed") &&
      event.result
    )
      onToolResult(event.name ?? "", event.result, event.invocationId);
  });
  if (tools.mcpSkill && remoteCommand)
    prompt = mcpSkillPrompt(tools.mcpSkill, remoteCommand.args, prompt);
  let result: AgentResult | undefined;
  let runtimeFailure: unknown;
  let runtimeFailed = false;
  const cleanupErrors: unknown[] = [];
  try {
    const dynamic = await collectDynamicContext(projectRoot);
    session.gitBranch = dynamic.gitBranch;
    const system = buildSystemPrompt(
      childOwner.instructions,
      dynamic,
      skills,
      model,
    );
    // Resolve known credentials before the first transcript checkpoint or model request.
    await tools.refresh();
    const contextManager = new ContextManager(
      config.context,
      eventBus,
      JSON.stringify([
        selected.profile.providerId,
        selected.profileId,
        resolveEndpoint(
          definition,
          options.baseUrl ?? selected.profile.baseUrl,
        ),
      ]),
      modelSummarizer,
    );
    if (options.compactOnly) {
      const detachRecorder = attachSessionRecorder(
        session,
        eventBus,
        events.onSessionUsage,
      );
      try {
        const capabilities = (await provider.getCapabilities?.(
          session.model,
        )) ?? {
          tokenCounting: "local_estimate" as const,
          ...catalogModelLimits(session.providerId, session.model),
        };
        const record = await contextManager.manualCompact({
          session,
          system: sanitize(system),
          tools: tools.catalog.selectForTurn(),
          provider,
          capabilities,
          signal,
        });
        result = {
          status: "completed",
          text: record
            ? "Контекст текущего разговора сжат."
            : "Пока нет старой истории, которую можно сжать.",
          session,
        };
      } finally {
        try {
          await saveCheckpoint();
        } finally {
          detachRecorder();
        }
      }
    } else {
      const runtime = new AgentRuntime(
        provider,
        contextManager,
        {
          getApprovalMode: tools.getApprovalMode,
          takeToolImages: imageOutput?.take.bind(imageOutput),
          instructionsForTurn: (selected) => {
            const guidance = tools.instructionsForTurn(selected);
            if (
              !invokedSkill ||
              !selected.some(({ name }) => name === "load_skill")
            )
              return guidance;
            return `${guidance}\nThe user invoked /${invokedSkill.name} in this request. If its instructions refer to supporting files, use load_skill with name "${invokedSkill.name}" and a relative path.`;
          },
          selectForTurn: async (input) => {
            await tools.refresh();
            // AgentRuntime processes the previous request's pending calls before selection.
            invokedSkill = options.invokedSkill;
            const selected = tools.catalog.selectForTurn(input);
            return questions === "assume"
              ? selected.filter((tool) => tool.name !== "ask_user")
              : selected;
          },
          execute: (calls, signal) =>
            tools.scheduler.execute(sanitize(calls), signal),
        },
        sanitize(system),
        eventBus,
      );

      const liveCapabilities = await provider.getCapabilities?.(model);
      const capabilities = {
        ...capturedModel.capabilities,
        ...liveCapabilities,
        imageInput:
          liveCapabilities?.imageInput ?? capturedModel.capabilities.imageInput,
      };
      const turnModel =
        options.capturedModel ??
        withModelCapabilities(
          capturedModel,
          capabilities,
          options.reasoningEffort ??
            session.reasoningEfforts?.[
              reasoningEffortKey(selected.profileId, model)
            ],
        );
      if (options.images?.length) protectImages(options.images);
      result = await runtime.run(
        session,
        options.images?.length
          ? { text: sanitize(prompt), images: options.images }
          : sanitize(prompt),
        {
          capabilities,
          reasoningEffort: turnModel.reasoningEffort,
          workspaceRoot: projectRoot,
          client: options.interactive ? "opentui" : "cli",
          workspaceObservation: sanitize(workspaceObservation(dynamic)),
          // The terminal owner consumes provider_response_recovery to discard its preview.
          previewProviderText: !!options.uiSnapshot,
          uiSnapshot: options.uiSnapshot,
          mode,
          approvalMode,
          signal,
          onCheckpoint: saveCheckpoint,
          onSessionUsage: events.onSessionUsage,
          contextProviders: contextCollection(extensionScope, sanitize),
          agentEvents: extensionScope.events,
        },
      );
    }
  } catch (error) {
    runtimeFailed = true;
    runtimeFailure = error;
  } finally {
    const cleanup = async (dispose: () => void | Promise<void>) => {
      try {
        await dispose();
      } catch (error) {
        cleanupErrors.push(error);
      }
    };
    await cleanup(detachEvents);
    await cleanup(() => tools.dispose());
  }
  if (cleanupErrors.length)
    throw new AggregateError(
      [
        ...(runtimeFailed
          ? [runtimeFailure]
          : result?.error
            ? [sanitize(result.error)]
            : []),
        ...cleanupErrors,
      ],
      "Request resource cleanup failed; all cleanup operations were attempted.",
    );
  if (runtimeFailed) throw runtimeFailure;
  if (!result) throw new Error("Runtime returned no result.");
  const foregroundCompleted = result.status === "completed";
  const foregroundElapsedMs = Math.max(0, performance.now() - startedAt);
  if (subagents && !options.interactive) {
    await subagents.drain(session.id);
    if (subagents.busy(session.id)) {
      await subagents.cancelOwner(session.id);
      await subagents.drain(session.id, 10_000);
    }
    const children = Object.values(result.session.children ?? {}).map(
      (receipt) => receipt.child,
    );
    // Observability covers the complete session; only work owned by this turn can fail it.
    result.delegation = delegationOutcome(
      children,
      options.compactOnly ? undefined : eventBus.turnId,
    );
    if (result.status === "completed" && result.delegation.blockingIds.length) {
      result.status = "failed";
      result.error = `Не завершены поручения текущего хода: ${result.delegation.blockingIds.join(", ")}. Проверьте их через /agent result ID.`;
      result.errorCode = "SUBAGENT_UNAVAILABLE";
    }
  }
  if (tools.backgrounds && !options.interactive) {
    const tasks = await tools.context.background!.port.list();
    for (const task of tasks)
      if (task.kind === "service" && task.state === "running")
        await tools.context.background!.port.stop(task.id);
    const budget = Math.max(
      0,
      Math.min(
        7200000,
        ...tasks
          .filter((task) => !task.finishedAt)
          .map((task) => Date.parse(task.deadline) - Date.now()),
      ),
    );
    if (tasks.some((task) => !task.finishedAt))
      await tools.backgrounds.drainOwner(session.id, budget);
    await tools.backgrounds.cancelOwner(session.id);
    const outcomes = await tools.context.background!.port.list();
    if (
      outcomes.some(
        (task) => task.state !== "completed" || !task.cleanup.confirmed,
      ) &&
      result.status === "completed"
    ) {
      result.status = "failed";
      result.errorCode = "BACKGROUND_RECOVERY_REQUIRED";
      result.error =
        "Не все фоновые задачи завершились успешно; результаты сохранены в истории.";
    }
  }
  if (
    foregroundCompleted &&
    signal.aborted &&
    (result.status === "completed" ||
      result.errorCode === "SUBAGENT_UNAVAILABLE")
  ) {
    result.status = "cancelled";
    result.errorCode = "CANCELLED";
    result.error = "Запрос отменён.";
  }
  result.elapsedMs = foregroundElapsedMs;
  result.text = sanitize(result.text);
  if (result.error) result.error = sanitize(result.error);
  if (result.pendingQuestion)
    result.pendingQuestion = sanitize(result.pendingQuestion);
  if (result.pendingApproval)
    result.pendingApproval = sanitize(result.pendingApproval);
  result.session.requestTimings ??= [];
  result.session.requestTimings.push({
    afterMessage: result.session.messages.length,
    elapsedMs: result.elapsedMs,
    status: result.status,
    ...(result.error
      ? { error: { code: result.errorCode, message: result.error } }
      : {}),
  });
  await sessionStore.save(result.session);

  return { result, exitCode: exitCodeFor(result) };
}

export async function collectDynamicContext(
  cwd: string,
): Promise<DynamicContext> {
  const [gitBranch, gitStatus] = await Promise.all([
    runGit(["branch", "--show-current"], cwd),
    runGit(["status", "--short", "--", "."], cwd),
  ]);
  return {
    os: `${process.platform} ${process.arch}`,
    shell: hostShell().kind,
    cwd,
    date: new Date().toISOString(),
    gitBranch: gitBranch || undefined,
    gitStatus: gitStatus
      ? gitStatus.split("\n").slice(0, 30).join("\n").slice(0, 4000)
      : undefined,
  };
}

async function runGit(
  args: string[],
  cwd: string,
): Promise<string | undefined> {
  try {
    const result = await execa(
      "git",
      ["--no-optional-locks", "-c", "core.fsmonitor=false", ...args],
      {
        cwd,
        reject: false,
      },
    );
    return result.exitCode === 0 ? result.stdout.trim() : undefined;
  } catch {
    return undefined;
  }
}

export const nonInteractiveResolver: ApprovalResolver = {
  async requestApproval() {
    return "unavailable";
  },
};
