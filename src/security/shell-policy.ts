import { hostShell } from "../processes/shell.js";
import { shellArguments } from "./shell-arguments.js";

/** Only a single literal argv command can match an allow rule. The raw
 * metacharacter restriction is intentionally stricter than for denials. */
function simpleArgv(line: string): string[] | undefined {
  if (/[;&|()<>\r\n$`%!\\]/.test(line)) return;
  const parsed = shellArguments(line, hostShell().kind);
  const argv = parsed?.parts[0];
  return parsed?.plain &&
    parsed.parts.length === 1 &&
    argv?.every((word): word is string => typeof word === "string")
    ? argv
    : undefined;
}

export function commandMatches(command: string, rule: string): boolean {
  const expected = simpleArgv(rule),
    actual = simpleArgv(command);
  return (
    !!actual &&
    !!expected &&
    expected.every((arg, index) => actual[index] === arg)
  );
}
