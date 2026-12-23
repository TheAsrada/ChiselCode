import type { ProviderId } from "../providers/contracts.js";

export type {
  DriverId,
  ProfileId,
  ProviderId,
} from "../providers/contracts.js";

import { z } from "zod";
import type {
  ContextCheckpoint,
  ContextCompactionRecord,
} from "../context/types.js";
import type {
  ModelCapabilities,
  TokenCountRequest,
} from "../providers/capabilities.js";
import type { ProviderErrorCode } from "../providers/errors.js";
import type { AgentMode } from "../runtime/agent-mode.js";
import type { TurnState } from "../runtime/turn-state.js";
import type { ApprovalMode } from "../security/approval-mode.js";
import type { ToolInvocationRecord } from "../tools/invocation.js";
export interface FileRevision {
  sha256: string;
  size: number;
}
export interface SessionRuntimeState {
  questionCount?: number;
  turnId?: string;
  turnMode?: AgentMode;
  turnApprovalMode?: ApprovalMode;
  state?: TurnState;
  invocations: Record<string, ToolInvocationRecord>;
  workspaceObservations: Record<string, FileRevision>;
  failedCalls: Record<string, { count: number; workspaceVersion: number }>;
  workspaceVersion?: number;
}
export interface SessionContextState {
  activeCheckpoint?: ContextCheckpoint;
  compactions?: ContextCompactionRecord[];
}

/** @deprecated Use ProviderId; persisted identity is an open string. */
export const ProviderKindSchema = z.string().min(1);
export type ProviderKind = ProviderId;

export const ToolNameSchema = z
  .string()
  .regex(
    /^(?:[a-zA-Z0-9_.:-]{1,128}|ext:[a-zA-Z0-9][a-zA-Z0-9._/-]{0,127}:[a-z][a-z0-9_]{0,63})$/,
  );
export type ToolName = string;

export type JsonObject = Record<string, unknown>;

export interface ToolCall {
  id: string;
  name: ToolName;
  input: JsonObject;
}

export interface TextContent {
  type: "text";
  text: string;
  /** Responses assistant message phase, absent on legacy transports. */
  phase?: "commentary" | "final_answer";
}

export interface ToolUseContent {
  type: "tool_use";
  id: string;
  name: ToolName;
  input: JsonObject;
}

export interface ToolResultContent {
  type: "tool_result";
  toolUseId: string;
  content: string;
  isError?: boolean;
}

export type ImageContent = {
  type: "image";
  image: import("../media/image-attachment.js").ImageAttachment;
};
export type ChatContent =
  | TextContent
  | ImageContent
  | ToolUseContent
  | ToolResultContent;

/** Progress belongs in the transcript, outside the answer or structured payload. */
export function assistantAnswerText(message: ChatMessage): string {
  return message.content
    .flatMap((block) =>
      block.type === "text" && block.phase !== "commentary" ? [block.text] : [],
    )
    .join("\n");
}

export function isAssistantProgress(message: ChatMessage): boolean {
  return (
    message.role === "assistant" &&
    message.content.every(
      (block) =>
        block.type === "text" &&
        (block.phase === "commentary" || !block.text.trim()),
    ) &&
    message.content.some((block) => block.type === "text" && block.text.trim())
  );
}

export function isUserRequest(message: ChatMessage): boolean {
  return (
    message.role === "user" &&
    message.content.length > 0 &&
    message.content.every(({ type }) => type === "text" || type === "image")
  );
}
export type MessageRole = "user" | "assistant";

export interface ChatMessage {
  role: MessageRole;
  content: ChatContent[];
}

export interface SystemMessage {
  role: "system";
  content: string;
}

export type ConversationMessage = ChatMessage | SystemMessage;

export interface ToolDefinition {
  name: ToolName;
  description: string;
  inputSchema: JsonObject;
  requiresApproval: boolean;
}

export interface ModelInfo {
  imageInput?: boolean;
  id: string;
  displayName?: string;
  contextWindow?: number;
  maxInputTokens?: number;
  maxOutputTokens?: number;
  limitsSource?: "provider" | "catalog" | "config";
}

export interface TokenUsage {
  /** Optional observed input for context metering, retained for adapter compatibility. */
  contextInputTokens?: number;
  /** Full input, including cache reads and writes, for new driver usage. */
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens?: number;
  cacheCreationTokens?: number;
}

/** Current retained context, including instructions and tools; never session spend. */
export interface ContextSnapshot {
  model: string;
  observedInputTokens: number;
  contextWindow?: number;
  occupiedTokens?: number;
  /** Local baseline for calibrating later history changes against provider usage. */
  localTokens?: number;
  connectionId?: string;
  windowSource?: "provider" | "catalog" | "config";
  observedAt: string;
  source: "provider_usage" | "count_tokens" | "local_estimate";
  status: "observed" | "estimated";
}

