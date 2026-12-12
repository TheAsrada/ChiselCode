import type {
  BoxRenderable,
  ImageRenderable,
  TextRenderable,
} from "@opentui/core";
import { useLayoutEffect, useRef, useState } from "react";
import type { Palette, ThemeName } from "./appearance.js";
import { createHomeScene } from "./home-scene.js";
import { LOGO_WIDTH } from "./logo.js";
import { useMotion } from "./opentui-motion.js";

const HOME_FRAME_MS = 60;

/** Paint only decorative renderables, keeping React and the native editor off the clock. */
export function useHomeScene({
  width,
  height,
  palette,
  theme,
  paused,
}: {
  width: number;
  height: number;
  palette: Palette;
  theme: ThemeName;
  paused: boolean;
}) {
  const { clock, enabled } = useMotion();
  const [logo, setWordmark] = useState<ImageRenderable | null>(null);
  const backdrop = useRef<TextRenderable>(null);
  const content = useRef<BoxRenderable>(null);
  const elapsed = useRef(0);
  const { bg, accent, text, appearance } = palette;

  const previous = useRef({ theme, appearance });
  useLayoutEffect(() => {
    if (
      previous.current.theme !== theme ||
      previous.current.appearance !== appearance
    ) {
      previous.current = { theme, appearance };
      elapsed.current = 0;
    }
    const field = backdrop.current;
    if (!logo) return;

    const scene = createHomeScene(
      width,
      height,
      { bg, accent, text, appearance },
      theme,
    );
    const paintWordmark = () => {
      const frame = scene.wordmark(elapsed.current, enabled);
      try {
        logo.source = frame;
      } finally {
        frame.dispose();
      }
    };
    paintWordmark();
    if (!clock || !enabled || paused) return;
    let last = performance.now();

    const custom =
      typeof appearance?.backdrop === "object" &&
      "frames" in appearance.backdrop
        ? appearance.backdrop
        : undefined;
    let lastFrame = "";
    const paint = () => {
      const box = content.current;
      if (
        !field ||
        field.width !== width ||
        logo.width !== LOGO_WIDTH ||
        !box?.width ||
        !box.height
      )
        return;
      if (custom && !custom.cycleMs) {
        const step =
          Math.floor((elapsed.current * 1000) / custom.intervalMs) %
          custom.frames.length;
        const key = [
          step,
          box.x - field.x,
          box.y - field.y,
          box.width,
          box.height,
        ].join("/");
        if (lastFrame === key) return;
        lastFrame = key;
      }
      field.content = scene.backdrop(
        elapsed.current,
        logo.x - field.x,
        logo.y - field.y,
        {
          top: box.y - field.y,
          left: box.x - field.x,
          right: box.x + box.width - field.x,
          bottom: box.y + box.height - field.y,
        },
      );
    };
    paint();

    return clock.add((now) => {
      if (logo.isDestroyed || field?.isDestroyed) return false;
      if (now - last < HOME_FRAME_MS) return true;
      elapsed.current += ((now - last) * (appearance?.speed ?? 1)) / 1000;
      last = now;
      paintWordmark();
      paint();
      return true;
    });
  }, [
    logo,
    width,
    height,
    bg,
    accent,
    text,
    appearance,
    theme,
    paused,
    clock,
    enabled,
  ]);

  return {
    setWordmark,
    backdrop,
    content,
    showBackdrop:
      appearance?.backdrop !== "none" && enabled && !paused && !!logo,
  };
}
