import stringWidth from "string-width";
import { z } from "zod";
import { frozenClone } from "../extensions/lifecycle.js";
import { SecretRedactor } from "../security/redaction.js";
import {
  BACKDROP_PRESETS,
  THEME_TOKENS,
  type ThemeContribution,
} from "./contracts.js";
import {
  DEFAULT_THEME,
  type Palette,
  THEME_NAMES,
  type ThemeName,
  themePalette,
} from "./palettes.js";

import {
  rgb as color,
  objectColors,
  sceneLayers,
  validateLayers,
} from "./scene-schema.js";

const plain = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .refine((value) => !/[\p{Cc}\p{Cf}]/u.test(value));
const ink = z.enum(["text", "muted", "accent", "green", "red", "yellow"]);
const intervalMs = z.number().int().min(80).max(5000);
const grids = z
  .array(
    z
      .string()
      .min(1)
      .max(221 * 62 - 1),
  )
  .min(1)
  .max(32);
const preset = z.enum(BACKDROP_PRESETS);
const backdropStyle = {
  objectColors: objectColors.optional(),
  colors: z.array(color).min(1).max(8).optional(),
  brightness: z.number().min(0).max(1).optional(),
  cycleMs: z.number().int().min(1000).max(120000).optional(),
};
const backdropFrames = z
  .strictObject({
    frames: grids,
    ascii: grids,
    intervalMs,
    colorFrames: grids.optional(),
    ...backdropStyle,
  })
  .refine(({ frames, ascii, colorFrames, objectColors }) => {
    if (
      colorFrames &&
      colorFrames.length !== 1 &&
      colorFrames.length !== frames.length
    )
      return false;
    if (frames.length !== ascii.length || frames.length > 32) return false;
    let bytes = 0;
    let rows = 0;
    let columns = 0;
    const checked = new Set<string>();
    for (const series of [frames, ascii, colorFrames]) {
      if (!series) continue;
      for (const frame of series) {
        bytes += Buffer.byteLength(frame);
        if (bytes > 256 * 1024) return false;
        const lines = frame.split("\n");
        rows ||= lines.length;
        columns ||= lines[0]?.length ?? 0;
        if (!columns || columns > 220 || rows > 62 || lines.length !== rows)
          return false;
        for (const line of lines) {
          if (line.length !== columns) return false;
          if (series === colorFrames) {
            for (const key of line)
              if (key !== " " && !Object.hasOwn(objectColors ?? {}, key))
                return false;
            continue;
          }
          if (series === ascii) {
            if (!/^[ -~]+$/.test(line)) return false;
            continue;
          }
          // Clipping and masking slice by terminal column. Reject split or ambiguous cells.
          for (const glyph of line) {
            if (checked.has(glyph)) continue;
            if (
              glyph.length !== 1 ||
              /[\p{C}\p{M}\p{Zl}\p{Zp}]/u.test(glyph) ||
              stringWidth(glyph) !== 1
            )
              return false;
            checked.add(glyph);
          }
        }
      }
    }
    return true;
  }, "Фон должен состоять из одинаковых прямоугольников одноклеточных символов и ASCII.");
function animation(width: number) {
  const frames = (ascii: boolean) =>
    z
      .array(
        plain(64).refine(
          (frame) =>
            !!frame.trim() &&
            (!ascii || /^[ -~]+$/.test(frame)) &&
            stringWidth(frame) <= width &&
            stringWidth(frame) > 0 &&
            [...frame].every((char) => stringWidth(char) > 0),
        ),
      )
      .min(1)
      .max(32)
      .refine((values) =>
        values.every((value) => stringWidth(value) === stringWidth(values[0]!)),
      );
  return z.strictObject({
    frames: frames(false),
    ascii: frames(true),
    intervalMs,
    ink: ink.optional(),
  });
}
const styledPreset = z.strictObject({ preset, ...backdropStyle });
const layeredBackdrop = z
  .strictObject({
    ...backdropStyle,
    preset: preset.optional(),
    layers: sceneLayers,
    raster: z.enum(["braille", "blocks"]).optional(),
  })
  .superRefine(validateLayers);

