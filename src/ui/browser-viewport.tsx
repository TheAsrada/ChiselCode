/** @jsxImportSource @opentui/react */
import type { ImageRenderable } from "@opentui/core";
import { useTerminalDimensions } from "@opentui/react";
import { useContext, useLayoutEffect, useRef, useState } from "react";
import { operations } from "../browser/activity.js";
import type { Frame } from "../browser/live.js";
import { paneKey } from "../browser/ui.js";
import { UiCompositionContext } from "./extension-composition-context.js";
import { useClipboardActions } from "./opentui-clipboard.js";
import { DialogAction } from "./opentui-dialog.js";
import { capturedInputOwner, useUiKeyboard } from "./overlay-input.js";

const keys: Record<string, string> = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  enter: "Enter",
  return: "Enter",
  tab: "Tab",
  backspace: "Backspace",
  delete: "Delete",
  home: "Home",
  end: "End",
  pageup: "PageUp",
  pagedown: "PageDown",
};
export function browserPoint(
  image: ImageRenderable,
  frame: Frame,
  x: number,
  y: number,
) {
  const fitted = image.getFittedSize(
    image.width,
    image.height,
    image.cellAspectRatio,
    frame.width,
    frame.height,
  );
  const col = x - image.x - Math.floor((image.width - fitted.width) / 2),
    line = y - image.y - Math.floor((image.height - fitted.height) / 2);
  if (col < 0 || col >= fitted.width || line < 0 || line >= fitted.height)
    return;
  return {
    x: ((col + 0.5) * frame.width) / fitted.width,
    y: ((line + 0.5) * frame.height) / fitted.height,
  };
}

