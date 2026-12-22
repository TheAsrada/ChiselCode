import { expect, test } from "bun:test";
import { delegationOutcome } from "../../src/subagents/outcome.js";
import { subagentOutput } from "../../src/subagents/output.js";
import { childFixture } from "../helpers/subagent.js";

test("wait/status model responses keep result references and usage without duplicating the task or attempt ledger", () => {
  const child = childFixture();
  child.task = "Original user task ".repeat(300);
  child.text = "Long result ".repeat(5000);
  child.artifact = { uri: "artifact://sha256/full-result", tokens: 25000 };
  child.spend.usage = { inputTokens: 270000, outputTokens: 5000 };
  child.attempts = Array.from({ length: 24 }, (_, index) => ({
    id: String(index),
    purpose: "generation",
    completed: true,
    usageSource: "observed",
  }));
  for (const action of ["wait", "status"]) {
    const output = subagentOutput(action, action === "wait" ? [child] : child);
    const parsed = JSON.parse(output);
    const value = Array.isArray(parsed) ? parsed[0] : parsed;
    expect(output.length).toBeLessThan(3500);
    expect(value).not.toHaveProperty("task");
    expect(value).not.toHaveProperty("attempts");
    expect(value).not.toHaveProperty("context");
    expect(value.textTruncated).toBe(true);
    expect(value.artifact).toEqual(child.artifact);
    expect(value.spend.usage).toEqual(child.spend.usage);
    expect(value.resultAction).toBe("ext:builtin.subagents:result");
  }
});

test("only terminal, durably and safely stopped optional work can be nonblocking", () => {
  const prior = { ...childFixture(), status: "interrupted" as const };
  const failed = {
    ...childFixture(),
    status: "failed" as const,
    cleanup: { quiescent: true },
  };
  const sameTurn = {
    ...failed,
    parentTurnId: failed.parentTurnId,
    optional: true,
  };
  for (const [changes, blocks] of [
    [{}, false],
    [{ optional: false }, true],
    [{ status: "timed_out" }, false],
    [{ status: "queued" }, true],
    [{ status: "awaiting_approval" }, true],
    [{ cleanup: { quiescent: false } }, true],
    [{ cleanup: { quiescent: true, recoveryRequired: true } }, true],
    [{ persistenceError: "Не удалось сохранить" }, true],
  ] as const) {
    const child = { ...sameTurn, ...changes };
    const outcome = delegationOutcome([prior, child], failed.parentTurnId);
    expect(outcome.currentIds).toEqual([child.id]);
    expect(outcome.blockingIds).toEqual(blocks ? [child.id] : []);
  }
  expect(
    delegationOutcome([prior, failed], failed.parentTurnId).blockingIds,
  ).toEqual([failed.id]);
  expect(delegationOutcome([prior, failed]).currentIds).toEqual([]);
});
