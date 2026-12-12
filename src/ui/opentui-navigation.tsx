/** @jsxImportSource @opentui/react */
import type { ReactNode } from "react";
import { VERSION } from "../version.js";
import type { Palette, ThemeName } from "./appearance.js";
import { LOGO_TERM_ROWS, LOGO_WIDTH } from "./logo.js";
import { UiSurface } from "./opentui-composition.js";
import { DialogAction } from "./opentui-dialog.js";
import { useHomeScene } from "./opentui-home-scene.js";
import { ActivityIndicator, LogoDecoration } from "./opentui-motion.js";

import { terminalLine } from "./terminal-text.js";
import type { TuiWorkspace } from "./tui-workspace.js";

function TabAction({
  id,
  label,
  width,
  palette,
  onSelect,
}: {
  id?: string;
  label: string;
  width: number;
  palette: Palette;
  onSelect: () => void;
}) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Tab controls have keyboard equivalents.
    <box
      id={id}
      width={width}
      height={3}
      flexShrink={0}
      border={["bottom"]}
      borderColor={palette.bg}
      backgroundColor={palette.bg}
      paddingTop={1}
      alignItems="center"
      onMouseUp={(event) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        onSelect();
      }}
    >
      <text fg={palette.muted} selectable={false}>
        {label}
      </text>
    </box>
  );
}

export function SessionTabs({
  workspace,
  width,
  palette,
}: {
  workspace: TuiWorkspace;
  width: number;
  palette: Palette;
}) {
  if (!workspace.tabs.length) return null;
  const overflow = workspace.tabs.length * 20 + 5 > width;
  const controls = overflow ? 11 : 5;
  const capacity = Math.max(1, Math.floor((width - controls) / 20));
  const activeIndex = workspace.tabs.findIndex(
    (tab) => tab.key === workspace.activeKey,
  );
  const start = Math.max(
    0,
    Math.min(
      Math.max(0, activeIndex - capacity + 1),
      workspace.tabs.length - capacity,
    ),
  );
  const visible = workspace.tabs.slice(start, start + capacity);
  const tabWidth = Math.max(
    6,
    Math.min(26, Math.floor((width - controls) / Math.max(1, visible.length))),
  );
  return (
    <box
      id="session-tabs"
      height={3}
      width={width}
      flexShrink={0}
      flexDirection="row"
      backgroundColor={palette.bg}
      overflow="hidden"
    >
      {overflow && (
        <TabAction
          label="<"
          width={3}
          palette={palette}
          onSelect={() => workspace.cycle(-1)}
        />
      )}
      {visible.map((tab) => {
        const active = workspace.activeKey === tab.key;
        const children = tab.controller.snapshot.children ?? [];
        const activeChildren = children.filter((child) =>
          [
            "queued",
            "preparing",
            "running",
            "awaiting_approval",
            "cancelling",
          ].includes(child.status),
        ).length;
        const busy = !!tab.controller.snapshot.busy || activeChildren > 0;
        const awaitingApproval =
          !!tab.controller.snapshot.awaitingApproval ||
          children.some((child) => child.status === "awaiting_approval");
        const title = tab.controller.snapshot.sessionTitle ?? "Новая сессия";
        return (
          // biome-ignore lint/a11y/noStaticElementInteractions: Alt+Left/Right also selects tabs.
          <box
            key={tab.key}
            id={`session-${tab.key}`}
            width={tabWidth}
            height={3}
            flexShrink={0}
            border={["bottom"]}
            borderColor={
              awaitingApproval
                ? palette.yellow
                : active
                  ? palette.accent
                  : palette.bg
            }
            backgroundColor={active ? palette.surface : palette.bg}
            flexDirection="row"
            gap={1}
            paddingLeft={1}
            paddingRight={1}
            paddingTop={1}
            onMouseUp={(event) => {
              if (event.button === 0) workspace.select(tab.key);
            }}
          >
            {busy && (
              <ActivityIndicator palette={palette} paused={awaitingApproval} />
            )}
            <text
              fg={
                awaitingApproval
                  ? palette.yellow
                  : active
                    ? palette.text
                    : palette.muted
              }
              width={Math.max(1, tabWidth - 6 - (busy ? 2 : 0))}
              height={1}
              selectable={false}
            >
              {terminalLine(
                `${awaitingApproval && !busy ? "? " : ""}${activeChildren ? `${activeChildren}п · ` : ""}${title}`,
                Math.max(1, tabWidth - 6 - (busy ? 2 : 0)),
              )}
            </text>
            {/* biome-ignore lint/a11y/noStaticElementInteractions: Ctrl+W also closes the selected tab. */}
            <box
              width={3}
              height={1}
              alignItems="center"
              onMouseUp={(event) => {
                if (event.button !== 0) return;
                event.stopPropagation();
                if (!busy) workspace.close(tab.key);
              }}
            >
              <text
                fg={busy ? palette.border : palette.muted}
                selectable={false}
              >
                x
              </text>
            </box>
          </box>
        );
      })}
      <TabAction
        id="new-session"
        label="+"
        width={5}
        palette={palette}
        onSelect={() => workspace.newDraft()}
      />
      {overflow && (
        <TabAction
          label=">"
          width={3}
          palette={palette}
          onSelect={() => workspace.cycle(1)}
        />
      )}
    </box>
  );
}