export const AppearanceSchema = z.strictObject({
  logo: animation(20).optional(),
  loading: animation(1).optional(),
  generation: animation(1).optional(),
  backdrop: z
    .union([
      z.literal("none"),
      preset,
      styledPreset,
      backdropFrames,
      layeredBackdrop,
    ])
    .refine(
      (value) =>
        typeof value === "string" ||
        value.cycleMs === undefined ||
        (value.colors?.length ?? 0) >= 2,
      "Для движения градиента нужны хотя бы два цвета.",
    )
    .optional(),
  speed: z.number().min(0.25).max(2).optional(),
  composer: z.strictObject({ border: ink, prompt: ink.optional() }).optional(),
});
export const ThemeContributionSchema = z.strictObject({
  id: z
    .string()
    .max(64)
    .regex(/^[a-z][a-z0-9_-]*$/),
  name: plain(120),
  description: plain(2000),
  variant: z.enum(["light", "dark"]),
  appearance: AppearanceSchema.optional(),
  colors: z.strictObject(
    Object.fromEntries(THEME_TOKENS.map((key) => [key, color])) as Record<
      (typeof THEME_TOKENS)[number],
      typeof color
    >,
  ),
});
function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((offset) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0]! * 0.2126 + rgb[1]! * 0.7152 + rgb[2]! * 0.0722;
}
export function contrast(first: string, second: string): number {
  const a = luminance(first),
    b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
export function validateTheme(value: unknown): ThemeContribution {
  const parsed = ThemeContributionSchema.safeParse(value);
  if (!parsed.success) {
    // A union error can fill the entire tool result with diagnostics for unrelated variants.
    // Narrow the diagnostic only, never accept data that failed the full schema.
    const backdrop = (value as Partial<ThemeContribution> | null)?.appearance
      ?.backdrop;
    if (
      backdrop &&
      typeof backdrop === "object" &&
      parsed.error.issues.some((issue) => issue.code === "invalid_union")
    ) {
      const schema =
        "layers" in backdrop
          ? layeredBackdrop
          : "frames" in backdrop || "ascii" in backdrop
            ? backdropFrames
            : styledPreset;
      const specific = schema.safeParse(backdrop);
      if (!specific.success)
        throw new Error(
          "Поле appearance.backdrop. " + z.prettifyError(specific.error),
        );
    }
    throw new Error(z.prettifyError(parsed.error));
  }
  const theme = parsed.data;
  for (const background of ["bg", "surface", "raised"] as const) {
    for (const [foreground, minimum] of [
      ["text", 4.5],
      ["muted", 3],
      ["accent", 3],
      ["red", 3],
      ["yellow", 3],
      ["green", 3],
    ] as const)
      if (
        contrast(theme.colors[foreground], theme.colors[background]) < minimum
      )
        throw new Error(`Недостаточный контраст ${foreground}/${background}.`);
  }
  if (
    contrast(theme.colors.surface, theme.colors.raised) < 1.05 ||
    contrast(theme.colors.border, theme.colors.surface) < 1.5
  )
    throw new Error("Выделение и границы должны различаться.");
  const lightBackground = luminance(theme.colors.bg) > 0.5;
  if ((theme.variant === "light") !== lightBackground)
    throw new Error("Вариант темы не соответствует фону.");
  const redactor = new SecretRedactor();
  return frozenClone({
    ...theme,
    name: redactor.text(theme.name),
    description: redactor.text(theme.description),
  });
}
export interface CatalogTheme extends ThemeContribution {
  readonly key: ThemeName;
  readonly extensionId?: string;
  readonly source: string;
}
/** Application-owned cache. Closing a workspace never removes its immutable themes. */
export class ThemeCatalog {
  private readonly themes = new Map<ThemeName, CatalogTheme>();
  private readonly listeners = new Set<() => void>();
  readonly diagnostics: string[] = [];
  constructor() {
    for (const id of THEME_NAMES) {
      const palette = themePalette(id);
      const colors = Object.fromEntries(
        THEME_TOKENS.map((key) => [key, palette[key]]),
      ) as ThemeContribution["colors"];
      this.themes.set(
        id,
        frozenClone({
          id,
          key: id,
          name: palette.label,
          description: palette.description,
          variant: palette.variant,
          appearance: AppearanceSchema.parse(palette.appearance),
          colors,
          source: "ChiselCode",
        }),
      );
    }
  }
  accept(
    extensionId: string,
    definitions: readonly unknown[],
    source = extensionId,
  ): void {
    if (
      !Array.isArray(definitions) ||
      definitions.length > 16 ||
      this.themes.size + definitions.length > THEME_NAMES.length + 256
    ) {
      this.diagnostics.push(`Темы ${extensionId}: превышен лимит каталога.`);
      return;
    }
    const seen = new Set<string>();
    let changed = false;
    for (const definition of definitions) {
      try {
        const theme = validateTheme(definition);
        if (seen.has(theme.id))
          throw new Error("Повторяющийся идентификатор темы.");
        seen.add(theme.id);
        const key: ThemeName = `extension:${extensionId}:${theme.id}`;
        if (this.themes.has(key)) continue;
        this.themes.set(
          key,
          frozenClone({
            ...theme,
            key,
            extensionId,
            source: new SecretRedactor()
              .text(source)
              .replace(/[\p{Cc}\p{Cf}]/gu, " ")
              .slice(0, 120),
          }),
        );
        changed = true;
      } catch {
        this.diagnostics.push(
          `Тема ${extensionId} отклонена: некорректная палитра, анимация или недостаточный контраст.`,
        );
      }
    }
    if (changed) for (const listener of this.listeners) listener();
  }
  removeOwner(extensionId: string): void {
    let changed = false;
    for (const [key, theme] of this.themes)
      if (theme.extensionId === extensionId)
        changed = this.themes.delete(key) || changed;
    if (changed) for (const listener of this.listeners) listener();
  }
  list(): readonly CatalogTheme[] {
    return [...this.themes.values()];
  }
  get(key: string): CatalogTheme | undefined {
    return this.themes.get(key as ThemeName);
  }
  palette(key: ThemeName, accent?: string): Palette {
    const theme = this.get(key);
    if (!theme) return themePalette(DEFAULT_THEME, accent);
    return {
      ...theme.colors,
      label: theme.name,
      description: theme.description,
      variant: theme.variant,
      ...(theme.appearance ? { appearance: theme.appearance } : {}),
      ...(accent && /^#[0-9a-fA-F]{6}$/.test(accent) ? { accent } : {}),
    };
  }
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
  dispose(): void {
    this.listeners.clear();
    this.themes.clear();
  }
}
