<a name="manifest-и-содержимое"></a>

# Manifest and contents

[Extension development](README.md) · [First package](quickstart.md) · [Tests](testing.md)

The only manifest name is **`chisel-extension.json`**:

```json
{
  "schemaVersion": 1,
  "id": "author.feature",
  "version": "1.0.0",
  "apiVersion": 1,
  "entry": "index.mjs",
  "displayName": "Название возможности",
  "description": "Краткое назначение",
  "chiselVersion": ">=0.6.25 <0.7.0",
  "platforms": ["linux", "darwin", "win32"]
}
```

The first six fields are required, the rest are optional. Unknown fields are rejected. `id` — lowercase dotted namespace up to 128 characters; `builtin.*` and `core.*` are prohibited. Factory definition should return the same `id/version/apiVersion/entry`.

Starting with 0.6.33, the `kind: "ui"` field selects [live UI lifecycle](ui-composition.md). Missing field or `kind: "standard"` keeps normal loading. The old host rejects the unknown field, so the new UI package does not show partial compatibility with 0.6.32.

Starting with CLI 0.6.38, the optional `requires` lists the required capabilities of SDK, for example `["ui.controls", "ui.panes"]`. Host checks them before importing; unsupported features are shown as incompatibilities. The old host rejects the unknown field. The `SDK_CAPABILITIES` and `sdk.capabilities` list includes UI controls/style/nativeProps/panes/media and agent.events. Current sources also provide `ui.modelSelection` and `ui.visibility` for [conversation data and block visibility](contributions.md#chat-and-ui) and `subagents.modelOverride` for [assistant model selection](tools-commands.md#teams-and-capabilities). [Contract interactive UI](interactive-ui.md).

The optional `settings` with CLI 0.6.30 describes common form fields. [Contract parameters and SDK](settings.md). For a package with only `settings.fields`, set the minimum compatible version to 0.6.30. In the current sources, `settings.section`, together with `requires: ["settings.section"]`, adds a page to the main OpenTUI menu.

`chiselVersion` supports exact `a.b.c`, `^a.b.c`, `~a.b.c` and up to four space-separated comparisons `>=`, `<=`, `>`, `<`, `=`. Alternatives `||`, wildcard and remote resolution are not supported. Future schema/API versions are not executed.

The `entry` field indicates one completed `.mjs`. It can import other modules from the same package using relative paths, for example `./ui/panel.mjs`. Node/Bun builtins are available according to the trust model. Include third-party dependencies in the build. Assets are regular files inside a package. Runtime TS/JSX and `.node` are not included in the supported format. The import restriction acts as a package contract. Trusted JavaScript runs with process privileges. [Structure of the minimum package and package with modules](../../skills/bundled/extension-creator/references/package-layout.md).

| Limitation | Maximum |
| --- | --- |
| Manifest | 64 KiB |
| Entry | 8 MiB |
| Package | 64 MiB / 1024 regular files |
| All directories and files | 2048, depth 32 |
| Relative path | 512 characters |
| Display name / description | 120 / 2000 characters |
| External boot records | 32 |

Paths relative: without drive/UNC/URL/absolute/`..`/NUL. Symlinks, junctions, hard links, special files and case collisions are prohibited. Loader does not select entries by file order and does not scan cwd/node_modules/repository.

Digest: SHA-256 starts with UTF-8 `ChiselCode extension package v1` + NUL. The files are organized by comparing UTF-8 relative paths with `/`. For each there are uint32 big-endian path lengths, uint64 big-endian bytes size, UTF-8 path and the bytes themselves. Manifest is included in the digest; hash receipt is stored outside the package. Empty directories are not regular files and do not contribute bytes.

[Packaging ZIP, versions and migration](package-management.md) · [Custom operations](../extensions.md).
