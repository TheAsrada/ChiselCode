import { join } from "node:path";
import { ToolResultStore } from "../context/tool-result-store.js";
import type { ToolGuardPort } from "../extensions/contracts.js";
import { sessionsRootDir } from "../paths/home.js";
import { type AgentMode, DEFAULT_AGENT_MODE } from "../runtime/agent-mode.js";
import { RuntimeEventBus } from "../runtime/events.js";
import type { ApprovalGate, ApprovalRequest } from "../security/approval.js";
import {
  type ApprovalMode,
  resolveApprovalMode,
} from "../security/approval-mode.js";
import { HostSandboxExecutor } from "../security/sandbox.js";
import { WorkspacePolicy } from "../security/workspace-policy.js";
import { initializeSessionState } from "../sessions/migrations.js";
import type { RemoteSkills } from "../skills/remote.js";
import type { Skill } from "../skills/skills.js";
import type { Session, ToolExecutionResult } from "../types/domain.js";
import { askUserTool, QUESTION_LIMIT } from "./ask-user.js";
import { ToolCatalog } from "./catalog.js";
import { EditingService } from "./editing/service.js";
import { ToolExecutor } from "./executor.js";
import { LocalToolProvider, SkillsToolProvider } from "./local/provider.js";
import type { ActiveSkillReaders } from "./local/skills.js";
import { ToolScheduler } from "./scheduler.js";
import type { ToolContext } from "./types.js";
export function createLocalToolRuntime(
  root: string,
  ignorePatterns: string[],
  gate: ApprovalGate,
  session: Session,
  skills: readonly Skill[] = [],
  options: {
    askUser?: ToolContext["askUser"];
    extensionActivation?: ToolContext["extensionActivation"];
    mode?: AgentMode;
    approvalMode?: ApprovalMode;
    events?: RuntimeEventBus;
    signal?: AbortSignal;
    checkpoint?: () => Promise<void>;
    sanitizeResult?: (result: ToolExecutionResult) => ToolExecutionResult;
    sanitizeApproval?: (request: ApprovalRequest) => ApprovalRequest;
    artifactDirectory?: string;
    maxInlineTokens?: number;
    maxParallelReads?: number;
    requireFreshRead?: boolean;
    toolGuards?: ToolGuardPort;
    agentEvents?: import("../extensions/agent-events.js").AgentEventPort;
    executionConstraint?: import("./types.js").ToolExecutionConstraint;
    imageOutput?: import("./image-output.js").ToolImageOutput;
    conversationOwner?: ToolContext["conversationOwner"];
    approvalOwner?: import("./types.js").ToolContext["approvalOwner"];
    background?: import("../background/binding.js").BackgroundToolBinding;
    subagentTools?: import("../subagents/service.js").SubagentToolBinding;
    activeSkills?: ActiveSkillReaders;
    skillsCatalog?: () => readonly Skill[];
    remoteSkills?: RemoteSkills;
    worktrees?: import("../worktrees/service.js").WorktreeWorkspacePort;
    modelVisible?: (handler: import("./types.js").ToolHandler) => boolean;
    unavailable?: (
      handler: import("./types.js").ToolHandler,
    ) => import("../runtime/errors.js").RuntimeError | undefined;
  } = {},
) {
  initializeSessionState(session);
  const workspace = new WorkspacePolicy(root, ignorePatterns);
  const catalog = new ToolCatalog(
    () =>
      options.mode ??
      session.runtime?.turnMode ??
      session.mode ??
      DEFAULT_AGENT_MODE,
    (handler) =>
      (handler !== askUserTool ||
        (session.runtime?.questionCount ?? 0) < QUESTION_LIMIT) &&
      (handler.spec.source?.type !== "extension" ||
        handler.spec.source.extensionId !== "builtin.subagents" ||
        !handler.spec.source.originalName.startsWith("submit_") ||
        options.subagentTools?.canSubmit === true) &&
      (options.executionConstraint?.allows(handler) ?? true) &&
      (options.modelVisible?.(handler) ?? true),
    options.unavailable,
  );
  for (const handler of [
    ...(options.askUser ? [askUserTool] : []),
    ...new LocalToolProvider().handlers,
    ...new SkillsToolProvider(
      options.skillsCatalog ?? skills,
      options.remoteSkills,
      options.activeSkills,
    ).handlers,
  ])
    catalog.register(handler);
  const context: ToolContext = {
    askUser: options.askUser,
    extensionActivation: options.extensionActivation,
    background: options.background,
    executionConstraint: options.executionConstraint,
    approvalOwner: options.approvalOwner,
    conversationOwner: options.conversationOwner,
    subagentTools: options.subagentTools,
    worktrees: options.worktrees,
    mode: options.mode,
    approvalMode: options.approvalMode,
    session,
    workspace,
    editing: new EditingService(
      workspace,
      session.runtime?.workspaceObservations ?? {},
      options.requireFreshRead,
    ),
    artifacts: new ToolResultStore(
      options.artifactDirectory ??
        join(sessionsRootDir(), "artifacts", session.id),
    ),
    sandbox: new HostSandboxExecutor(),
    events: options.events ?? new RuntimeEventBus(session.id),
    signal: options.signal,
    checkpoint: options.checkpoint ?? (async () => {}),
    sanitizeResult: options.sanitizeResult,
    sanitizeApproval: options.sanitizeApproval,
  };
  const executor = new ToolExecutor(
    catalog,
    gate,
    context,
    options.maxInlineTokens,
    options.toolGuards,
    options.agentEvents,
    options.imageOutput,
  );
  context.events.agentEvents = options.agentEvents;
  context.events.agentSignal = options.signal;
  const scheduler = new ToolScheduler(executor, options.maxParallelReads);
  const getApprovalMode = (requested?: ApprovalMode) =>
    resolveApprovalMode({
      saved:
        requested ??
        options.approvalMode ??
        session.runtime?.turnApprovalMode ??
        session.approvalMode ??
        gate.policy.approvalMode,
      allowBypassPermissions: gate.policy.bypassAllowed,
    });
  return { catalog, executor, scheduler, context, getApprovalMode };
}
