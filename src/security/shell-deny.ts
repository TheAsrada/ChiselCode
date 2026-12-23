import { hostShell } from "../processes/shell.js";
import {
  type ShellKind,
  shellArguments,
  type Word,
} from "./shell-arguments.js";

const nameOf = (word: string, kind: ShellKind) =>
  kind === "cmd"
    ? word.toLowerCase().replace(/\.(?:exe|cmd|bat|com)$/, "")
    : word;
const basename = (word: string, kind: ShellKind) =>
  nameOf(word.split(kind === "cmd" ? /[\\/]/ : "/").pop() ?? "", kind);

function prefix(actual: Word[], expected: string[]): boolean {
  for (let i = 0; i < expected.length; i++) {
    if (actual[i] !== undefined && typeof actual[i] !== "string") return true;
    if (actual[i] !== expected[i]) return false;
  }
  return true;
}

// Look past Git's own options, *including their operands*. Never mistake
// directory/config values for a subcommand. Unknown option arity is ambiguous.
function gitCommand(args: Word[]): Word[] | null {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (typeof arg !== "string") return null;
    if (!arg.startsWith("-")) return args.slice(i);
    // These are commands in their own right; a following word is not a
    // subcommand to execute (e.g. git --help push).
    if (arg === "--version" || arg === "-v")
      return ["version", ...args.slice(i + 1)];
    if (arg === "--help" || arg === "-h") return ["help", ...args.slice(i + 1)];
    if (
      [
        "-C",
        "-c",
        "--git-dir",
        "--work-tree",
        "--namespace",
        "--super-prefix",
        "--config-env",
      ].includes(arg)
    ) {
      if (++i >= args.length || args[i] === null) return null;
    } else if (
      !/^-[Cc].+/.test(arg) &&
      !/^--(?:git-dir|work-tree|namespace|super-prefix|config-env|exec-path)=/.test(
        arg,
      ) &&
      !/^(?:-[pP]|--(?:paginate|no-pager|bare|no-replace-objects|no-optional-locks|no-lazy-fetch|no-advice|literal-pathspecs|glob-pathspecs|noglob-pathspecs|icase-pathspecs))$/.test(
        arg,
      )
    )
      return null;
  }
  return [];
}

// GNU rm accepts unique abbreviations for these two long options. Match
// only the complete token (not a filename, shared letters or text after --).
function rmLongOption(arg: string, full: "--recursive" | "--force"): boolean {
  return arg.startsWith("--") && arg.length > 2 && full.startsWith(arg);
}

function recursiveForce(args: Word[]): boolean {
  let recursive = false;
  let force = false;
  for (const arg of args) {
    if (arg === "--") break;
    if (typeof arg !== "string") return true;
    if (rmLongOption(arg, "--recursive")) recursive = true;
    if (rmLongOption(arg, "--force")) force = true;
    if (/^-[^-]/.test(arg)) {
      recursive ||= /[rR]/.test(arg);
      force ||= arg.includes("f");
    }
  }
  return recursive && force;
}

function forcePush(args: Word[]): boolean {
  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--") break;
    if (typeof arg !== "string") return true;
    if (arg === "--force") return true;
    if (
      arg === "--repo" ||
      arg === "--receive-pack" ||
      arg === "--exec" ||
      arg === "--push-option"
    ) {
      if (args[++i] === null) return true;
    } else if (/^-[^-]/.test(arg)) {
      // -o takes a value, including the rest of the same short-option word.
      for (let j = 1; j < arg.length; j++) {
        const option = arg.charAt(j);
        if (option === "f") return true;
        if (option === "o") {
          if (j === arg.length - 1 && args[++i] === null) return true;
          break;
        }
      }
    }
  }
  return false;
}

