<a name="анализ-кода-lsp"></a>

# Code Analysis (LSP)

[Documentation](en/README.md) · [Project configuration](configuration.md) · [Problem solving](troubleshooting.md#preparation-timeout-lsp)

> Starting from CLI 0.6.56 code analysis is disabled by default. For CLI 0.6.55 where the default is Auto, use the [released version help](https://github.com/TheAsrada/ChiselCode/blob/v0.6.55/docs/configuration.md#анализ-кода-lsp). Execute `chisel --version` to find out your version.

<a name="включить-анализ"></a>

## Enable analysis

1. On a clean start, LSP is turned off. Open `/settings` → **Extensions** → **Code Analysis (LSP)** and select **Enable**.
2. Open **Settings → Tools → Code Analysis · LSP**. When analysis is enabled, the menu is also accessible from the panel and from the list of states using F9.
3. Select **All projects** or **This project**. Without an open folder, **All projects** and the action **Select project** are available. **The** strategy determines whether ChiselCode will select a server automatically (**Auto**) or use **Custom setting**.

Switching on without a saved strategy selects Auto. ChiselCode prepares and starts the server the first time a diagnostic or navigation request is made. Browsing the menu, searching and saving parameters does not start the servers by themselves.

During a general shutdown, ChiselCode closes the servers, removes the Settings section from navigation and search, and excludes LSP tools from new model requests. The card in **Extensions** remains available for re-enablement. The strategy, paths, arguments and trust are maintained. If LSP is enabled globally and disabled only in the current project, **Enable** in the card returns inheritance.

In the global configuration, the switch writes `lsp.enabled`. Without section `lsp` or a saved selection, Off is in effect. The old `mode: "off"` still disables analysis. If `enabled` is missing, saved `mode: "auto"`, `mode: "custom"` and old entries with non-empty `servers` continue to be valid. The minimum entry to be included is `"lsp": { "enabled": true }`. When switched on from the old Off mode, Custom is selected if there are manual entries, otherwise Auto.

<a name="выбрать-сервер-и-посмотреть-диагностику"></a>

## Select a server and view diagnostics

- First, the servers used, manual entries, and exceptions are shown. **All supported servers** expands the directory. **Ctrl+F** in the content of LSP searches by name and language. To search across all Settings, switch focus to navigation via Shift+Tab and press Ctrl+F.
- Arrows select a line, Enter opens a card or action, Space changes the server resolution. PgUp/PgDn scroll through the list, Tab and Shift+Tab change the focus area, Esc returns to the previous level.
- The card shows the states of the project roots. **Waiting for request** means that the server is allowed, and **Running** means that the process is running. **Run Now** and **Restart** use the tool queue and Build permissions. The model and API key are not needed for them. Plan offers automatic navigation in reading mode. Restarting and shutting down the server affects its instances in all project tabs.
- Diagnostics shows the file, line, column and freshness of the result. Coordinates are displayed from one, the column corresponds to UTF-16 LSP. The statuses `current`, `observed`, `pending`, `stale` and `unavailable` distinguish between confirmed, observed, expected, stale and unavailable results. Only an empty confirmed result indicates no errors. TypeScript sends results without the document version, so they remain `observed`.

LSP analyzes tracked documents. Also run appropriate tests or a compiler to test your changes. Renaming, formatting, code actions and workspace edits are not available via LSP. User commands `/lsp-status` and `/lsp-restart` have been replaced by menus.

If Auto returned `LSP_UNSUPPORTED` for an unsupported file type, such as `.canvas`, the server for that file does not start. Check the extension in the [catalog Auto](#auto-servers). For files without a suitable server, use format checking or open the file in an application that works with it.

<a name="сохранение-настроек"></a>

## Saving settings

Switches are saved immediately. Valid manual form changes are saved automatically after a short delay. When the form exits, ChiselCode ends the entry. If the entry fails, the entry remains in the form. After a conflict, select **Update data** and check the saved input before writing again.

If Off is written and server shutdown is not confirmed, new requests are prohibited. The action available in the menu is **Repeat completion of processes**. Changing startup options may show **Needs restart**. The next explicit run uses the new parameters.

<a name="серверы-auto"></a>

## Auto Servers

Auto selects the language by file name and the nearest allowed project root by markers. The server and SDK must be located outside the analyzed project. If the selected folder includes ChiselCode service data, open the desired directory via `/cwd <путь>` or `chisel --cwd <путь>`.

| Languages | Auto backend | Terms |
| --- | --- | --- |
| TypeScript/JavaScript, TSX/JSX, MTS/CTS/MJS/CJS | TLS 6.0.1 + TS 6.0.3 | Built into npm package/binary; own Bun |
| Python | Pyright 1.1.414 | Node 24.19.0 is prepared automatically |
| Go | gopls 0.23.0 | Go 1.27.1 is getting ready; project dependencies are not downloading |
| Rust | rust-analyzer 2026-10-05 | Rust 1.99.0 is getting ready; native experimental diagnostics included; build scripts/proc macros/check-on-save and download crates are disabled |
| C/C++, Objective-C/C++ | clangd 23.1.0 | compile_commands.json/compile_flags.txt for project flags; Linux ARM64 package no |
| C# | OmniSharp 2.0.0 | .NET 10.0.401 in preparation; NuGet restore/analyzers are disabled; project dependencies must be available |
| Java | JDT LS 1.61.0 | Temurin JRE 21.0.12.1 in preparation; Maven/Gradle import disabled |
| Kotlin | Kotlin Language Server 1.3.13 | Standalone tracked files without Gradle/Maven/classpath scripts; full project via custom LSP |
| PHP | Intelephense 1.18.5 | Free features; premium features are not promised |
| Ruby | Solargraph 0.61.0 | Installed Ruby ≥3.2/RubyGems SDK with headers/build tools/libyaml; fixed gems are prepared outside the project |
| Swift | SourceKit-LSP | Installed Swift toolchain/Xcode is detected outside the project; without it unavailable |
| Lua | LuaLS 3.19.1 | The Native package is prepared automatically; Windows ARM64 package no |
| Dart | Dart 3.13.5 language server | SDK is being determined or prepared; the version of the found SDK is not presented as verified; Flutter requires Flutter SDK, pub get does not start |
| HTML/CSS/SCSS/Less/JSON/JSONC | vscode-langservers-extracted 4.10.0 | Node is getting ready; remote JSON schemas disabled |
| YAML | yaml-language-server 1.24.0 | SchemaStore is disabled |
| Shell/Bash | bash-language-server 5.8.1 | ShellCheck/shfmt/explainshell not executed automatically |
| Dockerfile/Containerfile | dockerfile-language-server 0.15.0 | Node is getting ready |

Built-in TypeScript does not require a separate Node and network. For other languages, the first request may download the pinned server or SDK. Prepared files are stored in `chiselHomeDir()/lsp/servers` and are checked before launch. If the download fails, check your network and try again. The list of functions depends on the server and its settings. For example, when initially indexing Rust, repeat the diagnostic after the project has loaded if the server rejected the request. More details about loading and checks can be found in the [architecture LSP](architecture/lsp.md).

<a name="подключить-свой-сервер"></a>

## Connect your server

**Custom setting** is intended for experienced users: the server is installed separately, outside the analyzed repository, for example:

```bash
npm install --prefix /absolute/user/lsp-runtime --ignore-scripts typescript-language-server@6.0.1 typescript@6.0.3
```

**typescript-language-server 6.0.1**, **TypeScript 6.x** (tests: **6.0.3**), **Node is supported for its settings ≥22.22.2** (CI: **24.19.0**). Dev dependency TypeScript 7 and workspace `node_modules/typescript` do not replace the backend behind the scenes. The path check checks the metadata server/TypeScript but does not execute Node `--version`.

Global config saves schemaVersion 2:

```json
{
  "lsp": {
    "mode": "custom",
    "servers": {
      "typescript": {
        "enabled": true,
        "backend": "typescript",
        "command": "/absolute/path/to/node",
        "args": ["/absolute/user/lsp-runtime/node_modules/typescript-language-server/lib/cli.mjs", "--stdio"],
        "typescriptPath": "/absolute/user/lsp-runtime/node_modules/typescript/lib/tsserver.js",
        "trustedWorkspaces": ["/canonical/project/root"]
      }
    }
  }
}
```

On Linux/macOS, use the real absolute path `node` and the installed JS/TypeScript files; on Windows - for example `C:\Program Files\nodejs\node.exe` and absolute paths `cli.mjs`/`tsserver.js` (in JSON the backslash is escaped). Friendly UI accepts spaces and Windows drives without JSON escaping. The path `typescriptPath` may point to `lib`; client will resolve `tsserver.js`. Real canonical paths runtime/server/TypeScript should be outside the target repository. No PATH lookup from the project, `.cmd`, shell, `npx`/`bunx`, install scripts, env overrides or arbitrary initialization options. Valid additional argv is one pair `--log-level` and `1`–`4`; trace/file logging and ATA are disabled, additional plugins are not enabled.

For any compatible stdio server, the UI offers "Connect compatible LSP": absolute executable, argv (one line = one argument), language IDs and additional extensions. Advanced JSON options/settings are limited to 64 KiB each. Shell expansion, arbitrary LSP method or server-returned command are not executed. Manual Python example:

```json
{
  "lsp": {
    "mode": "custom",
    "servers": {
      "python": {
        "backend": "generic", "enabled": true,
        "command": "/absolute/user/node",
        "args": ["/absolute/user/pyright/langserver.index.js", "--stdio"],
        "languageIds": ["python"], "extensions": [".py", ".pyi"],
        "trustedWorkspaces": ["/absolute/project"],
        "settings": {"python": {"analysis": {"diagnosticMode": "openFilesOnly"}}}
      }
    }
  }
}
```

For **custom executables** trust is checked against the exact canonical root, including symlink aliases. Parent, child, neighboring project and wildcard do not inherit the trust. `enabled` without `trustedWorkspaces` does not start the custom server. Auto only uses the standard verified payload, it does not need separate confirmation from each root. Both backends parse imports/configs/dependencies with user rights: they are not sandboxed or enforced network isolation. Model/API credentials are not transferred to the server environment.

<a name="настройки-проекта-и-наследование"></a>

## Project Settings and Inheritance

The “This Project” screen allows you to inherit global mode, select Auto, custom server, or turn off analysis. Project `.chiselrc` allows `mode`, selection of existing global ID via `serverId`, `enabled` and individual `serverOverrides`:

```json
{ "lsp": { "mode": "custom", "serverId": "typescript" } }
```

When analysis is enabled for all projects, select Auto for an individual project: `"lsp": { "mode": "auto" }`, to disable only this project: `"lsp": { "enabled": false }`; `{}` inherits the general selection. Global Off takes precedence over any project approvals. If there are several enabled/trusted custom records without an ID, an ambiguity error is displayed. The choice of custom and individual permission do not convey trust; project launch/trust/args/runtime/initializationOptions are rejected.

Individual resolution is calculated in the order **project `serverOverrides` → global `serverOverrides` → manual `servers[id].enabled` or `true` for embedded server**. Then there is the overall Off, strategy, language and trust. For example, turn off Python for all projects:

```json
{ "lsp": { "mode": "auto", "serverOverrides": { "auto-python": { "enabled": false } } } }
```

Allow it only in the current `.chiselrc`:

```json
{ "lsp": { "serverOverrides": { "auto-python": { "enabled": true } } } }
```

The general `enabled:false` blocks this exception as well. Including a built-in server in a custom strategy does not make it applicable. The unknown ID remains visible as an unavailable entry; remove its exception or configure a manual server with a valid ID. Overrides only accept `enabled:boolean`, up to 128 entries with verified IDs. `auto` and `auto-*` cannot be used as manual executable entries.

"Inherit analysis enable" removes only project `enabled` and old `mode:off`, keeping the normal strategy, `serverId` and individual values. "Inherit server value" removes only the selected project exception. Deleting a manual entry clears its global override; project links are saved as unavailable.
