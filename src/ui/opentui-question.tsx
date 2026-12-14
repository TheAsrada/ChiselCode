/** @jsxImportSource @opentui/react */
import type { InputRenderable, ScrollBoxRenderable } from "@opentui/core";
import { useRef, useState } from "react";
import type { QuestionRequest } from "../tools/ask-user.js";
import type { Palette } from "./appearance.js";
import { dialogLayout, OpenTuiDialog } from "./opentui-dialog.js";
import { capturedInputOwner, useUiKeyboard } from "./overlay-input.js";
import { TerminalScrollbox } from "./terminal-decoration.js";
import { isCtrlC } from "./terminal-keys.js";
import { terminalLine } from "./terminal-text.js";

// Keep edits with the addressed request when switching tabs, never with the active screen.
const drafts = new WeakMap<QuestionRequest, { index: number; text: string }>();
export function OpenTuiQuestion({
  request,
  width,
  height,
  palette,
  onAnswer,
}: {
  request: QuestionRequest;
  width: number;
  height: number;
  palette: Palette;
  onAnswer(value: string | null): void;
}) {
  const { question: q, owner } = request;
  const draft = drafts.get(request) ?? {
    index: (q.recommended ?? 1) - 1,
    text: "",
  };
  const [index, select] = useState(draft.index);
  const [custom, setCustom] = useState(!!draft.text.trim());
  const input = useRef<InputRenderable>(null);
  const body = useRef<ScrollBoxRenderable>(null);
  const choose = (i: number) => {
    if (input.current) input.current.value = "";
    drafts.set(request, { index: i, text: "" });
    setCustom(false);
    select(i);
  };
  const maxHeight = 8 + q.options.length;
  const { innerWidth } = dialogLayout(width, height, maxHeight, 78);
  useUiKeyboard((key) => {
    if (capturedInputOwner(key) !== "question") return;
    if (isCtrlC(key) || key.name === "escape") {
      key.preventDefault();
      key.stopPropagation();
      onAnswer(null);
      return;
    }
    if (key.ctrl || key.meta || key.option) return;
    if (key.name === "pageup" || key.name === "pagedown") {
      key.preventDefault();
      body.current?.scrollBy(
        (key.name === "pageup" ? -1 : 1) *
          Math.max(1, (body.current?.viewport.height ?? 2) - 1),
      );
    }
    if (key.name === "up" || key.name === "down") {
      key.preventDefault();
      key.stopPropagation();
      choose(
        (index + (key.name === "up" ? -1 : 1) + q.options.length) %
          q.options.length,
      );
    }
    if (key.name === "return" || key.name === "enter") {
      key.preventDefault();
      key.stopPropagation();
      const answer = input.current?.value.trim() || q.options[index];
      if (!key.repeated && answer) onAnswer(answer);
    }
  });
  return (
    <OpenTuiDialog
      id="question"
      width={width}
      height={height}
      maxHeight={maxHeight}
      maxWidth={78}
      palette={palette}
      onClose={() => onAnswer(null)}
    >
      <text height={1} fg={palette.accent}>
        <strong>
          {terminalLine(
            owner?.childId
              ? `Вопрос · ${owner.label ?? "Помощник"}`
              : "Уточнение · без выдачи прав",
            innerWidth,
          )}
        </strong>
      </text>
      <TerminalScrollbox ref={body} flexGrow={1} minHeight={0}>
        <text fg={palette.text} wrapMode="word">
          {q.question}
        </text>
        {q.options.map((option, i) => (
          // biome-ignore lint/a11y/noStaticElementInteractions: Arrow keys select the same choice.
          <text
            key={option}
            fg={!custom && i === index ? palette.accent : palette.text}
            wrapMode="word"
            onMouseDown={(event) => {
              if (event.button === 0) {
                choose(i);
                input.current?.focus();
              }
            }}
          >
            {`${!custom && i === index ? "›" : " "} ${i + 1}. ${option}${q.recommended === i + 1 ? " · рекомендуется" : ""}`}
          </text>
        ))}
      </TerminalScrollbox>
      <input
        id="question-answer"
        ref={input}
        focused
        maxLength={2048}
        placeholder="Свой ответ…"
        value={draft.text}
        onInput={(text) => {
          drafts.set(request, { index, text });
          setCustom(!!text.trim());
        }}
        textColor={palette.text}
        focusedTextColor={palette.text}
        focusedBackgroundColor={palette.bg}
      />
      <text height={1} fg={palette.muted}>
        {terminalLine(
          innerWidth < 42
            ? "↑↓ выбор  Enter OK  Esc стоп"
            : "↑↓ выбор  Enter ответить  Esc стоп  PgUp/PgDn прокрутка",
          innerWidth,
        )}
      </text>
    </OpenTuiDialog>
  );
}
