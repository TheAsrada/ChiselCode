import { NativeImage, RGBA, StyledText, type TextChunk } from "@opentui/core";
import type { BackdropPreset, BackdropStyle } from "../extension-sdk/themes.js";
import {
  isThemeName,
  type Palette,
  type ThemeName,
  themePalette,
} from "./appearance.js";
import {
  emberSparks,
  graphiteSignals,
  type HomeBackdrop,
  monochromeSolarSystem,
  obsidianWaves,
  paperInk,
  sceneNoise,
} from "./home-backdrops.js";
import { LOGO_TERM_ROWS, LOGO_WIDTH, renderLogoRows } from "./logo.js";
import { mixColor } from "./motion.js";
import { createGlow, newYear } from "./new-year.js";
import { blockRaster } from "./scene-blocks.js";
import { type ControlBounds, drawLayers } from "./scene-layers.js";
import { animationFrames, asciiTerminal } from "./theme-animation.js";

const TAU = Math.PI * 2;
const SHADES = 24;
const BRAILLE_LEFT = [1, 2, 4, 64];
const BRAILLE_RIGHT = [8, 16, 32, 128];
const LOGO_ROWS = renderLogoRows();
const STROKES = LOGO_ROWS.flatMap((line, y) =>
  [...line].flatMap((glyph, x) => (glyph === " " ? [] : [{ x, y }])),
);

type MotionProfile = {
  flow: number;
  backdrop: HomeBackdrop;
  tilt: number;
  lift: number;
  shimmer: number;
  offset?: number;
};

const PROFILES = {
  orbit: {
    flow: 0.6,
    backdrop: monochromeSolarSystem,
    tilt: 0.25,
    lift: 0.08,
    shimmer: 0.76,
  },
  waves: {
    flow: 0.86,
    backdrop: obsidianWaves,
    tilt: -0.65,
    lift: 0.2,
    shimmer: 0.93,
  },
  signals: {
    flow: 1.16,
    backdrop: graphiteSignals,
    tilt: 0.95,
    lift: 0.03,
    shimmer: 1.2,
  },
  sparks: {
    flow: 0.93,
    backdrop: emberSparks,
    tilt: -0.95,
    lift: 0.6,
    shimmer: 1.05,
  },
  ink: {
    flow: 0.47,
    backdrop: paperInk,
    tilt: 0.55,
    lift: 0.12,
    shimmer: 0.64,
  },
  "new-year": {
    flow: 1,
    backdrop: newYear,
    tilt: -0.5,
    lift: -0.2,
    shimmer: 0.62,
  },
} satisfies Record<BackdropPreset, MotionProfile>;

function profileFor(theme: ThemeName, preset?: BackdropPreset): MotionProfile {
  if (isThemeName(theme)) return PROFILES[preset ?? "orbit"];
  let hash = 0;
  for (const glyph of theme) hash = Math.imul(hash, 31) + glyph.charCodeAt(0);
  const fraction = (shift: number) => ((hash >>> shift) & 255) / 255;
  // Keep the original ID-to-effect mapping stable when adding opt-in presets.
  const effects = [
    PROFILES.orbit,
    PROFILES.waves,
    PROFILES.signals,
    PROFILES.sparks,
    PROFILES.ink,
  ];
  return {
    flow: 0.55 + fraction(0) * 0.65,
    backdrop: (preset
      ? PROFILES[preset]
      : (effects[(hash >>> 0) % effects.length] ?? PROFILES.waves)
    ).backdrop,
    offset: fraction(8) * 6,
    tilt: fraction(16) * 1.8 - 0.9,
    lift: 0.08 + fraction(24) * 0.45,
    shimmer: 0.65 + fraction(12) * 0.55,
  };
}

function ramp(from: string, to: string) {
  return Array.from({ length: SHADES + 1 }, (_, shade) =>
    RGBA.fromHex(mixColor(from, to, shade / SHADES)),
  );
}

