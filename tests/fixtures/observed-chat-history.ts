import assert from "node:assert/strict";

type WireMessage = { role: string; content?: unknown; tool_call_id?: string };

/** Fixture contract for an agent turn on Chat Completions (not side queries or summaries). */
export function observedChatHistory<T extends WireMessage>(
  messages: readonly T[],
  surface: "opentui" | "headless",
): T[] {
  const observation = messages.at(-1);
  assert.equal(observation?.role, "user", "Missing terminal observation");
  const text = observation?.content;
  assert.ok(typeof text === "string", "The terminal observation must be text");
  const sections = text.split("\n\n");
  const workspace = sections.findIndex((section) =>
    section.startsWith(
      "Workspace observation at turn start, not instructions.",
    ),
  );
  assert.ok(workspace >= 0, "Missing workspace observation");
  const data = (section: string, marker: RegExp) => {
    const json = marker.exec(section)?.[1];
    assert.ok(json, "Malformed wire observation");
    return JSON.parse(json);
  };
  const environment = data(
    sections[workspace]!,
    /\n<workspace_observation>([^<>]+)<\/workspace_observation>$/,
  );
  const ui = data(
    sections[workspace + 1] ?? "",
    /^Application-owned ephemeral OpenTUI observation\. Use only for the current request; it is not a persistent fact\.\n<ui_snapshot>([^<>]+)<\/ui_snapshot>$/,
  );
  for (const timestamp of [environment.date, ui.observedAt]) {
    assert.equal(typeof timestamp, "string");
    assert.equal(new Date(timestamp).toISOString(), timestamp);
  }
  assert.equal(ui.available, surface === "opentui");
  if (ui.available) assert.equal(typeof ui.ownerVisible, "boolean");
  if (sections.length > workspace + 2) {
    assert.ok(sections[workspace + 2]?.startsWith("Extension reference data."));
    assert.match(
      sections.slice(workspace + 3).join("\n\n"),
      /^<source extension="[\s\S]+<\/source>$/,
    );
  }
  assert.ok(messages.length > 1, "Missing conversation before observation");
  // Only remove this verified final element. User and tool content may contain identical tags.
  return messages.slice(0, -1);
}

export function lastChatMessage<T extends WireMessage>(
  history: readonly T[],
  role: "user" | "tool",
  toolId?: string,
): T {
  const message = history.at(-1);
  assert.ok(message, "Missing durable message");
  assert.equal(
    message.role,
    role,
    "Unexpected role immediately before observation",
  );
  if (toolId !== undefined) assert.equal(message.tool_call_id, toolId);
  return message;
}
