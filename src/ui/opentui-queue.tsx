/** @jsxImportSource @opentui/react */

import { useState } from "react";
import { AGENT_MODE_LABELS } from "../runtime/agent-mode.js";
import { APPROVAL_MODE_LABELS } from "../security/approval-mode.js";
import type { Palette } from "./appearance.js";
import { DialogAction, dialogLayout, OpenTuiDialog } from "./opentui-dialog.js";
import { capturedInputOwner, useUiKeyboard } from "./overlay-input.js";
import { terminalLine } from "./terminal-text.js";
import type { PendingTabOperation } from "./tui-tab-execution.js";

function queuedText(item: PendingTabOperation): string {
  return item.input || "Фото";
}

export function QueueSummary({
  items,
  palette,
  width,
  onOpen,
}: {
  items: readonly PendingTabOperation[];
  palette: Palette;
  width: number;
  onOpen(): void;
}) {
  const first = items[0];
  if (!first) return null;
  return (
    <box flexDirection="row" height={1} flexShrink={0} alignItems="center">
      <DialogAction
        id="chat-queue-open"
        label={`Очередь · ${items.length}`}
        palette={palette}
        tone="accent"
        onSelect={onOpen}
      />
      {width >= 40 && (
        <text fg={palette.muted} height={1} flexGrow={1} minWidth={0} truncate>
          {terminalLine(queuedText(first), width - 16)}
        </text>
      )}
    </box>
  );
}

export function OpenTuiQueue({
  items,
  width,
  height,
  palette,
  onRemove,
  onClose,
}: {
  items: readonly PendingTabOperation[];
  width: number;
  height: number;
  palette: Palette;
  onRemove(item: PendingTabOperation): void;
  onClose(): void;
}) {
  const maxHeight = Math.max(8, Math.min(18, items.length + 5));
  const maxWidth = 72;
  const { innerWidth, popupHeight, tiny, roomy } = dialogLayout(
    width,
    height,
    maxHeight,
    maxWidth,
  );
  const [selectedId, setSelectedId] = useState(items[0]?.queueId);
  const selectedIndex = Math.max(
    0,
    items.findIndex((item) => item.queueId === selectedId),
  );
  const selectedItem = items[selectedIndex];
  const visibleRows = Math.max(1, popupHeight - (tiny ? 4 : roomy ? 7 : 6));
  const firstRow = Math.max(0, selectedIndex - visibleRows + 1);
  const removeSelected = () => {
    if (!selectedItem) return;
    setSelectedId(
      (items[selectedIndex + 1] ?? items[selectedIndex - 1])?.queueId,
    );
    onRemove(selectedItem);
  };
  useUiKeyboard((key) => {
    if (capturedInputOwner(key) !== "queue") return;
    if (
      key.name === "escape" ||
      ((key.meta || key.option) && key.name === "q")
    ) {
      key.preventDefault();
      key.stopPropagation();
      onClose();
    } else if (key.name === "delete" && selectedItem) {
      key.preventDefault();
      key.stopPropagation();
      if (!key.repeated) removeSelected();
    } else if (key.name === "up" || key.name === "down") {
      key.preventDefault();
      key.stopPropagation();
      const direction = key.name === "up" ? -1 : 1;
      const next = Math.max(
        0,
        Math.min(items.length - 1, selectedIndex + direction),
      );
      setSelectedId(items[next]?.queueId);
    }
  });
  return (
    <OpenTuiDialog
      id="chat-queue"
      width={width}
      height={height}
      maxHeight={maxHeight}
      maxWidth={maxWidth}
      palette={palette}
      onClose={onClose}
    >
      <text height={1} flexShrink={0} fg={palette.text}>
        <strong>{`Очередь · ${items.length}`}</strong>
      </text>
      <box flexDirection="column" flexGrow={1} minHeight={0} overflow="hidden">
        {items.length ? (
          items
            .slice(firstRow, firstRow + visibleRows)
            .map((item, index) => (
              <DialogAction
                key={item.queueId}
                id={`chat-queue-item-${item.queueId}`}
                active={item === selectedItem}
                label={terminalLine(
                  `${firstRow + index + 1}. ${queuedText(item)}`,
                  innerWidth - 2,
                )}
                onSelect={() => setSelectedId(item.queueId)}
                palette={palette}
              />
            ))
        ) : (
          <text fg={palette.muted}>Очередь пуста</text>
        )}
      </box>
      {selectedItem && (
        <>
          <text height={1} flexShrink={0} fg={palette.muted}>
            {terminalLine(
              [
                AGENT_MODE_LABELS[selectedItem.mode],
                APPROVAL_MODE_LABELS[selectedItem.approvalMode],
                selectedItem.modelOptions.model,
              ]
                .filter(Boolean)
                .join(" · "),
              innerWidth,
            )}
          </text>
          <box height={1} flexShrink={0} flexDirection="row">
            <DialogAction
              id="chat-queue-remove"
              label="Снять"
              onSelect={removeSelected}
              palette={palette}
            />
            <DialogAction
              id="chat-queue-close"
              label="Закрыть"
              onSelect={onClose}
              palette={palette}
            />
          </box>
        </>
      )}
    </OpenTuiDialog>
  );
}
