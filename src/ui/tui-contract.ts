import type { ImageAttachment } from "../media/image-attachment.js";
import type {
  ApprovalDecision,
  ApprovalRequest,
  ApprovalResolver,
} from "../security/approval.js";
import type { AskUser, QuestionRequest } from "../tools/ask-user.js";
import type { ChatCard, OwnedChatCard } from "../types/chat-presentation.js";
import type { FileDiff } from "../types/domain.js";

export interface TuiApprovalResolver extends ApprovalResolver {
  requestQuestion: AskUser;
  bind(
    setter?: (request: ApprovalRequest | undefined) => void,
    questionSetter?: (request: QuestionRequest | undefined) => void,
  ): void;
  openQuestion(childId: string): boolean;
  answer(request: QuestionRequest, text: string | null): void;
  readonly hasQuestions: boolean;
  resolve(decision: ApprovalDecision, request?: ApprovalRequest): void;
  cancel(scope?: "foreground" | "all"): void;
  dispose(): void;
}

export type TranscriptTone =
  | "assistant"
  | "user"
  | "tool"
  | "info"
  | "warn"
  | "error"
  | "success"
  | "dim"
  | "context"
  | "logo";

export interface TuiTranscriptLine {
  id: number;
  text: string;
  tone?: TranscriptTone;
  header?: "title" | "meta";
  fileDiff?: FileDiff;
}
export interface TuiTranscript {
  upsertToolAction?(
    update: import("./tool-actions.js").ToolActionUpdate,
  ): boolean;
  append(
    line: string,
    tone?: TranscriptTone,
    fileDiff?: FileDiff,
    images?: readonly ImageAttachment[],
  ): void;
  upsertCard?(extensionId: string, card: ChatCard): void;
  setToolActivity(text?: string): void;
  appendToLast(text: string): void;
  replace?(
    entries: Array<{
      text: string;
      tone?: TranscriptTone;
      fileDiff?: FileDiff;
      images?: readonly ImageAttachment[];
      chatCard?: OwnedChatCard;
      toolAction?: import("./tool-actions.js").ToolAction;
      toolBoundary?: string;
    }>,
  ): void;
  clear(): void;
}

export function createTuiApprovalResolver(
  options: {
    allowUnbound?: boolean;
    /** A standalone screen has no durable owner for a second approval. */
    queueApprovals?: boolean;
    onChange?: (request: ApprovalRequest | QuestionRequest | undefined) => void;
  } = {},
): TuiApprovalResolver {
  type Item = {
    hidden: boolean;
    detach(): void;
  } & (
    | {
        kind: "approval";
        request: ApprovalRequest;
        resolve(value: ApprovalDecision): void;
      }
    | {
        kind: "question";
        request: QuestionRequest;
        resolve(value: string | null): void;
      }
  );
  const queue: Item[] = [];
  let active: Item | undefined;
  let showApproval: Parameters<TuiApprovalResolver["bind"]>[0];
  let showQuestion: Parameters<TuiApprovalResolver["bind"]>[1];
  let disposed = false;
  const display = () => {
    showApproval?.(active?.kind === "approval" ? active.request : undefined);
    showQuestion?.(active?.kind === "question" ? active.request : undefined);
  };
  const pump = () => {
    if (active) return;
    active = queue.find((item) => !item.hidden);
    display();
    options.onChange?.(
      active?.request.owner?.childId ? undefined : active?.request,
    );
  };
  const remove = (item: Item) => {
    const index = queue.indexOf(item);
    if (index < 0) return;
    item.detach();
    queue.splice(index, 1);
    if (active === item) active = undefined;
    pump();
  };
  const cancel = (item: Item) => {
    if (item.kind === "approval") item.resolve("unavailable");
    else item.resolve(null);
    remove(item);
  };
  const enqueue = (item: Item, signal?: AbortSignal) => {
    const abort = () => cancel(item);
    signal?.addEventListener("abort", abort, { once: true });
    item.detach = () => signal?.removeEventListener("abort", abort);
    queue.push(item);
    pump();
  };
  return {
    get hasQuestions() {
      return queue.some((item) => item.kind === "question");
    },
    async requestApproval(request, signal) {
      if (
        disposed ||
        signal?.aborted ||
        (!showApproval && !options.allowUnbound) ||
        queue.some(
          (item) =>
            item.kind === "approval" &&
            (!options.queueApprovals || item.request === request),
        )
      )
        return "unavailable";
      return new Promise<ApprovalDecision>((resolve) =>
        enqueue(
          { kind: "approval", request, resolve, hidden: false, detach() {} },
          signal,
        ),
      );
    },
    async requestQuestion(request, signal) {
      if (
        disposed ||
        signal?.aborted ||
        (!showQuestion && !options.allowUnbound)
      )
        return null;
      return new Promise<string | null>((resolve) =>
        enqueue(
          {
            kind: "question",
            request,
            resolve,
            hidden: !!request.owner?.childId,
            detach() {},
          },
          signal,
        ),
      );
    },
    openQuestion(childId) {
      const item = queue.find(
        (item) =>
          item.kind === "question" && item.request.owner?.childId === childId,
      );
      if (!item) return false;
      item.hidden = false;
      pump();
      return true;
    },
    bind(setter, questionSetter) {
      showApproval = setter;
      showQuestion = questionSetter;
      display();
    },
    resolve(decision, request) {
      if (
        active?.kind !== "approval" ||
        (request && request !== active.request)
      )
        return;
      active.resolve(decision);
      remove(active);
    },
    answer(request, text) {
      if (active?.kind !== "question" || active.request !== request) return;
      active.resolve(text);
      remove(active);
    },
    cancel(scope = "all") {
      for (const item of [...queue])
        if (scope === "all" || !item.request.owner?.childId) cancel(item);
    },
    dispose() {
      disposed = true;
      for (const item of [...queue]) cancel(item);
      showApproval = undefined;
      showQuestion = undefined;
    },
  };
}
