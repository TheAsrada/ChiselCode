/** @jsxImportSource @opentui/react */
import { RGBA } from "@opentui/core";
import { useRenderer } from "@opentui/react";
import { type ReactNode, useRef, useState } from "react";
import { type Palette, THEMES } from "./appearance.js";
import { mixColor } from "./motion.js";
import {
  useAnimatedColor,
  useEntrance,
  useSurfaceReveal,
} from "./opentui-motion.js";
import { uiInputStamp } from "./overlay-input.js";
import { terminalSafeText } from "./terminal-text.js";

export function dialogLayout(
  width: number,
  height: number,
  maxHeight = 30,
  maxWidth = 104,
) {
  const popupWidth = Math.max(
    1,
    Math.min(maxWidth, width - (width >= 50 ? 4 : 2)),
  );
  const popupHeight = Math.max(
    1,
    Math.min(maxHeight, height - (height >= 12 ? 2 : 0)),
  );
  return {
    popupWidth,
    popupHeight,
    innerWidth: Math.max(1, popupWidth - 4),
    roomy: popupHeight >= 18,
    tiny: popupHeight < 8 || popupWidth < 30,
    left: Math.max(0, Math.floor((width - popupWidth) / 2)),
    top: Math.max(0, Math.floor((height - popupHeight) / 2)),
  };
}

/** Shared modal surface for settings and the skills library. */
export function OpenTuiDialog({
  id,
  width,
  height,
  palette,
  onClose,
  children,
  maxHeight,
  maxWidth,
  shadow = true,
  shown = true,
  surfaceKey,
  revealDuration,
  handoff = false,
  bottomInset,
}: {
  id: string;
  width: number;
  height: number;
  palette: Palette;
  onClose: () => void;
  children: ReactNode;
  maxHeight?: number;
  maxWidth?: number;
  shadow?: boolean;
  shown?: boolean;
  surfaceKey?: string;
  revealDuration?: number;
  handoff?: boolean;
  bottomInset?: number;
}) {
  const renderer = useRenderer();
  const dismiss = useRef(false);
  const layout = dialogLayout(
    width,
    height - (bottomInset ?? 0),
    maxHeight,
    maxWidth,
  );
  const { popupWidth, popupHeight, left, roomy, tiny } = layout;
  const top =
    bottomInset === undefined
      ? layout.top
      : Math.max(0, height - bottomInset - popupHeight);
  const entrance = useEntrance(160, shadow && !tiny);
  const surface = useSurfaceReveal({
    shown: shown && surfaceKey !== undefined,
    surfaceKey: surfaceKey ?? id,
    from: palette.bg,
    background: palette.surface,
    accent: handoff ? palette.accent : palette.border,
    border: handoff
      ? palette.border
      : mixColor(palette.border, palette.accent, 0.25),
    duration: revealDuration,
  });
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape also dismisses the dialog.
    <box
      id={`${id}-backdrop`}
      visible={shown}
      position="absolute"
      left={0}
      top={0}
      width={width}
      height={height}
      zIndex={100}
      backgroundColor={
        shadow && !tiny
          ? RGBA.fromInts(
              0,
              0,
              0,
              Math.round(
                entrance *
                  (palette.variant === "light" || palette.bg === THEMES.paper.bg
                    ? 65
                    : 150),
              ),
            )
          : palette.bg
      }
      onMouseDown={(event) => {
        if (event.button !== 0) return;
        dismiss.current = !renderer.getSelection()?.getSelectedText();
      }}
      onMouseUp={(event) => {
        if (event.button !== 0) return;
        const accepted = dismiss.current;
        dismiss.current = false;
        if (accepted && !renderer.getSelection()?.getSelectedText()) onClose();
      }}
    >
      {shadow && (
        <box
          position="absolute"
          left={left + 1}
          top={top + 1}
          width={popupWidth}
          height={popupHeight}
          backgroundColor={RGBA.fromInts(0, 0, 0, Math.round(85 * entrance))}
        />
      )}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: Popup clicks must not dismiss the backdrop. */}
      <box
        id={`${id}-popup`}
        ref={surface}
        position="absolute"
        left={left}
        top={top}
        width={popupWidth}
        height={popupHeight}
        border={tiny ? [] : true}
        borderStyle="rounded"
        borderColor={palette.border}
        backgroundColor={palette.surface}
        paddingLeft={1}
        paddingRight={1}
        paddingTop={roomy ? 1 : 0}
        paddingBottom={roomy ? 1 : 0}
        flexDirection="column"
        overflow="hidden"
        onMouseDown={(event) => {
          if (event.button !== 0) return;
          dismiss.current = false;
          event.stopPropagation();
        }}
        onMouseUp={(event) => event.stopPropagation()}
      >
        {children}
      </box>
    </box>
  );
}

