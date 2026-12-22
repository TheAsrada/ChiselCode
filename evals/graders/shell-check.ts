import { resolve } from "node:path";
import type { RuntimeEvent } from "../../src/runtime/events.js";
import { matchShellCommand } from "./shell-command.js";

// The evaluator's own command and the agent's foreground check are separate
// evidence. Correlate by invocation, never by log text or the tool's isError alone.
export function shellCheck(
  trace: RuntimeEvent[],
  command: string,
  reproduce: boolean,
  root: string,
  match: "exact" | "project_command" = "exact",
) {
  const calls = new Map<string, { revision: number; wrapped: boolean }>();
  const announcedEdits = new Set<string>();
  const exits: number[] = [];
  let checked = false;
  let revision = 0;
  let reproduced = false;
  for (const event of trace) {
    const { invocationId, result, input } = event;
    const terminal =
      event.type === "tool_completed" || event.type === "tool_failed";
    if (
      (terminal || event.type === "workspace_changed") &&
      (result?.diffs?.length || result?.fileDiff) &&
      !result.details?.extensionIntercepted
    ) {
      // The executor can announce one diff before publishing its terminal event.
      // Count the edit when first observed, not twice on either side of a check.
      if (!invocationId || !announcedEdits.has(invocationId)) {
        revision++;
        checked = false;
      }
      if (event.type === "workspace_changed" && invocationId)
        announcedEdits.add(invocationId);
    }
    if (terminal && invocationId) announcedEdits.delete(invocationId);
    if (!invocationId || event.name !== "run_shell") continue;
    if (
      event.type === "tool_queued" &&
      typeof input?.command === "string" &&
      (input.cwd === undefined ||
        (typeof input.cwd === "string" &&
          resolve(root, input.cwd) === resolve(root))) &&
      !input.background &&
      !input.scratch &&
      !input.targetWorktreeId
    ) {
      const kind = matchShellCommand(input.command, command, root, match);
      if (kind)
        calls.set(invocationId, { revision, wrapped: kind === "root_cd" });
    }
    const call = calls.get(invocationId);
    if (!call) continue;
    // Some historical traces only have queue/completion. Starting at the queue
    // is conservative in that case: a concurrent edit invalidates the run.
    if (event.type === "tool_started") call.revision = revision;
    if (!terminal) continue;
    calls.delete(invocationId);
    const current = call.revision === revision;
    if (current) checked = false;
    const shell = result?.details?.shell as Record<string, unknown> | undefined;
    const code = shell?.exitCode;
    if (
      event.type !== "tool_completed" ||
      !result ||
      result.isError ||
      result.details?.extensionIntercepted ||
      (event.toolSource && event.toolSource.type !== "local") ||
      shell?.cleanupConfirmed !== true ||
      shell.captureComplete !== true ||
      shell.captureFailed === true ||
      shell.signal != null ||
      typeof code !== "number" ||
      !Number.isInteger(code) ||
      code < 0 ||
      shell.reason !== (code === 0 ? "exited" : "nonzero_exit") ||
      // With &&, a nonzero exit might be cd itself; it proves no test exit.
      (call.wrapped && code !== 0)
    )
      continue;
    exits.push(code);
    if (!current) continue;
    if (revision === 0 && code !== 0) reproduced = true;
    checked = code === 0;
  }
  return { pass: checked && (!reproduce || reproduced), exits };
}
