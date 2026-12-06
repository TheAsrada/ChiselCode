<a name="разработка-расширений"></a>

# Extension development

[Documentation](../en/README.md) · [Package connection](../extensions.md) · [Architecture contract](../architecture/external-extensions.md)

SDK v1 is designed for a ready-made self-contained ESM package. Runtime helpers provide the current host via the default factory; the author does not need a renderer, internal `src` or a nearby copy of ChiselCode.

| Author's task | Guide |
| --- | --- |
| Build the first package and connect it | [Quick start](quickstart.md) |
| Describe manifest, paths and compatibility | [Package format](package.md) |
| Pack ZIP and check installation/versions | [Packages and lifecycle](package-management.md) |
| Schedule a tool to run | [Automation](automations.md) |
| Define tools, commands and model query | [Tools and commands](tools-commands.md) |
| Add chat/UI, context, guards and custom state | [Performances and lifecycle](contributions.md) |
| Replace, hide or expand OpenTUI sections | [Interface composition and live UI](ui-composition.md) |
| Create forms, panels, custom graphics and design | [Interactive elements](interactive-ui.md) |
| Intercept model queries and tool calls | [Agent Events](agent-events.md) |
| Add a light and dark theme | [Palettes, check and lifecycle](themes.md) |
| Add general settings fields and secrets | [Extension parameters](settings.md) |
| Check the assembly and deal with the failure | [Checks and errors](testing.md) |

API types: `import type { ExtensionFactory, HostSdk, ActivationContext, ToolDefinition, EffectPlan, ToolResult, Command, ModelPort, UiContribution, UiDetailsView, ServiceToken } from "chiselcode/extension-sdk"`. The full list of public exports is in the declarations of this entrypoint. Runtime exports for tooling - `API_VERSION`, `UI_SURFACES` and `SDK_CAPABILITIES`; the executable package uses **injected** `sdk.defineTool` and `sdk.createServiceToken`.

Linked internal barrel `src/extensions/index.ts` remains the interface of built-in capabilities and checks. It is not public SDK. Trusted code runs in-process; cooperative timeouts and typed ports do not isolate arbitrary JS from the OS.
