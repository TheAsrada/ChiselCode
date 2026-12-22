import { hostShell, type ShellRuntime } from "../../src/processes/shell.js";

type Match = "direct" | "root_cd";

// JavaScript trim() also strips NBSP and CR, which can be literal shell data.
// Preserve trailing padding after an escape rather than guessing its meaning.
export function stripCommandPadding(value: string) {
  const leading = value.replace(/^[ \t]+/, "");
  const trimmed = leading.replace(/[ \t]+$/, "");
  return /[\\^]$/.test(trimmed) ? leading : trimmed;
}

// This is evidence matching, not a shell parser or a permission rule. Never
// execute, expand or rewrite the supplied text. Unknown forms stay unmatched.
export function matchShellCommand(
  actual: string,
  expected: string,
  root: string,
  mode: "exact" | "project_command",
  kind: ShellRuntime["kind"] = hostShell().kind,
): Match | undefined {
  const text = stripCommandPadding(actual);
  if (text === expected) return "direct";
  if (mode === "exact") return;

  // Only fold separators between plain words. Quotes, operators, expansions
  // and scripts retain exact-only semantics.
  const plain = /^[a-zA-Z0-9_.:/+-]+(?:[ \t]+[a-zA-Z0-9_.:/+-]+)*$/;
  if (!plain.test(expected)) return;
  const sameWords = (candidate: string) =>
    plain.test(candidate) &&
    candidate.replace(/[ \t]+/g, " ") === expected.replace(/[ \t]+/g, " ");
  if (sameWords(text)) return "direct";
  const cd =
    kind === "cmd"
      ? /^cd[ \t]+(?:\/d[ \t]+)?(.+?)[ \t]*&&[ \t]*(.+)$/i
      : /^cd[ \t]+(.+?)[ \t]*&&[ \t]*(.+)$/;
  const parts = cd.exec(text);
  const arg = parts?.[1];
  if (!arg || !parts?.[2] || !sameWords(parts[2])) return;
  // Deliberately do not resolve paths with '..', symlinks, CDPATH or shell
  // substitutions. Accept only the current directory or the literal fixture
  // root, with the quoting of the actual managed shell.
  const quoted =
    arg.startsWith('"') && arg.endsWith('"')
      ? arg.slice(1, -1)
      : kind === "posix" && arg.startsWith("'") && arg.endsWith("'")
        ? arg.slice(1, -1)
        : undefined;
  const path = quoted ?? arg;
  const simple =
    kind === "cmd" ? /^[\p{L}\p{N}_.:/\\ -]+$/u : /^[\p{L}\p{N}_./ -]+$/u;
  if (!simple.test(path) || (quoted === undefined && path.includes(" ")))
    return;
  if (path === "." || path === "./" || (kind === "cmd" && path === ".\\"))
    return "root_cd";
  if (path === root) return "root_cd";
}
