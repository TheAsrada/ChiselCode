import { isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import type { CapturedFrame } from "@opentui/core";
import { encodedRgb } from "../media/png.js";
import font from "./preview-font.json.gz" with { type: "file" };

/** RGB PNG from the actual OpenTUI spans. No terminal, display server or host fonts required. */
export async function framePng(frame: CapturedFrame) {
  const path = isAbsolute(font)
    ? font
    : fileURLToPath(new URL(font, import.meta.url));
  const { glyphs } = JSON.parse(
    gunzipSync(await Bun.file(path).bytes()).toString(),
  ) as { glyphs: Record<string, string> };
  const width = frame.cols * 8,
    height = frame.rows * 16,
    stride = 1 + 3 * width;
  const bytes = Buffer.alloc(height * stride);
  const quadrants = " ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█";
  const masks = new Map<string, Buffer>();
  for (const [row, line] of frame.lines.entries()) {
    let left = 0;
    for (const span of line.spans) {
      const fg = span.fg.toInts(),
        bg = span.bg.toInts();
      let column = left;
      for (const char of span.text) {
        let mask = masks.get(char);
        if (!mask) {
          mask = Buffer.from(glyphs[char] ?? glyphs["?"]!, "base64");
          masks.set(char, mask);
        }
        const bits = quadrants.indexOf(char);
        for (let y = 0; y < 16; y++) {
          let index = (row * 16 + y) * stride + 1 + column * 24;
          for (let x = 0; x < 8; x++) {
            const light =
              bits < 0
                ? mask[y * 8 + x]! / 255
                : (bits >> ((y >= 8 ? 2 : 0) + (x >= 4 ? 1 : 0))) & 1;
            for (let c = 0; c < 3; c++)
              bytes[index++] = Math.round(
                bg[c]! * (1 - light) + fg[c]! * light,
              );
          }
        }
        column++;
      }
      left += span.width;
    }
  }
  return encodedRgb(width, height, bytes);
}