export type ToolImage = Readonly<{ mimeType: "image/png"; bytes: Uint8Array }>;

export interface ProviderRequest {
  /** Core-attested count of durable messages preceding any request-only suffix. */
  historyLength?: number;
  /** Request-only binary data keyed by the ID of a corresponding text result. */
  toolImages?: ReadonlyMap<string, ToolImage>;
  model: string;
  reasoningEffort?: string;
  system: string;
  messages: ChatMessage[];
  tools: ToolDefinition[];
  /** Omit for protocols that can use their own output maximum. */
  maxTokens?: number;
  signal?: AbortSignal;
  /** Internal auxiliary request; adapters may avoid expensive reasoning. */
  purpose?: "context_summary" | "extension_request";
  /** Core-owned per-request transport policy; absent uses driver defaults. */
  transport?: {
    maxRetries: number;
    timeoutMs?: number;
    compatibilityRetries?: boolean;
    /** Remaining physical requests shared by runtime and compatibility retries. */
    retryBudget?: { remaining: number };
    validateTerminal?: boolean;
  };
}

export type StreamEvent =
  | { type: "text_delta"; text: string }
  /** Provider confirmed reasoning has begun without sending reasoning text. */
  | { type: "thinking_start" }
  | { type: "thinking_delta"; text: string }
  /** Progress only. Partial arguments never leave the driver. */
  | { type: "tool_delta" }
  | { type: "tool_call"; call: ToolCall }
  | {
      type: "turn_complete";
      message: ChatMessage;
      stopReason: string;
      usage: TokenUsage;
      usageObserved?: boolean;
    }
  | {
      type: "error";
      message: string;
      code?: ProviderErrorCode;
      usage?: TokenUsage;
      status?: number;
      retryable?: boolean;
      retryAfterMs?: number;
      upstreamCode?: string;
    };

export interface ProviderAdapter {
  /** @deprecated Drivers expose this alias for legacy constructors. */
  readonly kind?: ProviderId;
  readonly providerId: ProviderId;
  streamChat(request: ProviderRequest): AsyncIterable<StreamEvent>;
  listModels?(): Promise<ModelInfo[]>;
  checkConnection?(): Promise<
    import("../providers/contracts.js").ProviderHealthResult
  >;
  getCapabilities?(model: string): Promise<ModelCapabilities>;
  countTokens?(request: TokenCountRequest): Promise<number | undefined>;
}

export interface ProjectConfig {
  questions?: "ask" | "assume";
  externalExtensions?: { disabled?: boolean; disabledIds?: string[] };
  browser?: import("zod").infer<
    typeof import("../browser/config.js").ProjectBrowserConfigSchema
  >;
  backgroundTasks?: import("../background/config.js").ProjectBackgroundConfig;
  subagents?: import("../subagents/config.js").ProjectSubagentConfig;
  lsp?: import("../lsp/config.js").ProjectLspConfig;
  web?: import("../web/schema.js").ProjectWebConfig;
  mcp?: import("../mcp/schema.js").McpConfig;
  mcpDiagnostics?: import("../mcp/configuration.js").McpConfigDiagnostic[];
  context?: Partial<import("../context/types.js").ContextOptions>;
  tools?: { maxParallelReads?: number };
  editing?: { requireFreshRead?: boolean };
  allowedCommands: string[];
  deniedCommands: string[];
  ignorePatterns: string[];
  autoApprove: boolean;
}

export interface ProviderConfig {
  provider: ProviderId;
  apiKeyRef?: string;
  baseUrl?: string;
  defaultModel?: string;
}

export interface GlobalConfig {
  browser?: import("zod").infer<
    typeof import("../browser/config.js").BrowserConfigSchema
  >;
  backgroundTasks?: import("../background/config.js").BackgroundConfig;
  subagents?: import("../subagents/config.js").SubagentConfig;
  lsp?: import("../lsp/config.js").LspConfig;
  web?: import("../web/schema.js").WebConfig;
  schemaVersion: 2;
  defaultProfileId?: string;
  profiles: Record<string, import("../providers/contracts.js").ProviderProfile>;
  mcp?: import("../mcp/schema.js").McpConfig;
  mcpDiagnostics?: import("../mcp/configuration.js").McpConfigDiagnostic[];
  permissions?: { allowBypassPermissions?: boolean };
  [key: string]: unknown;
  /** @deprecated Non-persisted accessor. Use defaultProfileId. */
  defaultProvider?: ProviderId;
  /** @deprecated Non-persisted accessor. Use profiles[id].defaultModel. */
  defaultModel?: string;
  /** @deprecated Only unambiguous legacy provider configurations are projected. */
  providers: Partial<Record<ProviderId, ProviderConfig>>;
  ui?: {
    lastModelSelection?: { provider: string; profileId: string; model: string };
    startupIntroSeen?: boolean;
    pendingSetupProfileId?: string;
    motion?: "full" | "reduced";
    /** @deprecated Legacy input only; panel visibility is local to the current screen. */
    sidebarMode?: "auto" | "show" | "hide";
    theme?: import("../themes/palettes.js").ThemeName;
    accent?: string;
    backdropColors?: Record<string, Record<string, string>>;
  };
}

