import { observedContextSnapshot } from "../core/context-usage.js";
import {
  addTokenUsage,
  ensureMainSpend,
  recomputeSessionSpend,
} from "../models/accounting.js";
import type { RuntimeEventBus } from "../runtime/events.js";
import type { Session, TokenUsage } from "../types/domain.js";
import { estimateCost } from "./store.js";
export function attachSessionRecorder(
  session: Session,
  events: RuntimeEventBus,
  onUsage?: (session: Session) => void,
  options: { recordTurnState?: boolean } = {},
): () => void {
  return events.subscribe((event) => {
    if (
      (event.type === "context_summary_usage" ||
        event.type === "provider_failed" ||
        event.type === "provider_request_retrying" ||
        event.type === "extension_notice") &&
      event.usage
    ) {
      addUsage(session, event.usage, event.model);
      onUsage?.(session);
    }
    if (event.type === "context_updated" && event.contextSnapshot)
      session.contextSnapshot = event.contextSnapshot;
    if (
      event.type === "turn_state" &&
      session.runtime &&
      options.recordTurnState !== false
    )
      session.runtime.state =
        event.state as import("../runtime/turn-state.js").TurnState;
    if (
      event.type === "provider_turn_completed" &&
      event.message &&
      event.usage
    ) {
      // Bill even an empty completion, but do not send an invalid empty
      // assistant message to the next provider or persist it on resume.
      if (
        event.message.content.some(
          (block) => block.type !== "text" || block.text.trim(),
        )
      )
        session.messages.push(event.message);
      addUsage(session, event.usage, event.model);
      if (!event.model || event.model === session.model) {
        const prior = session.contextSnapshot;
        const observed = observedContextSnapshot(
          session.providerId,
          session.model,
          event.usage,
          {
            id: session.model,
            contextWindow: prior?.contextWindow,
            limitsSource: prior?.windowSource,
          },
        );
        if (observed.observedInputTokens > 0)
          session.contextSnapshot = {
            ...observed,
            localTokens: prior?.localTokens,
            connectionId: prior?.connectionId,
          };
      }
      onUsage?.(session);
    }
    if (
      (event.type === "tool_completed" || event.type === "tool_failed") &&
      event.result &&
      event.invocationId
    ) {
      if (event.result.diffs?.length || event.result.fileDiff) {
        session.fileDiffs ??= {};
        for (const [index, diff] of (
          event.result.diffs ?? [event.result.fileDiff]
        ).entries())
          if (diff)
            session.fileDiffs[
              index === 0
                ? event.invocationId
                : `${event.invocationId}:${index}`
            ] = diff;
      }
    }
  });
}
function addUsage(session: Session, usage: TokenUsage, model = session.model) {
  const main = ensureMainSpend(session);
  addTokenUsage(main.usage, usage);
  const estimate = estimateCost(
    session.providerId,
    model,
    usage.inputTokens,
    usage.outputTokens,
  );
  if (estimate.usd !== undefined) main.knownCost += estimate.usd;
  main.unknownCost ||= estimate.source === "unknown";
  recomputeSessionSpend(session);
}