export function BrowserViewport({ instance }: { instance: string }) {
  const context = useContext(UiCompositionContext);
  const { browser, palette, registerTarget } = context;
  const { height, width } = useTerminalDimensions();
  const image = useRef<ImageRenderable | null>(null);
  const [frame, setFrame] = useState<Frame>();
  const [stale, setStale] = useState(false);
  const [protocol, setProtocol] = useState("");
  const clipboard = useClipboardActions();
  const service = browser?.service,
    id = browser?.id;
  const state = service?.presentation(id);
  const manual = state?.manual && browser?.build;
  const focused =
    context.interactive &&
    context.focus?.key === paneKey &&
    context.focus.nodeKey === "browser-frame";
  const focus = { key: paneKey, nodeKey: "browser-frame", instance };
  useLayoutEffect(() => {
    if (!service || !id) return;
    setFrame(undefined);
    return service.watch(id, setFrame);
  }, [service, id]);
  useLayoutEffect(() => {
    setStale(false);
    if (!frame) return;
    const timer = setTimeout(() => setStale(true), 3500);
    return () => clearTimeout(timer);
  }, [frame]);
  useLayoutEffect(() => {
    if (manual)
      return registerTarget?.({
        id: paneKey + "/viewport",
        key: paneKey,
        nodeKey: "browser-frame",
        instance,
        label: "Управление страницей",
      });
  }, [manual, registerTarget, instance]);
  useUiKeyboard((key) => {
    if (
      !focused ||
      !manual ||
      capturedInputOwner(key) !== context.owner ||
      !service ||
      !id
    )
      return;
    if (key.meta || key.option || (key.ctrl && key.name === "c")) return;
    key.preventDefault();
    key.stopPropagation();
    if (key.name === "escape") {
      context.setFocus?.();
      return;
    }
    if (!frame || stale) return;
    const mapped = keys[key.name];
    if (mapped || (key.ctrl && ["a", "z", "y"].includes(key.name))) {
      service.manualInput(id, frame, {
        key: [key.ctrl && "Control", key.shift && "Shift", mapped ?? key.name]
          .filter(Boolean)
          .join("+"),
      });
    } else if (!key.ctrl && key.sequence && /^[^\p{C}]+$/u.test(key.sequence))
      service.manualInput(id, frame, { text: key.sequence });
  });
  if (!id || !service) return null;
  const paused = state?.rate === "off";
  const rows = Math.max(
    3,
    Math.min(
      60,
      height -
        (height < 27
          ? state?.fullscreen
            ? 8
            : 14
          : state?.fullscreen
            ? 17
            : width < 100
              ? 25
              : 21),
    ),
  );
  const fitted =
    image.current && frame
      ? image.current.getFittedSize(
          image.current.width,
          image.current.height,
          image.current.cellAspectRatio,
          frame.width,
          frame.height,
        )
      : undefined;
  const bounds = frame?.marker?.bounds;
  const marker =
    frame && fitted && bounds && image.current
      ? {
          left: Math.floor(
            (image.current.width - fitted.width) / 2 +
              ((bounds.x + bounds.width / 2) * fitted.width) / frame.width,
          ),
          top: Math.floor(
            (image.current.height - fitted.height) / 2 +
              ((bounds.y + bounds.height / 2) * fitted.height) / frame.height,
          ),
        }
      : undefined;
  return (
    <box flexDirection="column" width="100%" flexShrink={0}>
      <box flexDirection="row" gap={1} height={1}>
        <text
          fg={stale ? palette.yellow : focused ? palette.accent : palette.muted}
        >
          {paused
            ? "Пауза"
            : stale
              ? "Кадр устарел"
              : !frame
                ? "Подключение…"
                : `${focused ? "Ввод" : "Эфир"} · ${protocol === "blocks" ? "мозаика" : protocol}`}
        </text>
        <DialogAction
          palette={palette}
          label="Копировать адрес"
          disabled={!context.interactive || state?.confidential}
          onSelect={() => {
            void service
              .view(id)
              .then((view) => view.page && clipboard?.copyText(view.page.url))
              .catch(() => {});
          }}
        />
      </box>
      {!paused && (
        <box
          height={rows}
          width="100%"
          backgroundColor={palette.surface}
          overflow="hidden"
        >
          {frame && (
            // biome-ignore lint/a11y/noStaticElementInteractions: OpenTUI routes keyboard input through the focused viewport.
            <image
              id="browser-live"
              ref={image}
              source={frame.bytes}
              fit="fit"
              protocol="auto"
              width="100%"
              height={rows}
              onLoad={() => setProtocol(image.current?.effectiveProtocol ?? "")}
              onError={() => setStale(true)}
              onMouseDown={(event) => {
                if (
                  !context.interactive ||
                  !manual ||
                  !image.current ||
                  event.button !== 0 ||
                  stale ||
                  image.current.loading
                )
                  return;
                const click = browserPoint(
                  image.current,
                  frame,
                  event.x,
                  event.y,
                );
                if (!click) return;
                event.stopPropagation();
                event.preventDefault();
                context.setFocus?.(focus);
                service.manualInput(id, frame, { click });
              }}
              onMouseScroll={(event) => {
                if (!context.interactive || !manual || !event.scroll || stale)
                  return;
                event.stopPropagation();
                event.preventDefault();
                service.manualInput(id, frame, {
                  scroll: event.scroll.direction === "up" ? -1 : 1,
                });
              }}
            />
          )}
          {marker && frame?.marker && !stale && (
            <text
              position="absolute"
              left={marker.left}
              top={marker.top}
              fg={palette.bg}
              bg={palette.accent}
            >
              ◆ {operations[frame.marker.operation]}
            </text>
          )}
        </box>
      )}
    </box>
  );
}

export function BrowserEvidence({ capture }: { capture: string }) {
  const { browser, palette } = useContext(UiCompositionContext);
  const service = browser?.service,
    id = browser?.id;
  const [source, setSource] = useState<Buffer>();
  const [failed, setFailed] = useState(false);
  useLayoutEffect(() => {
    let current = true;
    if (service && id)
      void service.evidence(id, capture).then(
        (bytes) => {
          if (current) {
            if (bytes) setSource(bytes);
            else setFailed(true);
          }
        },
        () => {
          if (current) setFailed(true);
        },
      );
    return () => {
      current = false;
    };
  }, [service, id, capture]);
  if (!source || failed)
    return (
      <text fg={palette.muted}>
        {failed ? "Снимок недоступен" : "Загрузка снимка…"}
      </text>
    );
  return (
    <image
      id={`browser-evidence-${capture}`}
      source={source}
      width="100%"
      height={10}
      fit="fit"
      protocol="auto"
      onError={() => setFailed(true)}
    />
  );
}
