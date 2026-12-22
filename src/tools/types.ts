import type { ToolResultStore } from "../context/tool-result-store.js";
import type { AgentMode } from "../runtime/agent-mode.js";
import type { RuntimeEventBus } from "../runtime/events.js";
import type { ApprovalMode } from "../security/approval-mode.js";
import type { SandboxExecutor } from "../security/sandbox.js";
import type { WorkspacePolicy } from "../security/workspace-policy.js";
import type { ChatStyle } from "../types/chat-presentation.js";
import type {
  JsonObject,
  Session,
  ToolDefinition,
  ToolExecutionResult,
} from "../types/domain.js";
import type { EditingService } from "./editing/service.js";
import type { ToolEffect } from "./effects.js";
export interface ToolSpec extends Omit<ToolDefinition, "requiresApproval"> {
  effect: ToolEffect;
  source?: ToolSource;
  chat?: ChatStyle;
  pinned?: boolean;
  /** Trusted native guidance, composed only for tools actually selected for a turn. */
  guidance?: string;
  /** A local MCP process may touch its cwd even when its API writes externally. */
  workspaceAccess?: "read" | "write" | "none";
  permission: string;
  parallelSafe: boolean;
  outputPolicy?: { maxInlineTokens?: number };
  timeoutMs?: number;
}

export type McpToolCategory = "read" | "write" | "destructive" | "unknown";
export type ToolSource =
  | { type: "web"; operation: "search" | "fetch" | "download" }
  | { type: "local" }
  | { type: "skill" }
  | {
      type: "extension";
      extensionId: string;
      originalName: string;
      chat?: ChatStyle;
    }
  | {
      type: "mcp";
      serverId: string;
      originalName: string;
      serverTitle: string;
      title?: string;
      category: McpToolCategory;
      annotations?: {
        readOnlyHint?: boolean;
        destructiveHint?: boolean;
        idempotentHint?: boolean;
        openWorldHint?: boolean;
      };
      classificationReason: string;
    };
export interface ToolExecutionConstraint {
  allows(handler: ToolHandler): boolean;
  beforePrepare(handler: ToolHandler): Promise<void>;
  beforeExecute(handler: ToolHandler): Promise<void>;
  authorizeNetwork?(
    request: import("../security/approval.js").ApprovalRequest,
    approvedOnce: boolean,
  ): import("../security/network-policy.js").NetworkAuthorization;
  decision(
    request: import("../security/approval.js").ApprovalRequest,
    handler: ToolHandler,
  ): import("../security/permission-policy.js").PermissionDecision;
}
export interface ConversationToolOwner {
  readonly id: string;
  readonly signal: AbortSignal;
}
/** Local commands have their own operation ID even while a model turn waits for an answer. */
export function toolTurnId(
  context: Pick<ToolContext, "events" | "session">,
): string | undefined {
  return context.events?.turnId ?? context.session.runtime?.turnId;
}
export interface ToolContext {
  askUser?: import("./ask-user.js").AskUser;
  readonly conversationOwner?: ConversationToolOwner;
  readonly offerToolImage?: (
    origin: import("./image-output.js").ImageOrigin,
    image: import("../types/domain.js").ToolImage,
  ) => Promise<boolean>;
  readonly extensionActivation?: import("../extensions/activation.js").ExtensionActivation;
  readonly background?: import("../background/binding.js").BackgroundToolBinding;
  readonly backgroundExecution?: object;
  /** Private core lease grant; never accepted from model/extension DTOs. */
  readonly shellLeaseAuthorization?: object;
  readonly promoteShellApproval?: (signal: AbortSignal) => Promise<void>;
  readonly subagentAuthorization?: object;
  readonly subagentTools?: import("../subagents/service.js").SubagentToolBinding;
  readonly executionConstraint?: ToolExecutionConstraint;
  readonly approvalOwner?: Omit<
    NonNullable<import("../security/approval.js").ApprovalRequest["owner"]>,
    "invocationId"
  >;
  readonly invocationId?: string;
  readonly worktrees?: import("../worktrees/service.js").WorktreeWorkspacePort;
  /** Single-use core grant, created only after guards and permissions. */
  readonly worktreeAuthorization?: object;
  /** Execution capability issued by the permission layer, not model input. */
  networkAuthorization?: import("../security/network-policy.js").NetworkAuthorization;
  /** Immutable override for the request; never a mutable UI selection. */
  readonly mode?: AgentMode;
  readonly approvalMode?: ApprovalMode;
  session: Session;
  workspace: WorkspacePolicy;
  editing: EditingService;
  artifacts: ToolResultStore;
  sandbox: SandboxExecutor;
  events: RuntimeEventBus;
  signal?: AbortSignal;
  checkpoint: () => Promise<void>;
  /** Applied before artifact storage as well as model-visible inline output. */
  sanitizeResult?: (result: ToolExecutionResult) => ToolExecutionResult;
  sanitizeApproval?: (
    request: import("../security/approval.js").ApprovalRequest,
  ) => import("../security/approval.js").ApprovalRequest;
}
export interface ToolPlan<T = unknown> {
  network?: import("../security/network-policy.js").NetworkRequest;
  data: T;
  preview: string;
  resources: string[];
  command?: string;
  diffs?: import("../types/domain.js").FileDiff[];
  approval?: import("../security/approval.js").McpApprovalPreview;
}
export interface ToolHandler {
  spec: ToolSpec;
  /** Internal provider lifetime; combined with invocation cancellation by core. */
  readonly lifetimeSignal?: AbortSignal;
  readonly extensionActivation?: import("../extensions/activation.js").ExtensionActivation;
  permissions?(): import("../mcp/schema.js").McpPermissions;
  rememberApproval?(): Promise<void>;
  parse(input: JsonObject): unknown;
  prepare(context: ToolContext, input: unknown): Promise<ToolPlan>;
  execute(context: ToolContext, plan: ToolPlan): Promise<ToolExecutionResult>;
}
export interface ToolProvider {
  listTools(): Promise<ToolSpec[]>;
  getHandler(name: string): Promise<ToolHandler>;
}
