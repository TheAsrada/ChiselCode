<a name="темы-расширения"></a>

# Expansion themes

[Extension development](README.md) · [Chat and UI](contributions.md) · [Architecture contract](../architecture/themes.md) · [User help](../themes.md)

Starting with theme support in 0.6.26, linked extension and public `ExtensionDefinition` API v1 can declare optional `themes`. This is static data from the default factory, outside the workspace `activate`. Older packages do not require this field; version SDK remains 1. If themes are required for the package, specify `chiselVersion: ">=0.6.26"` in manifest.

Use `import type { ExtensionFactory, ThemeContribution, ThemeToken } from "chiselcode/extension-sdk"`. Runtime still gets injected SDK; self-contained `.mjs` does not require bare import SDK and does not import the renderer.

```ts
import type { ExtensionFactory, ThemeContribution } from "chiselcode/extension-sdk";

const themes: readonly ThemeContribution[] = [{
  id: "north",
  name: "Север",
  description: "Спокойная тёмная тема с голубым акцентом.",
  variant: "dark",
  colors: {
    bg: "#101622", surface: "#192233", raised: "#263044",
    border: "#64738b", text: "#f3f6ff", muted: "#b7c3da",
    accent: "#9cbaff", green: "#92ddb8", red: "#ff9ea3",
    yellow: "#eed793",
  },
}];

const factory: ExtensionFactory = ({ manifest }) => ({
  id: manifest.id, version: manifest.version, apiVersion: 1,
  entry: manifest.entry, themes,
  activate(context) { /* Регистрации остальных возможностей. */ },
});
export default factory;
```

<a name="поля-и-проверка"></a>

## Fields and Validation

| Field | Contract |
| --- | --- |
| `id` | Local ID: `[a-z][a-z0-9_-]*`, up to 64 characters |
| `name` | Title, 1–120 characters |
| `description` | Description, 1–2000 characters |
| `variant` | `light` or `dark` |
| `colors` | Exactly ten mandatory semantic tokens, each `#RRGGBB` |

Tokens: `bg`, `surface`, `raised`, `border`, `text`, `muted`, `accent`, `green`, `red`, `yellow`. Core checks for completeness, unknown fields, control characters and contrast: body text ≥4.5:1; muted, accent, success, error and warning ≥3:1 on each of the `bg/surface/raised`. The light version has a relative brightness of `bg` >0.5; dark ≤0.5. For distinguishable highlighting, the contrast is `surface/raised` ≥1.05:1, and `border/surface` ≥1.5:1. The highlighted lines use `raised`; buttons and permissions retain core rendering and explicit text labels.

Up to 16 themes per extension and 256 extension themes per application. Identity is assigned to core: `extension:<extensionId>:<themeId>`; `extensionId` is defined by manifest/host. The same local IDs for different extensions are allowed. Do not specify source, CSS, dimensions, JSX, callbacks, or layout. An invalid theme does not replace the built-in palette and is not published.

The original theme colors are checked. The custom accent override is then applied separately and is not changed by the extension.

After [enabling a trusted package](package-management.md) in OpenTUI, its palettes appear in **Settings → Appearance → Theme**. Select a palette there to apply it to the whole interface. Disabling the owner removes its palettes and uses the default palette when needed. The saved theme and accent are preserved.

<a name="lifecycle-и-совместимость"></a>

## Lifecycle and Compatibility

Metadata is captured and frozen. An external theme is included in the application catalog after the successful workspace seal of its extension; optional activation failure does not publish new topics. Closing the workspace does not delete already accepted static palettes. Project policy is checked before regular import; the catalog does not bypass it for the sake of preview.

Updating a running standard package requires trust in the new exact digest. An update confirmed in OpenTUI replaces the contributed palettes after successful activation. A separate CLI process records the selection for the next launch. Keep `themes` immutable after the factory returns. Selecting a theme needs no activation, tool, or model request and stores no snapshot in the conversation.

A test package with two options is located in [fixture source](../../tests/fixtures/extensions/themes/index.ts) and [manifest](../../tests/fixtures/extensions/themes/chisel-extension.json). It is not included in production defaults, npm packages or installers. [Distribution checks](testing.md) collect the author outside the checkout with the declarations of the installed SDK, and the TUI fixture passes the finished files to the ordinary loader after build/compile.

Related Topics: [Manifest and Trust](package.md) · [Author Quick Start](quickstart.md) · [Inspection Report](../contributors/reports/extension-themes.md).
