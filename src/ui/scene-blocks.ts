import { RGBA } from "@opentui/core";

/** Two samples per quadrant. Blend glows before averaging to keep edges and small lights stable. */
export function blockRaster(width: number, height: number, background: string) {
  const pitch = width * 2;
  const samples = new Uint32Array(pitch * height * 4);
  const bg = Number.parseInt(background.slice(1), 16);
  const colors = new Map<number, RGBA>();
  const channel = (a: number, b: number, t: number) =>
    Math.round((a & 255) * (1 - t) + (b & 255) * t);
  const color = (rgb: number) => {
    let ink = colors.get(rgb);
    if (!ink) {
      ink = RGBA.fromInts(rgb >>> 16, (rgb >> 8) & 255, rgb & 255);
      if (colors.size < 4096) colors.set(rgb, ink);
    }
    return ink;
  };
  // Choose the closest pair of terminal colors for the four quadrants.
  // Maximize between-group variance over the seven possible partitions.
  const glyphs = [" ", "▘", "▝", "▀", "▖", "▌", "▞", "▛"];
  const mean = (a: number, b: number) => (a & b) + (((a ^ b) & 0xfefefe) >>> 1);
  const component = (
    a: number,
    b: number,
    c: number,
    d: number,
    mask: number,
    count: number,
    shift: number,
  ) => {
    const part =
      (mask & 1 ? (a >> shift) & 255 : 0) +
      (mask & 2 ? (b >> shift) & 255 : 0) +
      (mask & 4 ? (c >> shift) & 255 : 0);
    const total =
      ((a >> shift) & 255) +
      ((b >> shift) & 255) +
      ((c >> shift) & 255) +
      ((d >> shift) & 255);
    return 4 * part - count * total;
  };
  const average = (
    a: number,
    b: number,
    c: number,
    d: number,
    mask: number,
    count: number,
  ) => {
    const channel = (shift: number) =>
      Math.round(
        ((mask & 1 ? (a >> shift) & 255 : 0) +
          (mask & 2 ? (b >> shift) & 255 : 0) +
          (mask & 4 ? (c >> shift) & 255 : 0) +
          (mask & 8 ? (d >> shift) & 255 : 0)) /
          count,
      );
    return (channel(16) << 16) | (channel(8) << 8) | channel(0);
  };
  return {
    clear() {
      if (colors.size >= 4096) colors.clear();
      samples.fill(bg);
    },
    plot(x: number, y: number, alpha: number, rgb: number) {
      const offset = y * pitch + x;
      const under = samples[offset]!;
      samples[offset] =
        alpha >= 1
          ? rgb
          : (channel(under >> 16, rgb >> 16, alpha) << 16) |
            (channel(under >> 8, rgb >> 8, alpha) << 8) |
            channel(under, rgb, alpha);
    },
    cell(x: number, y: number, ascii: boolean) {
      const offset = y * 4 * pitch + x * 2;
      const a = mean(samples[offset]!, samples[offset + pitch]!);
      const b = mean(samples[offset + 1]!, samples[offset + pitch + 1]!);
      const bottom = offset + pitch * 2;
      const c = mean(samples[bottom]!, samples[bottom + pitch]!);
      const d = mean(samples[bottom + 1]!, samples[bottom + pitch + 1]!);
      if (a === bg && b === bg && c === bg && d === bg) return;
      if (ascii) {
        // Keep a recognizable silhouette even without quadrant glyphs or true color.
        const contrast = (rgb: number) =>
          Math.max(
            Math.abs((rgb >>> 16) - (bg >>> 16)),
            Math.abs(((rgb >> 8) & 255) - ((bg >> 8) & 255)),
            Math.abs((rgb & 255) - (bg & 255)),
          );
        let ink = a,
          peak = contrast(a),
          sum = peak;
        for (const candidate of [b, c, d]) {
          const delta = contrast(candidate);
          sum += delta;
          if (delta > peak) {
            peak = delta;
            ink = candidate;
          }
        }
        const shades = ".:-=+*#%@";
        return {
          glyph:
            shades[
              Math.min(
                shades.length - 1,
                Math.floor(Math.sqrt(sum / 1020) * shades.length),
              )
            ]!,
          fg: color(ink),
          bg: undefined,
        };
      }
      if (a === b && c === d) return { glyph: "▀", fg: color(a), bg: color(c) };
      let score = -1,
        best = 3,
        size = 2;
      for (let mask = 1; mask <= 7; mask++) {
        const count = (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
        const delta =
          (component(a, b, c, d, mask, count, 16) ** 2 +
            component(a, b, c, d, mask, count, 8) ** 2 +
            component(a, b, c, d, mask, count, 0) ** 2) /
          (count * (4 - count));
        if (delta > score) {
          score = delta;
          best = mask;
          size = count;
        }
      }
      return {
        glyph: glyphs[best]!,
        fg: color(average(a, b, c, d, best, size)),
        bg: color(average(a, b, c, d, 15 - best, 4 - size)),
      };
    },
  };
}
