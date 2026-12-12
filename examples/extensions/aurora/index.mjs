import { lights } from "./lights.mjs";

/** @type {import("chiselcode/extension-sdk").ExtensionFactory} */
export default async ({ manifest, sdk }) => {
  const { calm } = await sdk.settings.read();
  return {
    ...manifest,
    themes: [lights(calm === true)],
    activate(ctx) {
      let expanded = false, revision = 1, requests = 0;
      const listeners = new Set();
      function refresh() {
        revision++;
        for (const changed of listeners) changed();
      }
      ctx.events.observe(event => {
        if (event.type === "provider_request_started") {
          requests++;
          refresh();
        }
      });
      if (!ctx.exchange) throw new Error("Не объявлен экспорт activity.");
      ctx.exchange.expose("activity", () => ({ requests }));
      ctx.commands.register({
        name: "aurora", description: "Показать число запросов после включения",
        parse: text => text.trim(),
        execute: () => ({ output: "Аврора · запросов в проекте: " + requests })
      });
      ctx.ui.on("toggle", () => {
        expanded = !expanded;
        refresh();
      });
      ctx.ui.register({
        id: "watch", slot: "render", surfaces: ["AbovePrompt"], title: "Аврора", scope: "workspace",
        actions: [{ id: "details", label: "Активность", type: "event", eventId: "toggle" }],
        source: {
          snapshot(binding) {
            const { agents, background } = binding.read.ownerSummary();
            const text = expanded
              ? "Фон: " + background.active + " · запросов: " + requests
              : "Помощники: " + agents.active + "/" + agents.total;
            return { state: "ready", revision, render: {
              mode: "after", content: { type: "box", direction: "row", gap: 1, style: { bg: "bg" }, children: [
                { type: "text", text: calm ? "Аврора · тихо" : "Аврора", tone: "accent", bold: true },
                { type: "text", text },
                { type: "button", label: expanded ? "Свернуть" : "Активность", action: { id: "details" } }
              ] }
            } };
          },
          subscribe(binding, changed) {
            listeners.add(changed);
            const summary = binding.read.subscribeOwner(() => { revision++; changed(); });
            return { dispose() { listeners.delete(changed); return summary.dispose(); } };
          }
        }
      });
      ctx.add({ dispose() { listeners.clear(); } });
    }
  };
};
