export const THEME_TOKENS = [
  "bg",
  "surface",
  "raised",
  "border",
  "text",
  "muted",
  "accent",
  "green",
  "red",
  "yellow",
] as const;
export type ThemeToken = (typeof THEME_TOKENS)[number];
export type ThemeInk = Exclude<
  ThemeToken,
  "bg" | "surface" | "raised" | "border"
>;
export interface ThemeAnimation {
  /** Equally wide terminal frames. The first is the reduced motion frame. */
  readonly frames: readonly string[];
  readonly ascii: readonly string[];
  readonly intervalMs: number;
  readonly ink?: ThemeInk;
}
/** Multiline rectangular frames. Each cell is one printable column, rows separated by LF. */
export type ThemeBackdrop = Pick<
  ThemeAnimation,
  "frames" | "ascii" | "intervalMs"
>;

export interface ThemeAppearance {
  /** Decorative band beside the immutable ChiselCode wordmark. */
  readonly logo?: ThemeAnimation;
  readonly loading?: ThemeAnimation;
  readonly generation?: ThemeAnimation;
  readonly backdrop?:
    | ThemeBackdrop
    | "waves"
    | "signals"
    | "sparks"
    | "ink"
    | "orbit"
    | "none";
  readonly speed?: number;
  readonly composer?: { readonly border: ThemeInk; readonly prompt?: ThemeInk };
}
export interface ThemeContribution {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly variant: "light" | "dark";
  readonly colors: Readonly<Record<ThemeToken, string>>;
  readonly appearance?: ThemeAppearance;
}
