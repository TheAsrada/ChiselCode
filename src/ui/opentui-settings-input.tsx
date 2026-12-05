/** @jsxImportSource @opentui/react */

import type { InputRenderable } from "@opentui/core";
import { usePaste } from "@opentui/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import stringWidth from "string-width";
import type { Palette } from "./appearance.js";
import { DialogAction } from "./opentui-dialog.js";
import { useUiKeyboard } from "./overlay-input.js";
import { isCtrlC } from "./terminal-keys.js";
import { clipText, terminalSlice } from "./terminal-text.js";

export const cleanSettingsInput = (value: string) =>
  clipText(
    [...value]
      .filter((char) => {
        const code = char.codePointAt(0) ?? 0;
        return (
          code >= 32 &&
          (code < 127 || code > 159) &&
          !(code >= 0xd800 && code <= 0xdfff)
        );
      })
      .join(""),
    4096,
  );

/** Keep the native buffer masked except during an explicit reveal. */
export function SettingsSecretInput({
  value,
  onChange,
  onSubmit,
  palette,
  active = true,
  visibilityFocused = false,
  compact = false,
  onFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  palette: Palette;
  active?: boolean;
  visibilityFocused?: boolean;
  compact?: boolean;
  onFocus?: () => void;
}) {
  const input = useRef<InputRenderable>(null);
  const secret = useRef(value);
  secret.current = value;
  const [revealed, setRevealed] = useState(false);
  const groupFocused = active || visibilityFocused;
  const visible = groupFocused && revealed;
  const nativeVisible = useRef(false);
  const characterAt = (offset: number, text: string) =>
    nativeVisible.current && offset > 0
      ? [...terminalSlice(text, 0, offset)].length
      : offset;
  const undo = useRef<Array<{ value: string; cursor: number }>>([]);
  const redo = useRef<Array<{ value: string; cursor: number }>>([]);
  const snapshot = () => ({
    value: secret.current,
    cursor: input.current
      ? characterAt(input.current.cursorOffset, secret.current)
      : [...secret.current].length,
  });
  const display = (editor: InputRenderable, text: string, cursor: number) => {
    editor.clearSelection();
    editor.value = visible ? text : "*".repeat([...text].length);
    nativeVisible.current = visible;
    editor.cursorOffset = visible
      ? stringWidth([...text].slice(0, cursor).join(""))
      : cursor;
  };
  const selectedCharacters = () => {
    const selection = input.current?.getSelection();
    if (!selection) return;
    return {
      start: characterAt(selection.start, secret.current),
      end: characterAt(selection.end, secret.current),
    };
  };
  const update = (next: string, cursor: number, remember = true) => {
    if (remember) {
      undo.current.push(snapshot());
      if (undo.current.length > 100) undo.current.shift();
      redo.current = [];
    }
    secret.current = next;
    if (input.current) display(input.current, next, cursor);
    onChange(next);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: Synchronize only when the displayed value or visibility changes.
  useLayoutEffect(() => {
    const editor = input.current;
    if (!editor) return;
    if (
      nativeVisible.current !== visible ||
      editor.value !== (visible ? value : "*".repeat([...value].length))
    ) {
      const cursor = characterAt(
        editor.cursorOffset,
        nativeVisible.current ? editor.value : value,
      );
      display(editor, value, Math.min(cursor, [...value].length));
    }
  }, [value, visible]);
  useEffect(() => {
    if (!groupFocused) setRevealed(false);
  }, [groupFocused]);
  const insert = (text: string) => {
    const chars = [...secret.current];
    const selection = selectedCharacters();
    const cursor = selection?.start ?? snapshot().cursor;
    if (selection)
      chars.splice(selection.start, selection.end - selection.start);
    const added = [...cleanSettingsInput(text)].slice(0, 4096 - chars.length);
    chars.splice(cursor, 0, ...added);
    update(chars.join(""), cursor + added.length);
  };
  usePaste((event) => {
    if (!active) return;
    event.preventDefault();
    insert(new TextDecoder().decode(event.bytes));
  });
  useUiKeyboard((key) => {
    if (key.defaultPrevented) return;
    if (
      visibilityFocused &&
      !key.ctrl &&
      !key.meta &&
      !key.option &&
      (key.name === "return" || key.name === "space")
    ) {
      key.preventDefault();
      if (!key.repeated) setRevealed((current) => !current);
      return;
    }
    if (!active) return;
    if (isCtrlC(key)) return;
    const chars = [...secret.current];
    const cursor = snapshot().cursor;
    if (key.ctrl && (key.name === "z" || key.name === "y")) {
      key.preventDefault();
      const forward = key.name === "y" || key.shift;
      const from = forward ? redo : undo;
      const to = forward ? undo : redo;
      const previous = from.current.pop();
      if (previous) {
        to.current.push(snapshot());
        update(previous.value, previous.cursor, false);
      }
    } else if (
      key.name === "backspace" ||
      key.name === "delete" ||
      (key.ctrl && (key.name === "h" || key.name === "d" || key.name === "w"))
    ) {
      key.preventDefault();
      const selection = selectedCharacters();
      if (selection) {
        chars.splice(selection.start, selection.end - selection.start);
        update(chars.join(""), selection.start);
        return;
      }
      const backward =
        key.name === "backspace" || key.name === "h" || key.name === "w";
      if (
        key.meta ||
        (key.ctrl &&
          (key.name === "backspace" ||
            key.name === "delete" ||
            key.name === "w"))
      ) {
        const at = backward
          ? [
              ...chars
                .slice(0, cursor)
                .join("")
                .replace(/\s*\S+\s*$/, ""),
            ].length
          : cursor;
        const end = backward
          ? cursor
          : cursor +
            [
              ...(chars
                .slice(cursor)
                .join("")
                .match(/^\s*\S+\s*/)?.[0] ?? ""),
            ].length;
        chars.splice(at, end - at);
        update(chars.join(""), at);
        return;
      }
      const at = backward ? cursor - 1 : cursor;
      if (at >= 0 && at < chars.length) {
        chars.splice(at, 1);
        update(chars.join(""), backward ? Math.max(0, cursor - 1) : cursor);
      }
    } else if (key.ctrl && key.name === "u") {
      key.preventDefault();
      update(chars.slice(cursor).join(""), 0);
    } else if (key.ctrl && key.name === "k") {
      key.preventDefault();
      update(chars.slice(0, cursor).join(""), cursor);
    } else if (
      !key.ctrl &&
      !key.meta &&
      [...key.sequence].length === 1 &&
      cleanSettingsInput(key.sequence)
    ) {
      key.preventDefault();
      insert(key.sequence);
    }
  });
  return (
    <box flexDirection="row" height={1} width="100%">
      <input
        id="settings-secret"
        ref={input}
        flexGrow={1}
        minWidth={1}
        maxLength={8192}
        focused={active}
        placeholder="Вставьте API-ключ..."
        backgroundColor={palette.raised}
        focusedBackgroundColor={palette.raised}
        textColor={palette.text}
        focusedTextColor={palette.text}
        placeholderColor={palette.muted}
        onMouseDown={onFocus}
        onSubmit={() => {
          setRevealed(false);
          onSubmit(secret.current);
        }}
      />
      <DialogAction
        id="settings-secret-visibility"
        label={`[${visibilityFocused ? "› " : ""}${visible ? "‹─›" : "‹●›"}${compact ? "" : visible ? " Скрыть" : " Показать"}]`}
        active={visibilityFocused}
        palette={palette}
        onSelect={() => {
          onFocus?.();
          setRevealed((current) => !current);
        }}
      />
    </box>
  );
}
