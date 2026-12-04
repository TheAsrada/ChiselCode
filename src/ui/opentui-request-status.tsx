/** @jsxImportSource @opentui/react */
import type { TextRenderable } from "@opentui/core";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import type { Palette } from "./appearance.js";
import { useMotion } from "./opentui-motion.js";
import { requestActivity } from "./request-activity.js";
import {
  ACTIVITY_MORPH_MS,
  activityCenterIcon,
  activityFrame,
} from "./request-activity-frame.js";
import { actionRunning } from "./tool-actions.js";
import type { TuiPresentationController as TuiController } from "./tui-controller.js";

/** Only this native text buffer animates; the editor and transcript never tick. */
export function OpenTuiRequestStatus({
  controller,
  palette,
  width,
  awaitingApproval = false,
  minimal = false,
}: {
  controller: TuiController;
  palette: Palette;
  width: number;
  awaitingApproval?: boolean;
  minimal?: boolean;
}) {
  const subscribe = useCallback(
    (changed: () => void) => controller.subscribe(changed),
    [controller],
  );
  const snapshot = useCallback(() => controller.snapshot, [controller]);
  const view = useSyncExternalStore(subscribe, snapshot);
  const { clock, enabled } = useMotion();
  const startedAt = view.requestStartedAt;
  const phase =
    awaitingApproval || view.awaitingApproval
      ? requestActivity("approval")
      : (view.requestActivity ?? requestActivity("waiting"));
  const action = useMemo(() => {
    for (let index = view.transcript.length - 1; index >= 0; index--) {
      const action = view.transcript[index]?.toolAction;
      if (action && actionRunning(action)) return action;
    }
  }, [view.transcript]);
  const input = action?.input;
  const target =
    input?.path ??
    input?.command ??
    input?.pattern ??
    input?.query ??
    input?.url;
  const detail =
    phase.kind === "parallel" || !phase.moving
      ? undefined
      : typeof target === "string"
        ? [target, action?.progress].filter(Boolean).join(" · ")
        : view.toolActivity?.replace(/^\[\w+\]\s*/, "");
  const node = useRef<TextRenderable>(null);
  const current = useRef({ phase, palette, width, enabled, detail, minimal });
  current.current = { phase, palette, width, enabled, detail, minimal };
  const visual = useRef({
    kind: phase.kind,
    displayed: phase.icon,
    from: undefined as string | undefined,
    transitionAt: 0,
    epoch: performance.now(),
    request: startedAt,
  });
  const draw = useCallback(
    (now: number) => {
      if (!node.current || node.current.isDestroyed) return false;
      const { phase, palette, width, enabled, detail, minimal } =
        current.current;
      const state = visual.current;
      const morph = state.from
        ? Math.min(
            1,
            Math.max(0, (now - state.transitionAt) / ACTIVITY_MORPH_MS),
          )
        : 1;
      state.displayed =
        enabled && phase.moving
          ? activityCenterIcon(phase.icon, morph, state.from)
          : phase.icon;
      node.current.content = activityFrame({
        activity: phase,
        palette,
        width: Math.max(1, Math.min(detail ? 78 : 44, width - 1)),
        detail,
        minimal,
        age: now - state.epoch,
        elapsedMs: controller.requestElapsedMs,
        enabled,
        morph,
        previousIcon: state.from,
      });
      return true;
    },
    [controller],
  );
  useLayoutEffect(() => {
    const state = visual.current;
    const now = performance.now();
    if (state.request !== startedAt) {
      state.request = startedAt;
      state.epoch = now;
      state.from = undefined;
    } else if (state.kind !== phase.kind) {
      state.epoch = now;
      state.from =
        enabled && phase.moving && state.displayed !== phase.icon
          ? state.displayed
          : undefined;
      state.transitionAt = now;
    }
    if (!enabled || !phase.moving) state.from = undefined;
    state.kind = phase.kind;
    draw(now);
  });
  const moving = enabled && phase.moving;
  useEffect(() => {
    if (startedAt === undefined) return;
    if (moving && clock) return clock.add(draw);
    const timer = setInterval(() => {
      if (!draw(performance.now())) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [clock, moving, startedAt, draw]);
  if (startedAt === undefined) return null;
  return (
    <box width="100%" height={1} flexShrink={0} paddingLeft={1}>
      <text
        id="request-status"
        ref={node}
        width={Math.max(1, Math.min(detail ? 78 : 44, width - 1))}
        height={1}
        flexShrink={0}
        selectable={false}
        content=""
      />
    </box>
  );
}
