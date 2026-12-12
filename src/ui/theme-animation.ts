import type { ThemeAnimation } from "../extension-sdk/themes.js";

export function asciiTerminal() {
  const locale = process.env.LC_ALL || process.env.LC_CTYPE || process.env.LANG;
  return process.env.TERM === "dumb" || locale === "C" || locale === "POSIX";
}

export function animationFrames(
  animation: Pick<ThemeAnimation, "frames" | "ascii">,
  ascii = asciiTerminal(),
) {
  return ascii ? animation.ascii : animation.frames;
}
