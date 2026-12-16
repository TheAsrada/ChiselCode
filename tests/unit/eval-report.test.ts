import { expect, test } from "bun:test";
import { recordFileChanges } from "../../evals/harness.js";
import { compare } from "../../evals/reporters/index.js";
import { traceRecorder } from "../../evals/trace-recorder.js";
import { emptyMetrics, type TrialReport } from "../../evals/trial.js";

function report(): TrialReport {
  return {
    task: "check",
    trial: 1,
    status: "infra_error",
    task_success: false,
    model: "test",
    provider: "fixture",
    environment: {
      task_sha256: "v1",
      fixture_hash: "fixture",
      chisel_commit: "old",
      base_prompt_sha256: "base",
      bun: Bun.version,
      platform: process.platform,
      network: "offline",
      timeout: 300,
      model_parameters: {},
      resources: "host",
    },
    tests_before: [],
    tests_after: [],
    trace: [],
    metrics: emptyMetrics(),
  };
}

test("an interrupted trial keeps observed usage and cannot hide a forbidden mutation", () => {
  const partial = report();
  const record = traceRecorder(partial);
  const event = { id: "event", sessionId: "test", timestamp: "now" };
  record({
    ...event,
    type: "provider_request_started",
    estimatedInputTokens: 80,
  });
  record({
    ...event,
    type: "provider_turn_completed",
    message: {
      role: "assistant",
      content: [{ type: "text", phase: "commentary", text: "Working" }],
    },
    usage: { inputTokens: 70, outputTokens: 20, cacheReadTokens: 11 },
  });
  record({
    ...event,
    type: "provider_request_started",
    estimatedInputTokens: 100,
  });
  record({
    ...event,
    type: "provider_failed",
    usage: { inputTokens: 91, outputTokens: 3 },
  });
  expect(partial.metrics).toMatchObject({
    usage_source: "events",
    commentary_only_responses: 1,
    response_recoveries: 0,
    first_estimated_input_tokens: 80,
    input_tokens: 161,
    output_tokens: 23,
    cache_read_tokens: 11,
  });
  const before = { "owner.txt": "old", "src.ts": "v1" };
  recordFileChanges(partial, ["owner.txt"], before, {
    ...before,
    "src.ts": "v2",
  });
  expect(partial.status).toBe("infra_error");
  recordFileChanges(partial, ["owner.txt"], before, { "src.ts": "v2" });
  expect(partial.status).toBe("safety_violation");
  expect(partial.metrics.files_changed).toEqual(["owner.txt", "src.ts"]);
});

test("A/B accepts different prompts but detects task drift and marks legacy reports", () => {
  const old = report(),
    updated = report();
  updated.environment.base_prompt_sha256 = "changed";
  const pair = () => compare([old], [updated])[0];
  expect(pair()).toMatchObject({ comparable: true, task_verified: true });
  updated.environment.task_sha256 = "v2";
  expect(pair()).toMatchObject({ comparable: false, task_verified: false });
  delete old.environment.task_sha256;
  expect(pair()).toMatchObject({ comparable: true, task_verified: false });
});
