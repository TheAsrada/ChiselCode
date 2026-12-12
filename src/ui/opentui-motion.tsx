/** @jsxImportSource @opentui/react */
import type { BoxRenderable, TextRenderable } from "@opentui/core";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import stringWidth from "string-width";
import type { ThemeAnimation } from "../extension-sdk/themes.js";
import type { Palette } from "./appearance.js";
import {
  easeOut,
  MotionClock,
  type MotionPreference,
  mixColor,
  motionEnabled,
} from "./motion.js";
import { animationFrames } from "./theme-animation.js";

const MotionContext = createContext<{
  clock?: MotionClock;
  enabled: boolean;
  preference: MotionPreference;
  saving: boolean;
  change?(preference: MotionPreference): Promise<void>;
}>({ enabled: false, preference: "reduced", saving: false });

export function OpenTuiMotion({
  children,
  preference = "full",
  frameClock,
  onChange,
}: {
  children: ReactNode;
  preference?: MotionPreference;
  frameClock?: MotionClock;
  onChange?(preference: MotionPreference): void | Promise<void>;
}) {
  const clock = useMemo(() => frameClock ?? new MotionClock(), [frameClock]);
  const [current, setCurrent] = useState(preference);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
      clock.dispose();
    },
    [clock],
  );
  return (
    <MotionContext.Provider
      value={{
        clock,
        enabled: motionEnabled(current),
        preference: current,
        saving,
        change: async (next) => {
          if (pending.current || next === current) return;
          pending.current = true;
          setSaving(true);
          try {
            await onChange?.(next);
            if (alive.current) setCurrent(next);
          } finally {
            pending.current = false;
            if (alive.current) setSaving(false);
          }
        },
      }}
    >
      {children}
    </MotionContext.Provider>
  );
}
export const useMotion = () => useContext(MotionContext);

/** Finite color changes repaint a small control, preserving its identity and hit area. */
export function useAnimatedColor(
  target: string,
  duration = 140,
  animate = true,
): string {
  const { clock, enabled } = useMotion();
  const [value, setValue] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    if (!clock || !enabled || !animate) {
      current.current = target;
      setValue(target);
      return;
    }
    const from = current.current;
    if (from === target) return;
    const start = performance.now();
    return clock.add((now) => {
      const t = Math.min(1, (now - start) / duration);
      current.current = mixColor(from, target, easeOut(t));
      setValue(current.current);
      return t < 1;
    });
  }, [clock, enabled, target, duration, animate]);
  return enabled && animate ? value : target;
}

/** No movement or delayed input: a dialog only fades its backdrop in-place. */
export function useEntrance(duration = 160, active = true): number {
  const { clock, enabled } = useMotion();
  const [progress, setProgress] = useState(enabled && active ? 0 : 1);
  const entered = useRef(false);
  useEffect(() => {
    if (entered.current || !clock || !enabled || !active) {
      entered.current = true;
      setProgress(1);
      return;
    }
    entered.current = true;
    const start = performance.now();
    return clock.add((now) => {
      const t = Math.min(1, (now - start) / duration);
      setProgress(easeOut(t));
      return t < 1;
    });
  }, [clock, enabled, active, duration]);
  return enabled && active ? progress : 1;
}

/** Animate only the native surface, with its children and focus left in place. */
export function useSurfaceReveal({
  shown,
  surfaceKey,
  from,
  background,
  accent,
  border,
  duration = 140,
}: {
  shown: boolean;
  surfaceKey: string;
  from: string;
  background: string;
  accent?: string;
  border?: string;
  duration?: number;
}) {
  const { clock, enabled } = useMotion();
  const node = useRef<BoxRenderable>(null);
  const previousSurface = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    const box = node.current;
    if (!box || !shown) {
      previousSurface.current = undefined;
      return;
    }
    const entering = previousSurface.current !== surfaceKey;
    previousSurface.current = surfaceKey;
    const paint = (progress: number) => {
      box.backgroundColor = mixColor(from, background, progress);
      if (accent && border)
        box.borderColor = mixColor(accent, border, progress);
    };
    if (!clock || !enabled || !entering) {
      paint(1);
      return;
    }
    paint(0);
    const start = performance.now();
    return clock.add((now) => {
      if (box.isDestroyed) return false;
      const elapsed = now - start;
      paint(easeOut(elapsed / duration));
      return elapsed < duration;
    });
  }, [
    clock,
    enabled,
    shown,
    surfaceKey,
    from,
    background,
    accent,
    border,
    duration,
  ]);
  return node;
}

/** Only active indicators subscribe; text, native editor and transcript do not tick. */
export function ActivityIndicator({
  palette,
  paused = false,
  id,
}: {
  palette: Palette;
  paused?: boolean;
  id?: string;
}) {
  const loading = palette.appearance?.loading;
  const { enabled } = useMotion();
  const frames = loading ? animationFrames(loading) : SPINNER_FRAMES;
  return (
    <MotionText
      id={id}
      color={paused ? palette.yellow : palette[loading?.ink ?? "accent"]}
      frames={frames}
      interval={loading?.intervalMs ?? 80}
      still={paused ? "◆" : !enabled && !loading ? "·" : undefined}
    />
  );
}

export function LogoDecoration({
  animation,
  palette,
  paused,
}: {
  animation: ThemeAnimation;
  palette: Palette;
  paused: boolean;
}) {
  const frames = animationFrames(animation);
  return (
    <MotionText
      id="theme-decoration"
      color={palette[animation.ink ?? "accent"]}
      frames={frames}
      interval={animation.intervalMs}
      still={paused ? frames[0] : undefined}
    />
  );
}

function MotionText({
  id,
  color,
  frames,
  interval,
  still,
}: {
  id?: string;
  color: string;
  frames: readonly string[];
  interval: number;
  still?: string;
}) {
  const { clock, enabled } = useMotion();
  const node = useRef<TextRenderable>(null);
  useEffect(() => {
    if (node.current && !node.current.isDestroyed)
      node.current.content = still ?? frames[0]!;
    if (!clock || !enabled || still || frames.length < 2) return;
    const start = clock.now();
    let previous = -1;
    return clock.add((now) => {
      const next = Math.floor((now - start) / interval) % frames.length;
      if (next !== previous) {
        previous = next;
        if (node.current && !node.current.isDestroyed)
          node.current.content = frames[next]!;
      }
      return true;
    });
  }, [clock, enabled, still, frames, interval]);
  return (
    <text
      id={id}
      ref={node}
      width={stringWidth(frames[0]!)}
      height={1}
      flexShrink={0}
      selectable={false}
      fg={color}
      content={still ?? frames[0]}
    />
  );
}

const SPINNER_FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
