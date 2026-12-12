import theme from "./theme.json" with { type: "json" };

/** @type {import("chiselcode/extension-sdk").ExtensionFactory} */
export default ({ manifest }) => ({
  ...manifest,
  themes: [theme],
  activate() {},
});