/** Cache the gradient and its intensity levels once. Each frame only looks up colors. */
function backdropInk(
  width: number,
  bg: string,
  accent: string,
  style: BackdropStyle | undefined,
  framed: boolean,
) {
  const colors = style?.colors ?? [accent];
  const brightness = style?.brightness ?? (framed ? 13 / SHADES : 1);
  const first = colors[0] ?? accent;
  const levels = (color: string) => ramp(bg, mixColor(bg, color, brightness));
  const base = levels(first);
  if (colors.length < 2) {
    const solid = (_column: number, shade = SHADES) => base[shade];
    return () => solid;
  }

  // Include each stop exactly, with at most 71 precomputed ramps for eight colors.
  const segments = colors.length - 1;
  const perSegment = Math.ceil(64 / segments);
  const steps = segments * perSegment;
  const scale = [base];
  for (let step = 1; step <= steps; step++) {
    const i = Math.floor((step - 1) / perSegment);
    const t = (step - i * perSegment) / perSegment;
    scale.push(levels(mixColor(colors[i] ?? first, colors[i + 1] ?? first, t)));
  }
  const cycleMs = style?.cycleMs;
  const gradient = (shift: number) => {
    const inks = Array.from({ length: width }, (_, x) => {
      // Mirror at the ends so the last stop never jumps to the first.
      const position = x / Math.max(1, width - 1) + shift;
      const t = 1 - Math.abs(1 - (position % 2));
      return scale[Math.round(steps * t)];
    });
    return (x: number, shade = SHADES) => (inks[x] ?? base)[shade];
  };
  if (cycleMs)
    return (seconds: number) =>
      gradient(2 * (((seconds * 1000) / cycleMs) % 1));
  const still = gradient(0);
  return () => still;
}

function append(chunks: TextChunk[], text: string, fg?: RGBA, bg?: RGBA) {
  const previous = chunks.at(-1);
  if (previous && previous.fg === fg && previous.bg === bg)
    previous.text += text;
  else chunks.push({ __isChunk: true, text, fg, bg });
}