export function OpenTuiHome({
  projectPath,
  width,
  height,
  palette,
  theme,
  paused,
  children,
  updateNotice,
  onUpdate,
  onSettings,
  onModels,
  onSessions,
  onProjects,
}: {
  projectPath?: string;
  width: number;
  height: number;
  palette: Palette;
  theme: ThemeName;
  paused: boolean;
  children: ReactNode;
  updateNotice?: string;
  onUpdate?: () => void;
  onSettings?: () => void;
  onModels?: () => void;
  onSessions?: () => void;
  onProjects?: () => void;
}) {
  const fullLogo = width >= LOGO_WIDTH + 4 && height >= 18;
  const sceneWidth = Math.min(220, width);
  const sceneHeight = Math.min(62, Math.max(1, height - 2));
  const { setWordmark, backdrop, content, showBackdrop } = useHomeScene({
    width: sceneWidth,
    height: sceneHeight,
    palette,
    theme,
    paused,
  });
  const contentWidth = Math.max(1, Math.min(86, width - (width >= 40 ? 4 : 0)));
  const version = `ChiselCode ${VERSION}`;
  const showVersion = width >= 50;
  const projectWidth = Math.max(
    1,
    width - 2 - (showVersion ? version.length + 2 : 0),
  );
  return (
    <box
      id="welcome"
      width={width}
      height={height}
      flexDirection="column"
      alignItems="center"
      paddingLeft={1}
      paddingRight={1}
    >
      {fullLogo && showBackdrop && (
        <text
          id="home-backdrop"
          ref={backdrop}
          position="absolute"
          zIndex={-1}
          left={Math.floor((width - sceneWidth) / 2)}
          top={Math.floor((height - 2 - sceneHeight) / 2)}
          width={sceneWidth}
          height={sceneHeight}
          wrapMode="none"
          selectable={false}
        />
      )}
      <box flexGrow={1} minHeight={0} />
      <box
        ref={content}
        width={contentWidth}
        flexShrink={0}
        flexDirection="column"
        alignItems="center"
      >
        {palette.appearance?.logo && fullLogo ? (
          <box
            flexDirection="row"
            height={1}
            flexShrink={0}
            gap={1}
            alignItems="center"
          >
            <LogoDecoration
              animation={palette.appearance.logo}
              palette={palette}
              paused={paused}
            />
            <text fg={palette.text}>
              <strong>ChiselCode</strong>
            </text>
          </box>
        ) : null}
        <UiSurface name="HomeLogo">
          {fullLogo ? (
            <image
              id="welcome-logo"
              key="full"
              ref={setWordmark}
              width={LOGO_WIDTH}
              height={LOGO_TERM_ROWS}
              flexShrink={0}
              fit="fill"
            />
          ) : (
            <text
              id="welcome-logo"
              key="compact"
              fg={palette.text}
              height={1}
              selectable={false}
            >
              <span fg={palette.accent}>{"<i> "}</span>
              <strong>ChiselCode</strong>
            </text>
          )}
        </UiSurface>
        {palette.appearance?.logo &&
        !fullLogo &&
        width >= 26 &&
        height >= 12 ? (
          <LogoDecoration
            animation={palette.appearance.logo}
            palette={palette}
            paused={paused}
          />
        ) : (
          <box height={height >= 12 ? 1 : 0} flexShrink={0} />
        )}
        {children}
        {width >= 64 && height >= 28 && (
          <box
            height={2}
            paddingTop={1}
            flexShrink={0}
            width="100%"
            flexDirection="row"
            justifyContent="center"
            gap={2}
          >
            {onModels && (
              <DialogAction
                id="home-models"
                label="Модель /model"
                palette={{ ...palette, surface: palette.bg }}
                onSelect={onModels}
              />
            )}
            {onSessions && (
              <DialogAction
                id="home-sessions"
                label="История /resume"
                palette={{ ...palette, surface: palette.bg }}
                onSelect={onSessions}
              />
            )}
            {onSettings && (
              <DialogAction
                id="home-settings"
                label="Настройки Ctrl+,"
                palette={{ ...palette, surface: palette.bg }}
                onSelect={onSettings}
              />
            )}
          </box>
        )}
        {updateNotice && (
          // biome-ignore lint/a11y/noStaticElementInteractions: /update also opens the updater.
          <box
            id="welcome-update"
            width="100%"
            height={1}
            flexShrink={0}
            flexDirection="row"
            backgroundColor={palette.raised}
            onMouseUp={(event) => {
              if (event.button === 0) onUpdate?.();
            }}
          >
            <box width={1} height={1} backgroundColor={palette.accent} />
            <text fg={palette.accent} height={1} paddingLeft={1}>
              {terminalLine(updateNotice, Math.max(1, contentWidth - 3))}
            </text>
          </box>
        )}
      </box>
      <box flexGrow={1.3} minHeight={0} />
      {height >= 10 && (
        <UiSurface
          name="HomeHints"
          values={{ path: projectPath ?? "Проект не выбран" }}
        >
          {height >= 18 && (
            <text
              id="home-shortcuts"
              height={1}
              fg={palette.muted}
              selectable={false}
            >
              {terminalLine(
                width >= 50
                  ? "Ctrl+B панель · F7 агенты · F8 фон · F9 сервисы"
                  : width >= 35
                    ? "^B панель · F7 агенты · F8 фон · F9"
                    : "^B панель · F7/8/9",
                Math.max(1, width - 2),
              )}
            </text>
          )}
          <box
            id="home-project-status"
            height={1}
            width="100%"
            flexShrink={0}
            flexDirection="row"
            justifyContent="space-between"
            gap={2}
          >
            <box
              width={projectWidth}
              height={1}
              flexShrink={0}
              flexDirection="row"
              gap={1}
            >
              <text
                fg={palette.muted}
                height={1}
                maxWidth={Math.max(1, projectWidth - (onProjects ? 7 : 0))}
              >
                {terminalLine(
                  projectPath ?? "Проект не выбран",
                  Math.max(1, projectWidth - (onProjects ? 7 : 0)),
                )}
              </text>
              {onProjects && (
                <DialogAction
                  id="home-open-project"
                  label="/cwd"
                  tone="muted"
                  palette={{ ...palette, surface: palette.bg }}
                  onSelect={onProjects}
                />
              )}
            </box>
            {showVersion && (
              <text fg={palette.muted} height={1}>
                {version}
              </text>
            )}
          </box>
        </UiSurface>
      )}
    </box>
  );
}
