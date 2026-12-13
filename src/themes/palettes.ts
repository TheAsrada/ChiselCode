import type { ThemeAppearance, ThemeToken } from "../extension-sdk/themes.js";

export type Palette = Record<ThemeToken, string> & {
  label: string;
  description: string;
  variant?: "light" | "dark";
  appearance?: ThemeAppearance;
};

/** Terminal palettes use explicit colors, independent of terminal settings. */
export const THEMES = {
  monochrome: {
    variant: "dark",
    appearance: { backdrop: { preset: "orbit" } },
    label: "Monochrome",
    description: "чёрный | белый акцент",
    bg: "#080808",
    surface: "#131313",
    raised: "#232323",
    border: "#515151",
    text: "#f4f4f4",
    muted: "#a6a6a6",
    accent: "#fafafa",
    green: "#b9d7be",
    red: "#f2a8aa",
    yellow: "#ead4a1",
  },
  obsidian: {
    variant: "dark",
    appearance: { backdrop: { preset: "waves" } },
    label: "Obsidian",
    description: "чёрный | мятный акцент",
    bg: "#080a0b",
    surface: "#121719",
    raised: "#1b2224",
    border: "#334044",
    text: "#e9f0ee",
    muted: "#8e9f9c",
    accent: "#7ce3c3",
    green: "#83d4a3",
    red: "#f18d94",
    yellow: "#eac782",
  },
  graphite: {
    variant: "dark",
    appearance: { backdrop: { preset: "signals" } },
    label: "Graphite",
    description: "угольный | голубой акцент",
    bg: "#11151c",
    surface: "#1b222c",
    raised: "#26313d",
    border: "#405061",
    text: "#e8edf4",
    muted: "#a3b0c0",
    accent: "#88c9ed",
    green: "#91d5ac",
    red: "#f1979a",
    yellow: "#eac986",
  },
  ember: {
    variant: "dark",
    appearance: { backdrop: { preset: "sparks" } },
    label: "Ember",
    description: "тёплый | янтарный акцент",
    bg: "#120e0c",
    surface: "#221916",
    raised: "#30231d",
    border: "#61483a",
    text: "#f5e9db",
    muted: "#baa897",
    accent: "#f3aa70",
    green: "#a9cd92",
    red: "#f18d82",
    yellow: "#efca79",
  },
  paper: {
    variant: "light",
    appearance: { backdrop: { preset: "ink" } },
    label: "Paper",
    description: "светлый | индиго акцент",
    bg: "#f3f1e9",
    surface: "#e7e5dd",
    raised: "#dcdcd3",
    border: "#b6bbb6",
    text: "#222b32",
    muted: "#52626b",
    accent: "#405fb6",
    green: "#277d59",
    red: "#ae4653",
    yellow: "#9c6e28",
  },
  "new-year": {
    variant: "dark",
    label: "Новый год",
    description: "полночь | золотой акцент · ёлка и снег",
    bg: "#070f21",
    surface: "#101e34",
    raised: "#1d3350",
    border: "#506d89",
    text: "#eef8ff",
    muted: "#a2bcd5",
    accent: "#ffda85",
    green: "#73e7b5",
    red: "#ff8598",
    yellow: "#ffb56e",
    appearance: {
      composer: { border: "green", prompt: "accent" },
      backdrop: {
        preset: "new-year",
        objectColors: {
          fir: "#46e5a1",
          frost: "#b1faff",
          star: "#fff2a1",
          gold: "#ffcc54",
          ruby: "#ff4968",
          ice: "#61cfff",
          snow: "#edfaff",
          drift: "#83bcff",
          forest: "#538fd1",
          cabin: "#e49a70",
          windows: "#ffbf58",
          moon: "#fff2ca",
          aurora: "#48eddb",
          violet: "#ac8cff",
          dust: "#ffdf9a",
        },
      },
    },
  },
} as const satisfies Record<string, Required<Palette>>;

export type BuiltinThemeName = keyof typeof THEMES;
export type ThemeName = BuiltinThemeName | `extension:${string}:${string}`;
export const DEFAULT_THEME: BuiltinThemeName = "monochrome";
export const THEME_NAMES = Object.keys(THEMES) as BuiltinThemeName[];

export function isThemeName(value: string): value is BuiltinThemeName {
  return Object.hasOwn(THEMES, value);
}

export function themePalette(
  name: ThemeName,
  accent?: string,
): Required<Palette> {
  return {
    ...THEMES[isThemeName(name) ? name : DEFAULT_THEME],
    ...(accent && /^#[0-9a-fA-F]{6}$/.test(accent) ? { accent } : {}),
  };
}
