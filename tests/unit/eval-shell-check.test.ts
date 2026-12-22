import { expect, test } from "bun:test";
import { shellCheck } from "../../evals/graders/shell-check.js";
import { matchShellCommand } from "../../evals/graders/shell-command.js";
import { EvalTaskSchema } from "../../evals/task-schema.js";
import type { RuntimeEvent } from "../../src/runtime/events.js";

const event = { id: "id", sessionId: "session", timestamp: "now" };
function check(
  id: string,
  exitCode: number,
  input: Record<string, unknown> = {},
): RuntimeEvent[] {
  const call = { ...event, invocationId: id, name: "run_shell" };
  return [
    { ...call, type: "tool_queued", input: { command: "bun test", ...input } },
    {
      ...call,
      type: "tool_completed",
      result: {
        output: "exit 0",
        details: {
          shell: {
            reason: exitCode === 0 ? "exited" : "nonzero_exit",
            captureComplete: true,
            cleanupConfirmed: true,
            exitCode,
          },
        },
      },
    },
  ];
}
test("a check needs a matching process outcome after the last observed edit", () => {
  const edit: RuntimeEvent = {
    ...event,
    type: "tool_completed",
    result: {
      output: "updated",
      diffs: [
        { kind: "edit", additions: 1, deletions: 1, path: "a", patch: "diff" },
      ],
    },
  };
  const failed = check("first", 1);
  const passed = check("second", 0);
  const root = process.cwd();
  const grade = (trace: RuntimeEvent[]) =>
    shellCheck(trace, "bun test", true, root);
  expect(
    grade([
      ...check("first", 1, { cwd: root }),
      edit,
      ...check("last", 0, { cwd: "./" }),
    ]).pass,
  ).toBe(true);
  expect(
    grade([...failed, edit, ...check("other", 0, { cwd: "nested" })]).pass,
  ).toBe(false);
  expect(grade([...failed, edit, ...passed])).toEqual({
    pass: true,
    exits: [1, 0],
  });
  expect(grade([...failed, ...passed, edit]).pass).toBe(false);
  expect(grade([edit, ...failed, ...passed]).pass).toBe(false);
  expect(
    grade([...failed, edit, ...check("fake", 0, { background: true })]).pass,
  ).toBe(false);
  expect(
    grade([...failed, edit, ...check("fake", 0, { command: "echo bun test" })])
      .pass,
  ).toBe(false);
  expect(grade([...failed, edit, ...passed.slice(1)]).pass).toBe(false);
  expect(grade([...failed, edit, ...passed, ...check("last", 1)]).pass).toBe(
    false,
  );
});

test("only explicit project-command tasks recognize a redundant, literal root cd", () => {
  const posix = "/tmp/Новый проект";
  const win = "C:\\Temp\\Новый проект";
  const match = (cmd: string, root = posix, kind: "posix" | "cmd" = "posix") =>
    matchShellCommand(cmd, "bun test", root, "project_command", kind);
  expect(match("cd . && bun test")).toBe("root_cd");
  expect(match(`cd '${posix}' && bun   test\t`)).toBe("root_cd");
  expect(match(`cd "${posix}"&&bun test`)).toBe("root_cd");
  expect(match("bun \t test")).toBe("direct");
  expect(match(`CD /D "${win}" && bun test`, win, "cmd")).toBe("root_cd");
  expect(match(`cd '${win}' && bun test`, win, "cmd")).toBeUndefined();
  expect(match(`cd ${posix} && bun test`)).toBeUndefined(); // Unquoted space.
  expect(match(`cd /d "${posix}" && bun test`)).toBeUndefined();
  expect(
    matchShellCommand("cd . && bun test", "bun test", posix, "exact"),
  ).toBeUndefined();
  for (const cmd of [
    "echo bun test",
    "bun test item.test.ts",
    "bun test && echo done",
    "cd .; bun test",
    "cd . || bun test",
    "cd . && bun test | head",
    "cd nested && bun test",
    "cd nested/.. && bun test",
    'cd "$PWD" && bun test',
    "cd . \n&& bun test",
    "bun\ntest",
    "bun\u00a0test",
  ])
    expect(match(cmd), cmd).toBeUndefined();
  expect(
    matchShellCommand(
      "printf 'a  b'",
      "printf 'a b'",
      posix,
      "project_command",
    ),
  ).toBeUndefined();
});

