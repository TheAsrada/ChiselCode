import type { CapturedCommandModel } from "../app/model-command.js";
import type { PreparedExtensionCommand } from "../app/run-command.js";
import type { RunOptions } from "../app/run-prompt.js";
import type { WorkspaceExtensionScope } from "../extensions/host.js";
import { discardImage } from "../media/image-attachment.js";
import type { AgentMode } from "../runtime/agent-mode.js";
import type { ApprovalMode } from "../security/approval-mode.js";
import type { ToolExecutionResult } from "../types/domain.js";
import { createTuiApprovalResolver } from "./tui-contract.js";
import type { TuiPresentationController as TuiController } from "./tui-controller.js";

export interface QueuedTabPrompt {
  kind: "prompt";
  images?: readonly import("../media/image-attachment.js").ImageAttachment[];
  capturedModel?: Promise<
    import("../app/model-runtime.js").CapturedModelConfiguration | undefined
  >;
  input: string;
  mode: AgentMode;
  approvalMode: ApprovalMode;
  modelOptions: RunOptions;
  generation: number;
  root: string;
}
export interface QueuedTabCommand
  extends Omit<QueuedTabPrompt, "kind" | "capturedModel"> {
  kind: "command" | "ui_tool";
  prepared: PreparedExtensionCommand;
  capturedModel?: CapturedCommandModel;
  scope: WorkspaceExtensionScope;
  /** Optional Settings waiter; the operation still belongs to this conversation. */
  onResult?(result: ToolExecutionResult): void;
}
export interface QueuedTabCompact
  extends Omit<QueuedTabPrompt, "kind" | "capturedModel"> {
  kind: "compact";
  onResult?(result: ToolExecutionResult): void;
}
export type QueuedTabOperation =
  | QueuedTabPrompt
  | QueuedTabCompact
  | QueuedTabCommand;

export type PendingTabOperation = QueuedTabOperation & { queueId: number };

/** Execution belongs to the conversation, even while its screen is unmounted. */
export class TuiTabExecution {
  backgroundControls?: import("../background/binding.js").BackgroundControls;
  subagentControls?: import("../app/subagent-binding.js").SubagentControls;
  readonly sideRuns = new Map<
    string,
    { abort: AbortController; promise: Promise<void> }
  >();
  get foregroundBusy(): boolean {
    return (
      !!this.activeRun ||
      this.pendingOperations.length > 0 ||
      this.pendingSubmissions.size > 0
    );
  }
  cancelSides(): void {
    for (const run of this.sideRuns.values()) run.abort.abort();
  }
  activeRun?: Promise<void>;
  abort?: AbortController;
  readonly pendingOperations: PendingTabOperation[] = [];
  private queueId = 0;
  /** Cancellable waits before a slash head can be resolved, never a second execution queue. */
  readonly pendingSubmissions = new Set<AbortController>();
  readonly approvalResolver;

  constructor(private readonly controller: TuiController) {
    this.approvalResolver = createTuiApprovalResolver({
      allowUnbound: true,
      queueApprovals: true,
      onChange: (request) => {
        if (!request?.owner?.childId) controller.setAwaitingApproval(!!request);
      },
    });
  }

  get busy(): boolean {
    return this.closeBlocked || this.backgroundControls?.busy() === true;
  }

  /** Background processes are stopped by owner disposal when their tab closes. */
  get closeBlocked(): boolean {
    return (
      !!this.activeRun ||
      this.pendingOperations.length > 0 ||
      this.pendingSubmissions.size > 0 ||
      this.sideRuns.size > 0 ||
      this.subagentControls?.busy() === true
    );
  }

  enqueue(operation: QueuedTabOperation): void {
    this.pendingOperations.push(
      Object.assign(operation, { queueId: ++this.queueId }),
    );
    this.controller.setBusy(true);
  }

  removeQueued(item: PendingTabOperation): void {
    const index = this.pendingOperations.indexOf(item);
    if (index < 0) return;
    this.pendingOperations.splice(index, 1);
    this.cancelQueued(item);
    this.controller.setBusy(this.foregroundBusy);
  }

  private cancelQueued(item: QueuedTabOperation): void {
    if (item.kind === "prompt") {
      for (const image of item.images ?? [])
        void discardImage(image).catch(() => {});
    } else {
      item.onResult?.({
        output: "Queued command cancelled.",
        isError: true,
        errorCode: "CANCELLED",
      });
    }
  }

  cancel(): void {
    this.controller.stopRequestActivity();
    for (const item of this.pendingOperations.splice(0))
      this.cancelQueued(item);
    for (const submission of this.pendingSubmissions) submission.abort();
    this.pendingSubmissions.clear();
    this.abort?.abort();
    void this.backgroundControls?.cancel().catch(() => {});
    void this.subagentControls?.cancel().catch(() => {});
    this.approvalResolver.cancel();
    this.controller.setBusy(this.foregroundBusy);
  }

  dispose(): void {
    this.cancelSides();
    this.cancel();
    void this.backgroundControls?.close().catch(() => {});
    void this.subagentControls?.close().catch(() => {});
    this.approvalResolver.dispose();
  }
}
