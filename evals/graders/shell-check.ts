import { resolve } from "node:path";
import type { RuntimeEvent } from "../../src/runtime/events.js";

// The evaluator's own command and the agent's foreground check are separate
// evidence. Correlate by invocation, never by log text or the tool's isError alone.
export function shellCheck(
  trace: RuntimeEvent[],
  command: string,
  reproduce: boolean,
  root: string,
) {
  const calls = new Set<string>();
  const exits: number[] = [];
  let checked = false;
  let edited = false;
  let reproduced = false;
  for (const event of trace) {
    const { invocationId, result, input } = event;
    if (
      event.type === "tool_completed" &&
      (result?.diffs?.length || result?.fileDiff)
    ) {
      edited = true;
      checked = false;
    }
    if (!invocationId || event.name !== "run_shell") continue;
    if (
      event.type === "tool_queued" &&
      typeof input?.command === "string" &&
      input.command.trim() === command &&
      (input.cwd === undefined ||
        (typeof input.cwd === "string" &&
          resolve(root, input.cwd) === resolve(root))) &&
      !input.background &&
      !input.scratch &&
      !input.targetWorktreeId
    )
      calls.add(invocationId);
    if (
      (event.type !== "tool_completed" && event.type !== "tool_failed") ||
      !calls.delete(invocationId)
    )
      continue;
    checked = false;
    const shell = result?.details?.shell as Record<string, unknown> | undefined;
    if (
      event.type !== "tool_completed" ||
      !result ||
      result.isError ||
      result.details?.extensionIntercepted ||
      !shell?.cleanupConfirmed ||
      !shell.captureComplete ||
      typeof shell.exitCode !== "number" ||
      !["exited", "nonzero_exit"].includes(String(shell.reason))
    )
      continue;
    if (!edited && shell.exitCode !== 0) reproduced = true;
    exits.push(shell.exitCode);
    checked = shell.exitCode === 0;
  }
  return { pass: checked && (!reproduce || reproduced), exits };
}
