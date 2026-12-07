import type { KeyEvent } from "@opentui/core";

/** Match Ctrl+C through Kitty's base layout too; callers own other modifiers. */
export function isCtrlC(key: KeyEvent): boolean {
  return key.ctrl && matchesLetter(key, "c");
}

export function isCtrlB(key: KeyEvent): boolean {
  return (
    key.ctrl &&
    !key.shift &&
    !key.meta &&
    !key.option &&
    !key.super &&
    !key.hyper &&
    (key.name === "B" || matchesLetter(key, "b"))
  );
}

function matchesLetter(key: KeyEvent, letter: string): boolean {
  // Non-Latin layouts report the physical key position separately. ASCII layouts
  // keep their typed identity (e.g. Dvorak Ctrl+J must remain Ctrl+J).
  return (
    key.name === letter ||
    ((key.baseCode === letter.codePointAt(0) ||
      key.baseCode === letter.toUpperCase().codePointAt(0)) &&
      [...key.name].length === 1 &&
      (key.name.codePointAt(0) ?? 0) > 127)
  );
}