export function DialogAction({
  label,
  onSelect,
  palette,
  active = false,
  primary = false,
  disabled = false,
  id,
  tone,
  subtitle,
  trailing,
}: {
  label: string;
  onSelect: () => void;
  palette: Palette;
  active?: boolean;
  primary?: boolean;
  disabled?: boolean;
  id?: string;
  tone?: import("../extensions/ui-types.js").UiTone;
  subtitle?: string;
  trailing?: {
    label: string;
    tone?: import("../extensions/ui-types.js").UiTone;
  };
}) {
  const renderer = useRenderer();
  const [hovered, setHovered] = useState(false);
  const background = useAnimatedColor(
    primary && !disabled
      ? palette.accent
      : (active || hovered) && !disabled
        ? palette.raised
        : palette.surface,
    140,
    !primary && !disabled,
  );
  const pressed = useRef<
    | { activate(): void; stamp: string; width: number; height: number }
    | undefined
  >(undefined);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Dialog actions have keyboard equivalents.
    // biome-ignore lint/a11y/useKeyWithMouseEvents: Native OpenTUI box uses captured keyboard ownership and has no DOM blur prop.
    <box
      id={id}
      flexDirection="column"
      flexShrink={0}
      paddingLeft={1}
      paddingRight={1}
      backgroundColor={background}
      onMouseOver={() => setHovered(true)}
      onMouseDown={(event) => {
        pressed.current =
          event.button === 0 && !disabled
            ? {
                activate: onSelect,
                stamp: uiInputStamp(renderer.keyInput),
                width: renderer.width,
                height: renderer.height,
              }
            : undefined;
        event.stopPropagation();
      }}
      onMouseDrag={() => {
        pressed.current = undefined;
      }}
      onMouseOut={() => {
        pressed.current = undefined;
        setHovered(false);
      }}
      onMouseUp={(event) => {
        const activate = event.button === 0 ? pressed.current : undefined;
        pressed.current = undefined;
        const area = event.currentTarget;
        if (
          !activate ||
          activate.stamp !== uiInputStamp(renderer.keyInput) ||
          activate.width !== renderer.width ||
          activate.height !== renderer.height ||
          event.isDragging ||
          !area ||
          event.x < area.x ||
          event.y < area.y ||
          event.x >= area.x + area.width ||
          event.y >= area.y + area.height ||
          renderer.getSelection()?.getSelectedText()
        )
          return;
        event.stopPropagation();
        if (!disabled) activate.activate();
      }}
    >
      {trailing ? (
        <box
          height={1}
          flexDirection="row"
          justifyContent="space-between"
          width="100%"
        >
          <text
            height={1}
            selectable={false}
            fg={active ? palette.accent : palette.text}
          >
            {terminalSafeText(label, 4000)}
          </text>
          <text
            height={1}
            selectable={false}
            fg={
              trailing.tone === "error"
                ? palette.red
                : trailing.tone === "warning"
                  ? palette.yellow
                  : trailing.tone === "success"
                    ? palette.green
                    : palette.muted
            }
          >
            {terminalSafeText(trailing.label, 200)}
          </text>
        </box>
      ) : (
        <text
          height={1}
          selectable={false}
          fg={
            disabled
              ? palette.muted
              : primary
                ? palette.bg
                : active
                  ? palette.accent
                  : tone === "error"
                    ? palette.red
                    : tone === "warning"
                      ? palette.yellow
                      : tone === "success"
                        ? palette.green
                        : tone === "accent"
                          ? palette.accent
                          : tone === "muted"
                            ? palette.muted
                            : palette.text
          }
        >
          {terminalSafeText(label, 4000)}
        </text>
      )}
      {subtitle && (
        <text
          height={1}
          selectable={false}
          fg={active ? palette.text : palette.muted}
        >
          {terminalSafeText(subtitle, 4000)}
        </text>
      )}
    </box>
  );
}
