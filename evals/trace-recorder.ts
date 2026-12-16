import { estimateTokens } from "../src/context/tokenizer.js";
import type { RuntimeEvent } from "../src/runtime/events.js";
import { isAssistantProgress } from "../src/types/domain.js";
import type { TrialReport } from "./trial.js";

/** UI, audit and eval consumers observe the same execution stream. */
export function traceRecorder(report: TrialReport) {
  const metrics = report.metrics;
  return (event: RuntimeEvent) => {
    report.trace.push(event);
    // A timeout can prevent runPrompt from returning a session. Keep observed
    // usage until the authoritative session totals replace these partial sums.
    if (event.usage) {
      metrics.usage_source = "events";
      metrics.input_tokens += event.usage.inputTokens;
      metrics.output_tokens += event.usage.outputTokens;
      metrics.cache_read_tokens += event.usage.cacheReadTokens ?? 0;
      metrics.cache_write_tokens += event.usage.cacheCreationTokens ?? 0;
    }
    if (event.type === "provider_request_started") {
      if (!metrics.provider_request_count)
        metrics.first_estimated_input_tokens = event.estimatedInputTokens;
      metrics.provider_request_count++;
    }
    if (event.type === "provider_response_recovery")
      metrics.response_recoveries++;
    if (event.type === "provider_turn_completed") {
      metrics.turn_count++;
      if (event.message && isAssistantProgress(event.message))
        metrics.commentary_only_responses++;
      metrics.requested_tool_calls +=
        event.message?.content.filter((block) => block.type === "tool_use")
          .length ?? 0;
    }
    if (
      event.type === "provider_turn_completed" ||
      event.type === "provider_failed"
    )
      metrics.provider_latency += event.durationMs ?? 0;
    if (event.type === "context_compaction_completed")
      metrics.compaction_count++;
    if (event.type === "overflow_recovery") metrics.overflow_recovery_count++;
    if (event.type === "tool_queued") {
      metrics.tool_call_count++;
      if (event.name === "ask_user") metrics.clarification_count++;
      if (event.name === "read_file")
        metrics.files_read.push(String(event.input?.path));
      if (event.name === "apply_patch") metrics.patch_attempts++;
    }
    if (event.type === "tool_completed" || event.type === "tool_failed") {
      const exit = event.result?.details?.exitCode;
      if (event.name === "run_shell" && typeof exit === "number" && exit !== 0)
        metrics.nonzero_shell_exits++;
      metrics.tool_time += event.durationMs ?? 0;
      metrics.tool_output_tokens += estimateTokens(event.result?.output ?? "");
      metrics.tool_output_offloaded_tokens +=
        event.result?.artifact?.tokens ?? 0;
      if (event.result?.isError) metrics.tool_error_count++;
      if (event.result?.isError && event.name === "apply_patch")
        metrics.patch_failures++;
      if (event.result?.errorCode === "STALE_FILE_REVISION")
        metrics.stale_revision_failures++;
      if (event.result?.errorCode === "REPEATED_CALL_DETECTED")
        metrics.repeated_tool_calls++;
    }
  };
}
