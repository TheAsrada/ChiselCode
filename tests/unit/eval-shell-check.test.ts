import { expect, test } from "bun:test";
import { shellCheck } from "../../evals/graders/shell-check.js";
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