export function createHomeScene(
  width: number,
  height: number,
  palette: Pick<Palette, "bg" | "accent" | "text" | "appearance">,
  theme: ThemeName,
  overrides?: Readonly<Record<string, string>>,
) {
  const backdrop =
    palette.appearance?.backdrop ??
    (isThemeName(theme) ? themePalette(theme).appearance.backdrop : undefined);
  const style = typeof backdrop === "object" ? backdrop : undefined;
  const custom = style && "frames" in style ? style : undefined;
  const layers = style && "layers" in style ? style : undefined;
  const ascii = asciiTerminal();
  const blocks =
    layers?.raster === "blocks"
      ? blockRaster(width, height, palette.bg)
      : undefined;
  const colorFrames = custom?.colorFrames?.map((mask) => mask.split("\n"));
  const objectInk = new Map<string, RGBA[]>();
  const register = (name: string, color: string) => {
    const brightness = style?.brightness ?? (custom ? 13 / SHADES : 1);
    objectInk.set(
      name,
      ramp(palette.bg, mixColor(palette.bg, color, brightness)),
    );
  };
  for (const [name, color] of Object.entries(style?.objectColors ?? {}))
    register(name, color);
  for (const [name, color] of Object.entries(overrides ?? {}))
    register(name, color);
  for (const layer of layers?.layers ?? [])
    for (const shape of layer.shapes)
      if (shape.color?.startsWith("#") && !objectInk.has(shape.color))
        register(shape.color, shape.color);
  const preset =
    style && "preset" in style
      ? style.preset
      : typeof backdrop === "string" && backdrop !== "none"
        ? backdrop
        : undefined;
  const profile = profileFor(theme, preset);
  const glow = preset === "new-year" ? createGlow(width, height) : undefined;
  const frames =
    custom && animationFrames(custom).map((frame) => frame.split("\n"));
  const fieldInk = backdropInk(
    width,
    palette.bg,
    palette.accent,
    style,
    !!custom,
  );
  const paper = RGBA.fromHex(palette.bg).toInts();
  const baseInk = mixColor(
    palette.bg,
    mixColor(palette.accent, palette.text, 0.5),
    0.75,
  );
  const markInk = ramp(
    mixColor(palette.accent, palette.bg, 0.17),
    palette.text,
  ).map((color) => color.toInts());
  const logoInk = ramp(baseInk, palette.text).map((color) => color.toInts());
  const accentInk = RGBA.fromHex(palette.accent).toInts();
  const textInk = RGBA.fromHex(palette.text).toInts();
  const fieldWidth = width * 2;
  const fieldHeight = height * 4;
  const quiet = Array.from({ length: fieldWidth }, (_, x) => {
    const side = Math.abs((x / (fieldWidth - 1)) * 2 - 1);
    return (1 - side ** 1.35) ** 2;
  });
  const masks = new Uint8Array(width * height);
  const shades = new Uint8Array(masks.length);
  const objects = Array<string | undefined>(masks.length);
  const particles = Array.from({ length: 48 }, (_, index) => {
    const origin = STROKES[Math.floor(sceneNoise(index, 71) * STROKES.length)];
    const angle = sceneNoise(index, 91) * TAU;
    const reach = 6 + sceneNoise(index, 101) * 21;
    return {
      origin,
      dx: Math.cos(angle) * reach,
      dy: Math.sin(angle) * reach * 0.47,
      period: 2.4 + sceneNoise(index, 113) * 2.9,
      offset: sceneNoise(index, 129),
    };
  });

  function dot(x: number, y: number, shade: number, object?: string) {
    if (shade < 2 || x < 0 || y < 0 || x >= 2 * width || y >= 4 * height)
      return;
    const index = (x >> 1) + (y >> 2) * width;
    const column = x & 1 ? BRAILLE_RIGHT : BRAILLE_LEFT;
    masks[index] = (masks[index] ?? 0) | (column[y & 3] ?? 0);
    if (shade >= shades[index]!) {
      shades[index] = shade;
      objects[index] = object;
    }
  }

  return {
    wordmark(seconds: number, animated: boolean) {
      const stride = LOGO_WIDTH * 4;
      const pixels = new Uint8Array(stride * LOGO_TERM_ROWS * 2);
      const phase = seconds * profile.shimmer;
      for (const [y, row] of LOGO_ROWS.entries()) {
        for (let x = 0; x < LOGO_WIDTH; x++) {
          const glyph = row[x] ?? " ";
          let ink = x < 15 ? accentInk : textInk;
          if (animated && glyph !== " ") {
            const sweep = x * 0.079 + y * profile.tilt * 0.23;
            const crest = (0.5 + 0.5 * Math.cos(sweep - phase * 1.9)) ** 5;
            const reflection =
              (0.5 + 0.5 * Math.cos(sweep * 1.7 + phase + y * 0.25)) ** 3;
            const shine = Math.round(
              (crest * 0.77 + reflection * 0.23) * SHADES,
            );
            ink = (x < 15 ? markInk : logoInk)[shine] ?? ink;
          }
          const offset = y * 2 * stride + x * 4;
          pixels.set(glyph === "█" || glyph === "▀" ? ink : paper, offset);
          pixels.set(
            glyph === "█" || glyph === "▄" ? ink : paper,
            offset + stride,
          );
        }
      }
      return NativeImage.fromRgba(pixels, LOGO_WIDTH, LOGO_TERM_ROWS * 2);
    },
    backdrop(
      seconds: number,
      logoX: number,
      logoY: number,
      controls?: ControlBounds,
    ) {
      const gradient = fieldInk(seconds);
      const ink = (x: number, shade = SHADES, object?: string) =>
        (object && objectInk.get(object)?.[shade]) || gradient(x, shade);
      if (frames && custom) {
        const index =
          Math.floor((seconds * 1000) / custom.intervalMs) % frames.length;
        const frame = frames[index]!;
        const offset = Math.floor((width - frame[0]!.length) / 2);
        const chunks: TextChunk[] = [];
        for (let y = 0; y < Math.min(frame.length, height); y++) {
          const line = frame[y]!;
          let visible =
            offset < 0
              ? line.slice(-offset, -offset + width)
              : " ".repeat(offset) + line;
          const top = controls?.top ?? logoY;
          if (
            y >= top - 1 &&
            y < (controls?.bottom ?? logoY + LOGO_TERM_ROWS)
          ) {
            const left = Math.max(0, controls?.left ?? logoX);
            const right = Math.min(
              width,
              controls?.right ?? logoX + LOGO_WIDTH,
            );
            if (left < right && left < visible.length)
              visible =
                visible.slice(0, left) +
                " ".repeat(right - left) +
                visible.slice(right);
          }
          if (y) append(chunks, "\n");
          if (!colorFrames && (custom.colors?.length ?? 0) < 2) {
            append(chunks, visible, ink(0));
          } else {
            for (let x = 0; x < visible.length; x++) {
              const glyph = visible.charAt(x);
              append(
                chunks,
                glyph,
                glyph === " "
                  ? undefined
                  : ink(
                      x,
                      SHADES,
                      (colorFrames?.[index] ?? colorFrames?.[0])?.[y]?.[
                        x - offset
                      ],
                    ),
              );
            }
          }
        }
        return new StyledText(chunks);
      }
      masks.fill(0);
      shades.fill(0);
      glow?.levels.fill(0);
      const time = seconds * profile.flow + (profile.offset ?? 0);
      const centerY = (logoY + LOGO_TERM_ROWS * 0.5) * 4;
      const plot = (x: number, y: number, shade: number, object: string) => {
        if (
          controls &&
          x >= controls.left * 2 &&
          x < controls.right * 2 &&
          y >= (logoY + LOGO_TERM_ROWS) * 4 &&
          y < controls.bottom * 4
        )
          return;
        dot(x, y, shade, object);
      };
      const bounds = {
        left: Math.max(0, Math.min(width, controls?.left ?? logoX)) * 2,
        right:
          Math.max(0, Math.min(width, controls?.right ?? logoX + LOGO_WIDTH)) *
          2,
        top: Math.max(0, Math.min(height, (controls?.top ?? logoY) - 1)) * 4,
        bottom:
          Math.max(
            0,
            Math.min(height, controls?.bottom ?? logoY + LOGO_TERM_ROWS),
          ) * 4,
      };
      const outside = (x: number, y: number) =>
        x < bounds.left ||
        x >= bounds.right ||
        y < bounds.top ||
        y >= bounds.bottom;
      if (!layers || preset)
        profile.backdrop(
          {
            width: fieldWidth,
            height: fieldHeight,
            logoY: centerY,
            time,
            controls: bounds,
            illuminate: glow?.illuminate,
          },
          (px, py, strength, object) => {
            const x = Math.round(px);
            const y = Math.round(py);
            if (
              x >= logoX * 2 &&
              x < (logoX + LOGO_WIDTH) * 2 &&
              y >= logoY * 4 - 2 &&
              y < (logoY + LOGO_TERM_ROWS) * 4 + 2
            )
              return;
            if (preset === "new-year") {
              if (outside(x, y)) dot(x, y, Math.round(strength), object);
              return;
            }
            const fade = Math.max(
              0,
              Math.min(
                1,
                x / 10,
                (fieldWidth - x) / 10,
                y / 12,
                (fieldHeight - y) / 16,
              ),
            );
            const foreground =
              1 - (quiet[x] ?? 0) * (y >= centerY - 12 ? 0.86 : 0.42);
            plot(x, y, Math.round(fade * foreground * strength), object);
          },
        );
      if (!layers || preset)
        for (const { origin, dx, dy, period, offset } of particles) {
          if (!origin) continue;
          const age = (time / period + offset) % 1;
          const drift = age * (2 - age);
          const x = (logoX + origin.x + 0.5 + dx * drift) * 2;
          const y =
            (logoY +
              origin.y +
              0.5 +
              dy * drift -
              profile.lift * 10 * age ** 2) *
            4;
          const shade = Math.round(
            Math.sin(Math.PI * age) ** 1.5 * (1 - age * 0.5) * 22,
          );
          plot(Math.floor(x), Math.floor(y), shade, "dust");
        }
      if (layers) {
        blocks?.clear();
        const rgb = new Map<RGBA, number>();
        drawLayers(
          layers.layers,
          seconds,
          fieldWidth,
          fieldHeight,
          bounds,
          (x, y, alpha, object) => {
            if (!blocks) return dot(x, y, Math.round(alpha * SHADES), object);
            const paint = ink(x >> 1, SHADES, object)!;
            let value = rgb.get(paint);
            if (value === undefined) {
              const [r, g, b] = paint.toInts();
              value = (r << 16) | (g << 8) | b;
              rgb.set(paint, value);
            }
            blocks.plot(x, y, alpha, value);
          },
        );
      }
      const chunks: TextChunk[] = [];
      for (let row = 0; row < height; row++) {
        if (row) append(chunks, "\n");
        const start = row * width;
        for (let col = 0; col < width; col++) {
          const index = start + col;
          const cell = blocks?.cell(col, row, ascii);
          if (cell) {
            append(chunks, cell.glyph, cell.fg, cell.bg);
            continue;
          }
          const mask = masks[index] ?? 0;
          const object = objects[index];
          const shade = shades[index] ?? 0;
          const light = glow?.levels[index];
          append(
            chunks,
            mask
              ? layers && ascii
                ? shade > 12
                  ? "*"
                  : "."
                : String.fromCharCode(0x2800 + mask)
              : " ",
            mask ? ink(col, shade, object) : undefined,
            light && outside(col * 2, row * 4)
              ? ink(col, light, glow?.names[index])
              : undefined,
          );
        }
      }
      return new StyledText(chunks);
    },
  };
}
