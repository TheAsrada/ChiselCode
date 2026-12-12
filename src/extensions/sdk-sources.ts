import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Bun embeds these public sources during compilation, before TS erasure. */
export function sdkSources() {
  const read = (name: string) =>
    readFileSync(
      join(import.meta.dir, "../extension-sdk", name + ".ts"),
      "utf8",
    );
  return {
    core: read("index"),
    ui: read("ui-composition"),
    themes: read("themes"),
    "scene-example": JSON.stringify(
      JSON.parse(
        readFileSync(
          join(import.meta.dir, "../../examples/extensions/winter/theme.json"),
          "utf8",
        ),
      ),
    ),
    settings: read("settings"),
    events: read("agent-events"),
    automations: read("automations"),
    capabilities: read("capabilities"),
  };
}