export interface UndoEntry {
  path: string;
  before: string | null;
  after: string | null;
  createdAt: string;
}

export interface Session {
  subagent?: {
    id: string;
    ownerId: string;
    parentRoot: string;
    mode: "readonly" | "coding";
    depth: 1;
  };
  children?: Record<string, import("../subagents/contracts.js").ChildReceipt>;
  backgroundTasks?: Record<
    string,
    import("../background/contracts.js").BackgroundReceipt
  >;
  /** Private deterministic shell execution; ordinary resume must reject it. */
  backgroundExecution?: { id: string; ownerId: string };
  /** Presentation only; never a worktree access/ownership capability. */
  worktree?: { id: string; label: string; base: string; origin: string };
  /** Separate expense ownership. Side records never enter provider history or compaction. */
  mainSpend?: import("../models/contracts.js").ModelSpend;
  sideQueries?: import("../models/contracts.js").SideQueryRecord[];
  sideQuerySpend?: Record<string, import("../models/contracts.js").ModelSpend>;
  id: string;
  projectPath: string;
  messages: ChatMessage[];
  runtime?: SessionRuntimeState;
  context?: SessionContextState;
  model: string;
  /** Explicit levels keyed by the serialized [profileId, model] pair. */
  reasoningEfforts?: Record<string, string>;
  /** Selected workflow for subsequent requests; old sessions default to Build. */
  mode?: AgentMode;
  /** Selected permission interaction; omitted in legacy records. */
  approvalMode?: ApprovalMode;
  providerId: string;
  profileId: string;
  /** @deprecated Non-persisted alias for providerId. */
  provider: ProviderId;
  totalTokens: TokenUsage;
  contextSnapshot?: ContextSnapshot;
  /** Compatibility known subtotal; use costEstimate for model-visible total availability. */
  totalCost: number;
  costEstimate?: import("../providers/contracts.js").CostEstimate;
  undoStack: UndoEntry[];
  createdAt: string;
  updatedAt: string;
  /** Короткое название для списков: первая строка первого промпта. */
  title?: string;
  titleSource?: "auto" | "user";
  gitBranch?: string;
  /** UI-only applied diffs keyed by tool-use id; never part of provider messages. */
  fileDiffs?: Record<string, FileDiff>;
  /** UI-only request durations, placed after this many messages during replay. */
  requestTimings?: RequestTiming[];
  chatPresentations?: Array<{
    afterMessage: number;
    presentation: import("./chat-presentation.js").OwnedChatPresentation;
  }>;
}

export interface RequestTiming {
  error?: { code?: string; message: string };
  afterMessage: number;
  elapsedMs: number;
  status: AgentResult["status"];
}

export interface FileDiff {
  path: string;
  kind: "create" | "edit" | "delete";
  patch: string;
  additions: number;
  deletions: number;
}

export type RunCleanupError = {
  code: "WORKSPACE_LEASE_CLEANUP_FAILED" | "EXTENSION_CLEANUP_FAILED";
  message: string;
};

export interface ToolExecutionResult {
  cleanupError?: RunCleanupError;
  presentation?: import("./chat-presentation.js").OwnedChatPresentation;
  /** Observed references for replay and compaction; external material remains untrusted. */
  references?: Array<{
    uri: string;
    title?: string;
    kind: "opened" | "search_result";
  }>;
  contentTrust?: "untrusted_external";
  output: string;
  isError?: boolean;
  pendingQuestion?: import("../tools/ask-user.js").PendingQuestion;
  requiresApproval?: boolean;
  preview?: string;
  fileDiff?: FileDiff;
  diffs?: FileDiff[];
  errorCode?: string;
  rawOutput?: string;
  artifact?: { uri: string; tokens: number };
  details?: Record<string, unknown>;
  sandboxed?: boolean;
}

export interface AgentResult {
  cleanupError?: RunCleanupError;
  delegation?: ReturnType<
    typeof import("../subagents/outcome.js").delegationOutcome
  >;
  status:
    | "completed"
    | "question_required"
    | "approval_required"
    | "failed"
    | "cancelled";
  elapsedMs?: number;
  text: string;
  session: Session;
  error?: string;
  errorCode?: string;
  pendingQuestion?: import("../tools/ask-user.js").PendingQuestion;
  pendingApproval?: { tool: ToolName; preview: string };
}
