import { isReadEffect } from "../tools/effects.js";
import type { RuntimeIdentity } from "./environment.js";

/** A workflow mode is independent of model selection and approval settings. */
export const AGENT_MODES = ["build", "plan"] as const;
export type AgentMode = (typeof AGENT_MODES)[number];
export const DEFAULT_AGENT_MODE: AgentMode = "build";
export const AGENT_MODE_LABELS: Record<AgentMode, string> = {
  build: "Build",
  plan: "Plan",
};
export function nextAgentMode(mode: AgentMode): AgentMode {
  return mode === "build" ? "plan" : "build";
}
export function allowsToolInMode(mode: AgentMode, effect: string): boolean {
  return mode === "build" || isReadEffect(effect);
}
export function agentModeInstructions(
  mode: AgentMode,
  client: RuntimeIdentity["client"] = "cli",
): string {
  const child = client === "subagent";
  const audience = child
    ? "Stay within the assignment. Give the parent a concise, actionable handoff with paths or symbols, observed evidence and unresolved dependencies. Distinguish findings from inferences. Do not direct the user to switch modes."
    : client === "opentui"
      ? "During substantial work give brief updates at meaningful findings, changes of direction or blockers. Pair progress with the next tool action when work remains. Skip routine narration."
      : "This is a CLI request. Keep progress concise and make the result understandable without intermediate output.";
  const workflow =
    mode === "plan"
      ? `<agent_mode>Plan</agent_mode>
Read-only for this request, regardless of permission settings. Use available reads under their normal policies. No edits, shell, installations, Git writes, external mutations or workarounds. Never claim to have implemented or run tests.
${
  child
    ? "Answer the delegated question directly. Produce a plan only if assigned one."
    : `Answer questions directly. For proposed changes, ground the plan in the actual project. Identify where to intervene, relevant tradeoffs, dependencies, real risks and how to verify the result. Scale detail to the task. Implementation requires Build${client === "opentui" ? " (Shift+Tab or /build)" : " (--mode build)"}; only the user can switch.`
}`
      : `<agent_mode>Build</agent_mode>
Build permits implementation under the normal approval policy. A previous plan does not authorize changes. When asked to implement, carry the change through affected entry points, tests and documentation as needed.
Choose checks that could catch a wrong solution. For a regression, reproduce it when practical and cover the failing case alongside behavior that must keep working. Exercise real entry points, including the interface for UI work when available. Inspect the final diff or changed files for unintended effects. Recheck affected behavior after the last relevant change. Investigate failures without weakening checks or assuming they predate your work.`;
  return `${workflow}\n${audience}`;
}
