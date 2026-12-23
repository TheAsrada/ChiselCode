import type { ShellRuntime } from "../processes/shell.js";

export type ShellKind = ShellRuntime["kind"];
// A quoted variable still occupies exactly one argument, unlike an unquoted
// expansion (null), which can disappear or split into several arguments.
export const unknownScalar = Symbol("unknown scalar");
export type Word = string | null | typeof unknownScalar;
export interface Commands {
  parts: Word[][];
  plain: boolean;
}

/** Read argv, never execute or expand shell text. Unknown command-bearing
 * syntax has no safe negative result for a deny rule. For ordinary variables
 * and globs it suffices to mark their argv position as unknown. */
export function shellArguments(
  input: string,
  kind: ShellKind,
): Commands | null {
  const posix = kind === "posix";
  const parts: Word[][] = [];
  const bracedVariable = /[a-zA-Z_][a-zA-Z0-9_]*\}/y;
  let argv: Word[] = [];
  let word = "";
  let started = false;
  let literalFd = true;
  let unknown: false | null | typeof unknownScalar = false;
  const expansion = (scalar: boolean) => {
    if (unknown !== null) unknown = scalar ? unknownScalar : null;
  };
  let quote = "";
  let target = false;
  let plain = true;
  const finishWord = () => {
    if (!started) return;
    if (target) target = false;
    else argv.push(unknown === false ? word : unknown);
    started = false;
    unknown = false;
    literalFd = true;
    word = "";
  };
  const finishPart = () => {
    finishWord();
    if (argv.length) parts.push(argv);
    argv = [];
  };

  for (let i = 0; i < input.length; i++) {
    const ch = input.charAt(i);
    const next = input.charAt(i + 1);
    if (ch === "\0") return null;
    if (posix && ch === "\\" && quote !== "'") {
      if (!next) return null;
      if (!quote || '$`"\\\n'.includes(next)) {
        i++;
        if (next !== "\n") {
          literalFd = false;
          word += next;
          started = true;
        }
        continue;
      }
    }
    if (!posix && ch === "^" && !quote) {
      // CMD can reparse escapes around pipes and nested invocations.
      return null;
    }
    if (!posix && ch === '"' && input[i - 1] === "\\") return null;
    if (ch === '"' || (posix && ch === "'")) {
      if (!quote || quote === ch) {
        quote = quote ? "" : ch;
        literalFd = false;
        started = true;
        continue;
      }
    }
    if (posix && quote !== "'") {
      if (ch === "$" && next === "{") {
        bracedVariable.lastIndex = i + 2;
        if (!bracedVariable.test(input)) return null;
        i = bracedVariable.lastIndex - 1;
        expansion(quote === '"');
        started = true;
        continue;
      }
      if (ch === "`" || (ch === "$" && ["(", "'", '"'].includes(next))) {
        return null;
      }
      if (ch === "$" && next && /[A-Za-z0-9_@*#?$!-]/.test(next))
        expansion(quote === '"' && next !== "@");
      if (!quote && ("*?[".includes(ch) || (ch === "~" && !started)))
        expansion(false);
    }
    // Percent expansion in CMD occurs before metacharacter parsing; the
    // replacement can introduce a new command, not just a single argument.
    if (
      !posix &&
      (ch === "!" || (ch === "%" && input.indexOf("%", i + 1) !== -1))
    )
      return null;
    if (!quote) {
      if (posix && !started && ch === "#") {
        plain = false;
        while (i + 1 < input.length && input.charAt(i + 1) !== "\n") i++;
        continue;
      }
      if ("<>".includes(ch)) {
        if (next === "(" || (ch === "<" && next === "<")) return null;
        if (target && !started) return null;
        // An unquoted decimal immediately before the operator is an fd.
        if (started && literalFd && /^\d+$/.test(word) && unknown === false) {
          started = false;
          word = "";
        } else finishWord();
        if (next === ">" || next === "&" || next === "|") i++;
        target = true;
        plain = false;
        continue;
      }
      if ("&|()\r\n".includes(ch) || (posix && ch === ";")) {
        finishPart();
        if (target) return null;
        plain = false;
        continue;
      }
      if (ch === " " || ch === "\t") {
        finishWord();
        continue;
      }
    }
    word += ch;
    started = true;
  }
  if (quote) return null;
  finishPart();
  return target ? null : { parts, plain };
}
