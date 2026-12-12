import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GlobalConfigV2Schema } from "../../src/config/schema.js";
import { ExtensionHost } from "../../src/extensions/host.js";
import { ThemeCatalog, validateTheme } from "../../src/themes/catalog.js";
import { DEFAULT_THEME, THEME_NAMES, THEMES } from "../../src/ui/appearance.js";

const { label, description, appearance, variant, ...colors } = THEMES.obsidian;
const theme = {
  id: "night",
  name: "Ночь",
  description,
  variant: "dark" as const,
  colors: { ...colors },
};
test("themes validate complete RGB palettes and contrast of text, selection, errors and permissions", () => {
  expect(validateTheme(theme).colors.text).toBe(colors.text);
  for (const token of ["text", "muted", "accent", "red", "yellow", "green"]) {
    expect(() =>
      validateTheme({
        ...theme,
        colors: { ...colors, [token]: colors.raised },
      }),
    ).toThrow();
  }
  expect(() =>
    validateTheme({ ...theme, colors: { ...colors, bg: "red" } }),
  ).toThrow();
  expect(() =>
    validateTheme({ ...theme, colors: { ...colors, surface: undefined } }),
  ).toThrow();
  expect(() =>
    validateTheme({ ...theme, colors: { ...colors, css: "display:none" } }),
  ).toThrow();
  expect(() => validateTheme({ ...theme, variant: "light" })).toThrow();
  expect(() =>
    validateTheme({ ...theme, colors: { ...colors, raised: colors.surface } }),
  ).toThrow();
  expect(() =>
    validateTheme({ ...theme, colors: { ...colors, border: colors.surface } }),
  ).toThrow();
  expect(() =>
    validateTheme({ ...theme, name: "\u001b]52;clipboard" }),
  ).toThrow();
});
test("catalog isolates invalid themes, freezes definitions, namespaces identity and preserves accent override", () => {
  const catalog = new ThemeCatalog();
  const input: import("../../src/themes/contracts.js").ThemeContribution & {
    colors: Record<import("../../src/themes/contracts.js").ThemeToken, string>;
  } = structuredClone(theme);
  catalog.accept("author.first", [
    input,
    { ...theme, id: "bad", colors: { ...colors, red: colors.bg } },
  ]);
  input.colors.text = "#000000";
  catalog.accept("author.second", [theme]);
  expect(catalog.list()).toHaveLength(THEME_NAMES.length + 2);
  const standard = catalog.get(DEFAULT_THEME);
  expect(standard?.name).toBe("Monochrome");
  expect(
    validateTheme({
      id: DEFAULT_THEME,
      name: standard?.name,
      description: standard?.description,
      colors: standard?.colors,
      variant: standard?.variant,
    }).colors.accent,
  ).toBe(THEMES.monochrome.accent);
  expect(catalog.diagnostics).toHaveLength(1);
  expect(catalog.get("extension:author.first:night")?.colors.text).toBe(
    colors.text,
  );
  expect(
    Object.isFrozen(catalog.get("extension:author.first:night")?.colors),
  ).toBe(true);
  expect(
    catalog.palette("extension:author.first:night", "#123456").accent,
  ).toBe("#123456");
  expect(catalog.palette("extension:missing:night").bg).toBe(
    THEMES[DEFAULT_THEME].bg,
  );
  catalog.dispose();
});
test("application themes survive workspace close and selection uses backward compatible settings", async () => {
  let activations = 0;
  const root = await mkdtemp(join(tmpdir(), "chisel-theme-host-"));
  const host = new ExtensionHost([
    {
      id: "linked.themes",
      themes: [theme],
      activate() {
        activations++;
      },
    },
  ]);
  try {
    expect(host.themes.get("extension:linked.themes:night")).toBeDefined();
    expect(activations).toBe(0);
    await host.open(root);
    await host.closeWorkspace(root);
    expect(host.themes.get("extension:linked.themes:night")).toBeDefined();
    expect(activations).toBe(1);
    for (const selected of [
      "monochrome",
      "obsidian",
      "paper",
      "extension:linked.themes:night",
    ]) {
      expect(
        GlobalConfigV2Schema.parse({
          schemaVersion: 2,
          profiles: {},
          ui: { theme: selected },
        }).ui?.theme,
      ).toBe(selected);
    }
  } finally {
    await host.dispose();
    await rm(root, { recursive: true, force: true });
  }
});

