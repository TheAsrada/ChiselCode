import { type SubagentDescriptor, subagentActive } from "./contracts.js";

/** Invocation scope is an opaque persisted turn ID, never a date, label, mode or list offset. */
export function delegationOutcome(
  children: readonly SubagentDescriptor[],
  turnId?: string,
) {
  const turn = children.filter((child) => child.parentTurnId === turnId);
  const blockingIds = turn
    .filter(
      (child) =>
        subagentActive(child.status) ||
        child.persistenceError ||
        child.cleanup.recoveryRequired ||
        child.cleanup.incomplete ||
        !child.cleanup.quiescent ||
        (!child.optional && child.status !== "completed"),
    )
    .map((child) => child.id);
  const history = { completed: 0, active: 0, unsuccessful: 0 };
  for (const child of children) {
    if (subagentActive(child.status)) history.active++;
    else if (child.status === "completed") history.completed++;
    else history.unsuccessful++;
  }
  return {
    turnId: turnId ?? null,
    currentIds: turn.map((child) => child.id),
    blockingIds,
    history,
  };
}
