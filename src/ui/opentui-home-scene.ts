import type {
  BoxRenderable,
  ImageRenderable,
  TextRenderable,
} from "@opentui/core";
import { useLayoutEffect, useRef, useState } from "react";
import type { Palette, ThemeName } from "./appearance.js";
import { createHomeScene } from "./home-scene.js";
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
  const { bg, accent, text } = palette;

  useLayoutEffect(() => {
    const field = backdrop.current;
    if (!logo) return;

    const scene = createHomeScene(width, height, { bg, accent, text }, theme);
    const paintWordmark = () => {
      const frame = scene.wordmark(elapsed.current, enabled);
      try {
        logo.source = frame;
      } finally {
        frame.dispose();
      }
    };
    paintWordmark();
    if (!field || !clock || !enabled || paused) return;
    let last = performance.now();

    const paint = () => {
      const box = content.current;
      if (!field.width || !logo.width || !box?.width) return;
      field.content = scene.backdrop(
        elapsed.current,
        logo.x - field.x,
        logo.y - field.y,
        {
          left: box.x - field.x,
          right: box.x + box.width - field.x,
          bottom: box.y + box.height - field.y,
        },
      );
    };
    paint();

    return clock.add((now) => {
      if (logo.isDestroyed || field.isDestroyed) return false;
      if (now - last < HOME_FRAME_MS) return true;
      elapsed.current += (now - last) / 1000;
      last = now;
      paintWordmark();
      paint();
      return true;
    });
  }, [logo, width, height, bg, accent, text, theme, paused, clock, enabled]);

  return {
    setWordmark,
    backdrop,
    content,
    showBackdrop: enabled && !paused && !!logo,
  };
}
