import type { ToolInvocationRecord } from "../tools/invocation.js";

// Repeated data and nonzero exits can both be successful tool invocations.
// Keep evidence local to one turn. Never interpolate output into instructions.
export function createToolFeedback() {
  let last:
    | { fingerprint: string; value: string | number; count: number }
    | undefined;
  return (record: ToolInvocationRecord | undefined): string => {
    const result = record?.originalResult ?? record?.result;
    let value: string | number | undefined;
    if (
      record?.toolSource?.type === "local" &&
      record.state === "succeeded" &&
      result &&
      !result.isError &&
      !result.details?.extensionIntercepted
    ) {
      if (
        !result.artifact &&
        ["read_file", "list_dir", "glob", "grep"].includes(record.name)
      )
        value = result.output;
      if (
        record.name === "run_shell" &&
        !record.input.background &&
        typeof result.details?.exitCode === "number" &&
        result.details.exitCode !== 0
      )
        value = result.details.exitCode;
    }
    if (!record || value === undefined) {
      last = undefined;
      return "";
    }
    const { fingerprint } = record;
    const count =
      last?.fingerprint === fingerprint && last.value === value
        ? last.count + 1
        : 1;
    last = { fingerprint, value, count };
    if (typeof value === "number" && count === 2)
      return "The same foreground command returned the same nonzero exit twice. Check whether this was expected. Otherwise inspect the diagnostic and change something relevant before retrying. Do not weaken the check.";
    if (typeof value === "string" && count === 3)
      return "The same local read returned identical data three times. Use the evidence you have. If something is still missing, try a different source or action. Repeat only if you expect a change.";
    return "";
  };
}