test("invisible shell argument characters are not padding, including in task JSON", () => {
  const task = (command: string) =>
    EvalTaskSchema.parse({
      id: "literal",
      prompt: "Run the command",
      fixture: "basic-app",
      graders: [{ type: "shell_check", command }],
    }).graders[0];
  for (const suffix of ["\u00a0", "\r", "\u2003"]) {
    const cmd = `printf ok${suffix}`;
    expect(task(cmd)).toMatchObject({ command: cmd });
    for (const mode of ["exact", "project_command"] as const) {
      expect(matchShellCommand(cmd, "printf ok", "/tmp", mode)).toBeUndefined();
      expect(matchShellCommand(cmd, cmd, "/tmp", mode)).toBe("direct");
    }
  }
  expect(task("\t bun test \t")).toMatchObject({ command: "bun test" });
  expect(matchShellCommand("  bun test\t", "bun test", "/tmp", "exact")).toBe(
    "direct",
  );
  expect(() => task("\u00a0 ")).toThrow();
});

test("a failing cd chain cannot establish that the check ran; a successful one can", () => {
  const wrap = (id: string, code: number) =>
    check(id, code, { command: "cd . && bun test" });
  const result = (trace: RuntimeEvent[]) =>
    shellCheck(trace, "bun test", true, process.cwd(), "project_command");
  expect(result([...wrap("first", 1), ...check("next", 0)])).toMatchObject({
    pass: false,
    exits: [0],
  });
  expect(result([...check("first", 1), ...wrap("next", 0)])).toMatchObject({
    pass: true,
    exits: [1, 0],
  });
  for (const input of [
    { cwd: "nested" },
    { background: true },
    { targetWorktreeId: "other" },
    { scratch: true },
  ]) {
    expect(
      result([
        ...check("first", 1),
        ...check("next", 0, { command: "cd . && bun test", ...input }),
      ]).pass,
    ).toBe(false);
  }
});

test("the check must cover one revision, even if invocations finish out of order", () => {
  const edit: RuntimeEvent = {
    ...event,
    type: "tool_completed",
    name: "edit_file",
    result: {
      output: "edited",
      fileDiff: {
        kind: "edit",
        path: "a",
        additions: 1,
        deletions: 1,
        patch: "diff",
      },
    },
  };
  const [queue, end] = check("long", 0) as [RuntimeEvent, RuntimeEvent];
  const started: RuntimeEvent = { ...queue, type: "tool_started" };
  const grade = (trace: RuntimeEvent[]) =>
    shellCheck(trace, "bun test", false, process.cwd());
  expect(grade([queue, started, edit, end])).toMatchObject({
    pass: false,
    exits: [0],
  });
  expect(grade([queue, edit, started, end]).pass).toBe(true);
  expect(grade([queue, edit, end]).pass).toBe(false);
  const completed = { ...edit, invocationId: "edit" };
  const changed: RuntimeEvent = { ...completed, type: "workspace_changed" };
  expect(grade([queue, started, changed, end]).pass).toBe(false);
  expect(grade([changed, queue, started, completed, end]).pass).toBe(true);
  const oldFail = check("old", 1) as [RuntimeEvent, RuntimeEvent];
  expect(grade([oldFail[0], edit, ...check("fresh", 0), oldFail[1]]).pass).toBe(
    true,
  );
});

test("a tool error, intercept, incomplete or contradictory outcome never certifies a check", () => {
  const [queued, end] = check("bad", 0) as [RuntimeEvent, RuntimeEvent];
  const result = end.result;
  if (!result?.details?.shell) throw new Error("Missing test fixture outcome");
  const shell = result.details.shell as Record<string, unknown>;
  const grade = (event: RuntimeEvent) =>
    shellCheck([queued, event], "bun test", false, process.cwd());
  for (const patch of [
    { cleanupConfirmed: false },
    { captureComplete: false },
    { captureFailed: true },
    { reason: "timed_out" },
    { reason: "nonzero_exit" },
    { signal: "SIGTERM" },
    { exitCode: null },
    { exitCode: -1 },
    { exitCode: 0.1 },
  ])
    expect(
      grade({
        ...end,
        result: { ...result, details: { shell: { ...shell, ...patch } } },
      }),
    ).toMatchObject({ pass: false, exits: [] });
  expect(grade({ ...end, type: "tool_failed" }).pass).toBe(false);
  expect(grade({ ...end, result: { ...result, isError: true } }).pass).toBe(
    false,
  );
  expect(
    grade({
      ...end,
      result: { ...result, details: { shell, extensionIntercepted: true } },
    }).pass,
  ).toBe(false);
});
