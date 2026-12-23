import { expect, test } from "bun:test";
import { shellDenied } from "../../src/security/shell-deny.js";

const rules = ["rm -rf", "git push --force"];

test("checks literal POSIX commands in every segment, not data, operators in quotes or a redirection target", () => {
  for (const command of [
    "git --no-pager -C . -C subdir push origin --force",
    'git -C "$PWD" push --force',
    "/usr/bin/git -c color.ui=no push --force",
    "echo ok; A=1 command git -C . push -f",
    "(git status; rm -fr build)",
    "2>/dev/null rm --force -R build",
    "rm --recurs --forc build",
    "rm -f --r build",
    "rm --f -R build",
    'sh -c "git -C . push --force"',
    "echo ok && r'm' -rf build",
    "echo ok & rm -rf build",
    "git push -o data --force",
    "git push -ohello --force",
  ])
    expect([command, shellDenied(command, rules, "posix")]).toEqual([
      command,
      true,
    ]);
  for (const command of [
    "git log --format=%s",
    "git --no-pager status",
    'git -C "$PWD" status',
    "git --help push",
    "git -v",
    "command -v rm",
    `printf "%s" "\${HOME}"`,
    "git -C push status --force",
    "git push --force-with-lease",
    "git push -o --force",
    "git push -- --force",
    "git log -- 'x && rm -rf'",
    "echo 'rm -rf'",
    "echo foo\\;rm",
    "echo ok > 'rm -rf'",
    "git status # rm -rf build",
    "rm -- -rf",
    "rm -- --rec --for",
    "rm ./--for --rec",
    "rm --recurs data",
    "rm --forc data",
    "rm -f build",
    "rm -r build",
    'git diff "$file"',
  ])
    expect([command, shellDenied(command, rules, "posix")]).toEqual([
      command,
      false,
    ]);
  expect(shellDenied("sample '42'>out", ["sample 42"], "posix")).toBe(true);
  expect(shellDenied("sample 42>out", ["sample 42"], "posix")).toBe(false);
  expect(
    shellDenied(
      "printf %s 'two words and more'",
      ["printf %s 'two words'"],
      "posix",
    ),
  ).toBe(false);
});

test("undetermined command-bearing syntax cannot override a configured denial", () => {
  for (const command of [
    '"$program" status',
    "git $operation --force",
    "git status $(printf nested)",
    'git "unterminated',
  ])
    expect(shellDenied(command, rules, "posix")).toBe(true);
  expect(shellDenied("echo $value", rules, "posix")).toBe(false);
  expect(shellDenied("echo $(printf opaque)", [], "posix")).toBe(false);
  expect(shellDenied("anything", ["unterminated '"], "posix")).toBe(true);
});

test("CMD uses its own separators, executable identity and quotes", () => {
  for (const command of [
    'echo ok & "C:\\bin\\Git.exe" -C . push --force',
    "echo 'note & git push --force & end'",
    "echo ok && @RM.exe -rf build",
    "%TOOL% -rf build",
    "fixture! value",
    "@ RM.cmd -rf build",
  ])
    expect([command, shellDenied(command, rules, "cmd")]).toEqual([
      command,
      true,
    ]);
  for (const command of [
    'echo "a & rm -rf build"',
    "echo text;rm -rf",
    'GIT.EXE -C . status -- "rm -rf"',
  ])
    expect([command, shellDenied(command, rules, "cmd")]).toEqual([
      command,
      false,
    ]);
});

test("inline source for an unsupported shell never receives a negative deny match", () => {
  for (const kind of ["cmd", "posix"] as const) {
    for (const input of [
      'pwsh -Command "fixture-action value"',
      'powershell.exe -NoProfile -Command "fixture-action value"',
      'cmd /d /c "fixture-action value"',
      'powershell.exe -Version 5.1 -Command "fixture-action"',
      "pwsh",
    ])
      expect(shellDenied(input, ["fixture-action"], kind)).toBe(true);
    expect(shellDenied("pwsh --version", ["fixture-action"], kind)).toBe(false);
  }
  expect(
    shellDenied('sh -c "fixture-action value"', ["fixture-action"], "cmd"),
  ).toBe(true);
});
