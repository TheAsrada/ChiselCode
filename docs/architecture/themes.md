<a name="контракт-тем-расширений"></a>

# Extension Theme Contract

[Architecture](../architecture.md) · [SDK themes](../extensions/themes.md) · [User Help](../themes.md)

`src/themes/contracts.ts` defines data-only `ThemeContribution/ThemeToken`. `src/themes/palettes.ts` has built-in palettes; old UI entry `appearance.ts` retains compatible exports. `ThemeCatalog` belongs to application `ExtensionHost`, not React mount or `WorkspaceExtensionScope`.

<a name="приём-определения"></a>

## Reception of definition

Linked `ChiselExtension.themes` is captured when creating the host. Public `ExtensionDefinition.themes` — optional factory metadata; external adapter creates frozen copy. The private loader metadata bridge connects a verified factory definition with an optional wrapper. After successful seal `host.open` accepts its topics once. A package with failed activation does not publish new palettes; failed theme validation is isolated by a specific definition.

Core assigns namespace `(extensionId, themeId)`, the source of the external package is taken from the inspected manifest. Schema strict, no callback/style/layout fields. Checking the full set of RGB colors and contrast ratio uses linear sRGB relative luminance. Limits and exact exported types are described in [SDK](../extensions/themes.md#fields-and-validation).

Immutable registry is independent of the current conversation. The received data remains after the workspace is disposed; new workspaces can add their own previously unloaded themes. The design disable does not run import for the sake of the directory. Application dispose removes cache/subscriptions. There are no timers for topics, providers for each frame, re-activation or model context.

<a name="настройки-и-отображение"></a>

## Settings and display

`ui.theme` accepts the previous builtin names or namespaced extension identity, without the config migration version. The custom `ui.accent` is applied last. Catalog subscriptions belong to the top TUI mount; core selects Palette and light/dark dialog shadow. Changing the palette does not change component keys, root/session identity, editor/scroll refs or process ownership.

`OpenTuiSettings` uses a shared directory: search only by bounded immutable data; window list, selection, source/variant and preview. The arrows only change the Palette preview of the current UI, without drawing a separate extension renderer. Entering in the list or clicking on a topic passes the selection to the autosave queue and calls narrow `updateGlobalConfig`, saving the custom fields. There are no separate apply/cancel actions; unmount restores the last saved palette. Closing Settings first completes the remaining form entries through the shared `flush`.

After the initial workspace is opened normally, startup checks the saved identity. If it is not available, selects Obsidian for this launch and reports it; the saved identity is not erased automatically. Code/trust/enabled changes are applied after restart under the existing loader contract. You cannot declare imported arbitrary JS to be unloaded from a process on shutdown.

Topics are guardrails of declarative data of trusted in-process extensions. They are not OS isolation for arbitrary package code; code trust and normal tool permissions remain the same.

Related contracts: [External extensions](external-extensions.md) · [UI contributions](ui-contributions.md) · [Report](../contributors/reports/extension-themes.md).
