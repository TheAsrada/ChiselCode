/** @jsxImportSource @opentui/react */
import { ImageRenderable } from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import { createRoot, flushSync } from "@opentui/react";
import type { ThemeContribution } from "../extension-sdk/themes.js";
import { ThemeCatalog } from "../themes/catalog.js";
import { MotionClock } from "./motion.js";
import { OpenTuiSpike } from "./opentui-spike.js";
import { TuiWorkspace } from "./tui-workspace.js";

/** Only run in a separate CLI process: OpenTUI 0.5 owns process-global animation callbacks. */
export async function captureHome(
  id: string,
  theme: ThemeContribution | undefined,
  options: {
    width: number;
    height: number;
    atMs: number;
    reduced?: boolean;
    panel?: import("../extensions/ui-types.js").UiNode;
  },
) {
  const catalog = new ThemeCatalog();
  if (theme) catalog.accept(id, [theme]);
  const key = theme ? (`extension:${id}:${theme.id}` as const) : "monochrome";
  if (!catalog.get(key)) throw new Error("Каталог отклонил тему.");
  const workspace = new TuiWorkspace();
  if (options.panel)
    workspace.home.setUiContributions([
      {
        extensionId: id,
        key: id + "/preview",
        descriptor: {
          id: "preview",
          slot: "render",
          surfaces: ["AbovePrompt"],
          scope: "workspace",
          title: "Предпросмотр",
        },
        snapshot: {
          revision: 1,
          state: "ready",
          render: { mode: "after", content: options.panel },
        },
      },
    ]);
  const clock = new MotionClock(() => 0, true);
  const ui = await createTestRenderer({
    width: options.width,
    height: options.height,
    exitOnCtrlC: false,
  });
  try {
    const root = createRoot(ui.renderer);
    flushSync(() =>
      root.render(
        <OpenTuiSpike
          workspace={workspace}
          initialTheme={key}
          themeCatalog={catalog}
          frameClock={clock}
          motion={options.reduced ? "reduced" : "full"}
          onExit={() => {}}
        />,
      ),
    );
    await ui.renderOnce();
    await ui.flush();
    const logo = ui.renderer.root.findDescendantById("welcome-logo");
    const box = ui.renderer.root.findDescendantById("home-content");
    if (!logo || !box || !ui.renderer.currentFocusedEditor)
      throw new Error("OpenTUI не показал логотип или редактор.");
    const capture = async (time: number) => {
      clock.step(time);
      if (logo instanceof ImageRenderable) await logo.loadPromise;
      await ui.renderOnce();
      return ui.captureSpans();
    };
    const first = await capture(options.atMs);
    const backdrop = ui.renderer.root.findDescendantById("home-backdrop");
    const cells = (frame: typeof first) => {
      const result: string[] = [];
      const colors = new Set<string>();
      for (const [y, line] of frame.lines.entries()) {
        let x = 0;
        for (const span of line.spans) {
          const fg = span.fg.toInts().slice(0, 3).join(","),
            bg = span.bg.toInts().slice(0, 3).join(",");
          for (const char of span.text) {
            if (
              backdrop &&
              y < backdrop.y + backdrop.height &&
              (y < box.y - 1 ||
                y >= box.y + box.height ||
                x < box.x ||
                x >= box.x + box.width)
            ) {
              if (char !== " ") {
                colors.add(fg);
                colors.add(bg);
              }
              result.push(char === " " ? "" : char + fg + "/" + bg);
            }
            x++;
          }
        }
      }
      return { result, colors };
    };
    const { result, colors } = cells(first);
    const delta = async (ms: number) => {
      if (!backdrop) return 0;
      const next = cells(await capture(options.atMs + ms)).result;
      return result.reduce((sum, c, i) => sum + Number(c !== next[i]), 0);
    };
    return {
      frame: first,
      metrics: {
        backdrop: !!backdrop,
        visible: result.filter(Boolean).length,
        colors: colors.size,
        changed64: await delta(64),
        changed512: await delta(512),
      },
    };
  } finally {
    ui.renderer.destroy();
    workspace.dispose();
    catalog.dispose();
    clock.dispose();
  }
}
