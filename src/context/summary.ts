import { imageLabel } from "../media/image-attachment.js";
import type { ToolInvocationRecord } from "../tools/invocation.js";
import type { ChatMessage } from "../types/domain.js";
import type { StructuredSummary } from "./types.js";

const BEFORE_EDIT = "[before a later edit] ";

export function emptySummary(): StructuredSummary {
  return {
    goal: "",
    userConstraints: [],
    relevantArchitecture: [],
    decisions: [],
    workCompleted: [],
    changedFiles: {},
    verification: [],
    failedAttempts: [],
    openProblems: [],
    importantReferences: [],
    nextAction:
      "Continue the user's task, inspect current files and verify the changes.",
  };
}
/** Deterministic evidence summary. A model summarizer can implement the same contract. */
export function summarize(
  messages: ChatMessage[],
  prior?: StructuredSummary,
  invocations?: Record<string, ToolInvocationRecord>,
): StructuredSummary {
  const summary = structuredClone(prior ?? emptySummary());
  const calls = new Map(
    messages.flatMap((message) =>
      message.content.flatMap((item) =>
        item.type === "tool_use" ? [[item.id, item] as const] : [],
      ),
    ),
  );
  for (const message of messages)
    for (const item of message.content) {
      if (item.type === "text") {
        if (message.role === "user") {
          summary.goal = item.text;
          // Never silently discard user constraints to make room for tool logs.
          if (!summary.userConstraints.includes(item.text))
            summary.userConstraints.push(item.text);
        } else if (item.phase !== "commentary") {
          summary.nextAction =
            item.text.split("\n").filter(Boolean).at(-1)?.slice(0, 1000) ??
            summary.nextAction;
          for (const line of item.text.split("\n").filter(Boolean)) {
            if (/decid|choose|решени|выбран/i.test(line))
              summary.decisions.push(line.slice(0, 1000));
            if (/architect|структур|интерфейс/i.test(line))
              summary.relevantArchitecture.push(line.slice(0, 1000));
          }
        }
      } else if (item.type === "image") {
        summary.importantReferences.push(
          `Фото в истории: ${imageLabel(item.image)}`,
        );
      } else if (item.type === "tool_use") {
        const path =
          typeof item.input.path === "string" ? item.input.path : undefined;
        if (path) summary.importantReferences.push(`${item.name}: ${path}`);
      } else {
        const record = invocations?.[item.toolUseId];
        const call = record ?? calls.get(item.toolUseId);
        const result = record?.originalResult ?? record?.result;
        const command =
          call?.name === "run_shell" && typeof call.input.command === "string"
            ? call.input.command
            : undefined;
        // A nonzero exit is a successful tool invocation with a failed process.
        // Never infer success from the log, an intercepted call or a launch ID.
        const exit = result?.details?.exitCode;
        const failed =
          item.isError ||
          result?.isError ||
          (command !== undefined && typeof exit === "number" && exit !== 0);
        // Identical commands in another directory or worktree verify different code.
        const scope = call?.input;
        const location =
          scope?.scratch ||
          scope?.targetWorktreeId ||
          (scope?.cwd && scope.cwd !== ".")
            ? ` ${JSON.stringify({ cwd: scope.cwd, scratch: scope.scratch, worktree: scope.targetWorktreeId })}`
            : "";
        const prefix = command
          ? `run_shell [${command}]${location}: `
          : `${call?.name ?? "tool"}: `;
        const outcome =
          command && typeof exit === "number"
            ? `[exit ${exit}] `
            : failed
              ? "[failed] "
              : "";
        const detail = prefix + outcome + item.content.slice(0, 1500);
        // Preserve the actual result and chronology across repeated compactions.
        // A later edit may invalidate a check, even when the command exited 0.
        const edited =
          !result?.details?.extensionIntercepted &&
          (result?.diffs?.length || result?.fileDiff);
        if (edited)
          summary.verification = summary.verification.map((entry) =>
            entry.startsWith(BEFORE_EDIT) ? entry : BEFORE_EDIT + entry,
          );
        if (failed) {
          summary.failedAttempts.push(detail);
          summary.openProblems.push(detail);
        } else if (edited) {
          summary.workCompleted.push(detail);
        }
        if (
          command &&
          !call?.input.background &&
          !result?.details?.extensionIntercepted &&
          /test|typecheck|lint|check|build/i.test(command) &&
          (failed || exit === 0)
        ) {
          if (!failed)
            summary.openProblems = summary.openProblems.filter(
              (problem) => !problem.startsWith(prefix),
            );
          summary.verification = summary.verification.filter(
            (entry) =>
              !entry.startsWith(prefix) &&
              !entry.startsWith(BEFORE_EDIT + prefix),
          );
          summary.verification.push(detail);
        }
      }
    }
  for (const field of [
    "relevantArchitecture",
    "decisions",
    "workCompleted",
    "verification",
    "failedAttempts",
    "openProblems",
    "importantReferences",
  ] as const)
    summary[field] = [...new Set(summary[field])].slice(-32);
  return summary;
}
export function summaryText(
  summary: StructuredSummary,
  clarifications?: readonly unknown[],
): string {
  return JSON.stringify({
    ...summary,
    ...(clarifications?.length ? { clarifications } : {}),
  })
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e");
}