test("theme frames are bounded, cell-aligned and safely fall back after removal", () => {
  const catalog = new ThemeCatalog();
  const logo = { frames: ["·─", "─·"], ascii: [".-", "-."], intervalMs: 160 };
  const styled = {
    ...theme,
    appearance: { logo, backdrop: "waves", composer: { border: "accent" } },
  };
  for (const invalid of [
    { frames: ["a", "界"] },
    { frames: ["\x1b[2J"] },
    { ascii: ["☃"] },
    { frames: [] },
    { intervalMs: 5 },
    { frames: Array(33).fill("a") },
  ]) {
    expect(() =>
      validateTheme({
        ...theme,
        appearance: { logo: { ...logo, ...invalid } },
      }),
    ).toThrow();
  }
  expect(() =>
    validateTheme({ ...theme, appearance: { generation: logo } }),
  ).toThrow();
  catalog.accept("author.lights", [styled]);
  const key = "extension:author.lights:night";
  const applied = catalog.palette(key);
  logo.frames[0] = "changed";
  expect(applied.appearance?.logo?.frames[0]).toBe("·─");
  catalog.removeOwner("author.lights");
  expect(catalog.palette(key, "#abcdef")).toEqual({
    ...THEMES[DEFAULT_THEME],
    variant: "dark",
    accent: "#abcdef",
  });
});

test("authored backdrops reject control sequences, uneven grids, mismatched fallback and oversized themes", () => {
  const valid = {
    frames: ["░▒\n▒░", "▒░\n░▒"],
    ascii: [".*\n*.", "*.\n.*"],
    intervalMs: 200,
  };
  const parse = (patch: Partial<typeof valid>) =>
    validateTheme({
      ...theme,
      appearance: { backdrop: { ...valid, ...patch } },
    });
  expect(parse({}).appearance?.backdrop).toEqual(valid);
  for (const bad of [
    { intervalMs: 79 },
    { ascii: [".*\n*."] },
    { ascii: [".*\n*.", "*░\n.*"] },
    { frames: ["a\x1b\nxx", "xx\nxx"] },
    { frames: ["a\t\nxx", "xx\nxx"] },
    { frames: ["界a\nxx", "xx\nxx"] },
    { frames: ["a\u0301\nxx", "xx\nxx"] },
    { frames: ["ab\ncd", "ef\ng"] },
    { frames: ["ab\ncd", "ef"] },
    ...["x".repeat(221), Array(63).fill("a").join("\n")].map((grid) => ({
      frames: [grid],
      ascii: [grid],
    })),
    { frames: Array(33).fill("a"), ascii: Array(33).fill(".") },
    {
      frames: Array(32).fill(Array(60).fill("x".repeat(200)).join("\n")),
      ascii: Array(32).fill(Array(60).fill("x".repeat(200)).join("\n")),
    },
  ])
    expect(() => parse(bad)).toThrow();
});

test("the built-in and extension catalogs keep backdrop styles separate from the UI accent", () => {
  const catalog = new ThemeCatalog();
  for (const id of THEME_NAMES) {
    expect(catalog.get(id)?.appearance).toEqual(THEMES[id].appearance);
    expect(catalog.palette(id, "#abcdef")).toEqual({
      ...THEMES[id],
      accent: "#abcdef",
    });
  }
  const backdrop = {
    preset: "orbit" as const,
    colors: ["#00ffff", "#ff00ff"],
    brightness: 0.6,
    cycleMs: 4000,
  };
  catalog.accept("example.color", [{ ...theme, appearance: { backdrop } }]);
  const palette = catalog.palette("extension:example.color:night", "#112233");
  expect(palette.accent).toBe("#112233");
  expect(palette.appearance?.backdrop).toEqual(backdrop);
  backdrop.colors[0] = "#ffffff";
  expect(palette.appearance?.backdrop).toMatchObject({
    colors: ["#00ffff", "#ff00ff"],
  });
  for (const invalid of [
    { preset: "rain" },
    { brightness: 1.01 },
    { brightness: -0.1 },
    { cycleMs: 999 },
    { cycleMs: 120001 },
    { colors: ["#aa00ff"] },
    { colors: [] },
    { colors: ["red", "#000000"] },
    { colors: Array(9).fill("#123456") },
    { frames: ["*"], ascii: ["*"], intervalMs: 200 },
  ])
    expect(() =>
      validateTheme({
        ...theme,
        appearance: { backdrop: { ...backdrop, ...invalid } },
      }),
    ).toThrow();
  expect(() =>
    validateTheme({
      ...theme,
      appearance: {
        backdrop: {
          frames: ["*"],
          ascii: ["*"],
          intervalMs: 200,
          colors: ["#f00"],
        },
      },
    }),
  ).toThrow();
});