function matches(actual: Word[], rule: string[], kind: ShellKind): boolean {
  const head = actual[0];
  if (typeof head !== "string") return true;
  const program = basename(head, kind);
  const target = rule[0] ?? "";
  const qualified = (kind === "cmd" ? /[/\\]/ : /[/]/).test(target);
  if ((qualified ? nameOf(head, kind) : program) !== nameOf(target, kind))
    return false;
  let args = actual.slice(1);
  const required = rule.slice(1);
  if (!required.length) return true;
  if (program === "git" && !required[0]?.startsWith("-")) {
    const subcommand = gitCommand(args);
    if (!subcommand) return true;
    args = subcommand;
    if (
      required.length === 2 &&
      required[0] === "push" &&
      ["--force", "-f"].includes(required[1] ?? "")
    ) {
      return args[0] === "push" && forcePush(args);
    }
  }
  if (
    program === "rm" &&
    recursiveForce(required) &&
    required.every(
      (flag) =>
        /^-[frR]+$/.test(flag) ||
        rmLongOption(flag, "--recursive") ||
        rmLongOption(flag, "--force"),
    )
  ) {
    return recursiveForce(args);
  }
  return prefix(args, required);
}

const assignment = /^[a-zA-Z_][a-zA-Z0-9_]*=/;
const opaquePosix = new Set([
  "case",
  "for",
  "select",
  "function",
  "eval",
  ".",
  "source",
  "trap",
]);
const opaqueCmd = new Set(["if", "for", "call"]);
const shellNames = new Set(["sh", "bash", "dash", "ash", "ksh", "zsh"]);

function deniedPart(
  part: Word[],
  rules: string[][],
  kind: ShellKind,
  depth: number,
): boolean {
  if (depth > 12) return true;
  let first = 0;
  if (kind === "posix") {
    while (
      typeof part[first] === "string" &&
      assignment.test(part[first] as string)
    )
      first++;
  }
  if (kind === "cmd") {
    while (
      typeof part[first] === "string" &&
      /^@+$/.test(part[first] as string)
    )
      first++;
  }
  const argv = part.slice(first);
  if (!argv.length) return false;
  if (typeof argv[0] !== "string") return true;
  if (kind === "cmd") argv[0] = argv[0].replace(/^@+/, "");
  if (rules.some((rule) => matches(argv, rule, kind))) return true;
  const head = basename(argv[0], kind);
  // Inline code for a different interpreter cannot be parsed as the host
  // language. A version enquiry does not execute a command string.
  const interpreter = head.replace(/\.exe$/i, "").toLowerCase();
  if (["powershell", "pwsh", "cmd"].includes(interpreter)) {
    return !(
      argv.length === 2 &&
      ["--version", "-version", "-v", "/?"].includes(
        String(argv[1]).toLowerCase(),
      )
    );
  }
  if (kind === "cmd") return opaqueCmd.has(head) || shellNames.has(interpreter);
  if (opaquePosix.has(head)) return true;
  if (head === "command" && (argv[1] === "-v" || argv[1] === "-V"))
    return false;
  if (
    [
      "!",
      "{",
      "if",
      "elif",
      "then",
      "else",
      "while",
      "until",
      "do",
      "exec",
      "command",
      "env",
      "time",
      "sudo",
    ].includes(head)
  ) {
    const tail = argv.slice(1);
    // Only unwrap switches with unambiguous arity; do not guess an executable.
    while (tail[0] === "--") tail.shift();
    if (typeof tail[0] === "string" && tail[0].startsWith("-")) return true;
    return deniedPart(tail, rules, kind, depth + 1);
  }
  if (shellNames.has(head)) {
    // Check an explicit literal command string as shell source, not as argv.
    const options = argv[1];
    if (head === "sh" && options === "-c" && typeof argv[2] === "string") {
      return deniedText(argv[2], rules, kind, depth + 1);
    }
    if (typeof options !== "string" || options.startsWith("-")) return true;
  }
  return false;
}

function deniedText(
  input: string,
  rules: string[][],
  kind: ShellKind,
  depth: number,
): boolean {
  const parsed = shellArguments(input, kind);
  return (
    !parsed || parsed.parts.some((part) => deniedPart(part, rules, kind, depth))
  );
}

/** Explicit denials take precedence over a trusted tool or approval mode. */
export function shellDenied(
  input: string,
  denied: string[],
  kind: ShellKind = hostShell().kind,
): boolean {
  if (!denied.length) return false;
  const rules: string[][] = [];
  for (const rule of denied) {
    const parsed = shellArguments(rule, kind);
    const argv = parsed?.parts[0];
    if (
      !parsed?.plain ||
      parsed.parts.length !== 1 ||
      !argv?.length ||
      !argv.every((word): word is string => typeof word === "string")
    )
      return true;
    rules.push(argv);
  }
  return deniedText(input, rules, kind, 0);
}
