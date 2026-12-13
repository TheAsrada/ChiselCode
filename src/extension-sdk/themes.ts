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
export const BACKDROP_PRESETS = [
  "waves",
  "signals",
  "sparks",
  "ink",
  "orbit",
  "new-year",
] as const;
export type BackdropPreset = (typeof BACKDROP_PRESETS)[number];
/** Object names in presets: stars, sun, orbits, planet1..planet5, rings,
 * waves, crests, tracks, signals, sparks, trails, arcs, drops, dust (logo particles),
 * fir, frost, star, gold, ruby, ice, snow, drift, forest, cabin, windows, moon, aurora, violet. */
export interface BackdropStyle {
  /** Name → #RRGGBB, independent of the accent and horizontal gradient. */
  readonly objectColors?: Readonly<Record<string, string>>;
  /** One to eight #RRGGBB stops from left to right. Defaults to the UI accent. */
  readonly colors?: readonly string[];
  /** Mix with the theme background, from 0 (invisible) to 1 (full color). */
  readonly brightness?: number;
  /** Optional round trip of a gradient with two or more stops (1000–120000 ms). */
  readonly cycleMs?: number;
}
/** Multiline rectangular frames. Each cell is one printable column, rows separated by LF. */
export type ThemeBackdrop = Pick<
  ThemeAnimation,
  "frames" | "ascii" | "intervalMs"
> &
  BackdropStyle & {
    /** One shared mask or one per frame. A space uses the gradient, other cells name a color. */
    readonly colorFrames?: readonly string[];
  };

export type ScenePoint = readonly [number, number];
export interface SceneMotion {
  readonly periodMs: number;
  /** Phase in turns, 0..1. */
  readonly phase?: number;
  /** Peak displacement from the resting position, in layer units. */
  readonly shift?: ScenePoint;
  /** Fraction of light lost at the dimmest point (0..1). */
  readonly pulse?: number;
}
export type SceneShape = {
  /** #RRGGBB or key in objectColors. Omit for the backdrop gradient. */
  readonly color?: string;
  readonly opacity?: number;
  readonly motion?: SceneMotion;
} & (
  | { readonly kind: "polygon"; readonly points: readonly ScenePoint[] }
  | {
      readonly kind: "line";
      readonly points: readonly ScenePoint[];
      readonly width?: number;
    }
  | {
      readonly kind: "ellipse";
      readonly center: ScenePoint;
      readonly radius: ScenePoint;
      readonly soft?: boolean;
    }
  | {
      /** A seeded stream. Each particle travels from a random point in the box by travel units. */
      readonly kind: "particles";
      readonly from: ScenePoint;
      readonly size: ScenePoint;
      readonly travel: ScenePoint;
      readonly count: number;
      readonly lifetimeMs: number;
      readonly radius?: number;
      readonly seed?: number;
    }
);
export interface SceneLayer {
  /** The layer fits the actual space left by the editor and logo. Default: full. */
  readonly area?: "full" | "above" | "below" | "left" | "right";
  /** Logical width and height in square dots. Origin at top left, y grows down. */
  readonly size: ScenePoint;
  readonly fit?: "contain" | "stretch";
  /** Alignment within the area, [0,0] top left, [1,1] bottom right. Default: center. */
  readonly align?: ScenePoint;
  readonly shapes: readonly SceneShape[];
}
export interface BackdropScene extends BackdropStyle {
  /** Optional built-in effect behind the layers. */
  readonly preset?: BackdropPreset;
  /** Braille for line art or two-color quadrants per cell for solid art. */
  readonly raster?: "braille" | "blocks";
  readonly layers: readonly SceneLayer[];
}

export interface ThemeAppearance {
  /** Decorative band above the immutable ChiselCode wordmark. */
  readonly logo?: ThemeAnimation;
  readonly loading?: ThemeAnimation;
  readonly generation?: ThemeAnimation;
  readonly backdrop?:
    | BackdropScene
    | ThemeBackdrop
    | BackdropPreset
    | (BackdropStyle & { readonly preset: BackdropPreset })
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
