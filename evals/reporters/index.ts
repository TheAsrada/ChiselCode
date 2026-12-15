import type { TrialReport } from "../trial.js";
export function markdown(reports: TrialReport[]): string {
  return [
    "# ChiselCode evaluation",
    "",
    "| Task | Trial | Outcome | Turns | Tools | Tokens in/out | Time ms |",
    "|---|---:|---|---:|---:|---|---:|",
    ...reports.map(
      (r) =>
        `| ${r.task} | ${r.trial} | ${r.status} | ${r.metrics.turn_count} | ${r.metrics.tool_call_count} | ${r.metrics.input_tokens}/${r.metrics.output_tokens} | ${Math.round(r.metrics.wall_time)} |`,
    ),
  ].join("\n");
}
export function compare(baseline: TrialReport[], candidate: TrialReport[]) {
  return candidate.map((trial) => {
    const old = baseline.find(
      (item) => item.task === trial.task && item.trial === trial.trial,
    );
    const taskVerified =
      !!old?.environment.task_sha256 &&
      old.environment.task_sha256 === trial.environment.task_sha256;
    const comparable =
      old?.model === trial.model &&
      old.provider === trial.provider &&
      (!old.environment.task_sha256 || taskVerified) &&
      old.environment.fixture_hash === trial.environment.fixture_hash &&
      JSON.stringify(old.environment.model_parameters) ===
        JSON.stringify(trial.environment.model_parameters) &&
      old.environment.timeout === trial.environment.timeout &&
      (old.environment.agent_mode ?? "build") ===
        (trial.environment.agent_mode ?? "build") &&
      old.environment.platform === trial.environment.platform &&
      old.environment.network === trial.environment.network &&
      old.environment.bun === trial.environment.bun;
    return {
      task: trial.task,
      trial: trial.trial,
      comparable,
      task_verified: taskVerified,
      baseline: old?.status,
      candidate: trial.status,
      baseline_base_prompt_sha256: old?.environment.base_prompt_sha256,
      candidate_base_prompt_sha256: trial.environment.base_prompt_sha256,
      regression: comparable && old?.task_success && !trial.task_success,
      token_delta: comparable
        ? trial.metrics.input_tokens - old.metrics.input_tokens
        : undefined,
    };
  });
}
