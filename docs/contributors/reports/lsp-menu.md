<a name="меню-анализа-кода-реализация-и-проверки"></a>

# Code Analysis Menu: Implementation and Checks

[Materials for participants](../README.md) · [Decision made](../../architecture/lsp-menu.md) · [Custom route](../../interactive.md#code-analysis-lsp)

The sources for CLI 0.6.48 implement a single panel/F9/Settings route, general and individual switches, inheritance, root cards and diagnostics, a manual form with separate saving, direct `ui_tool` and deletion of custom LSP commands. React and pinned dependencies are preserved.

<a name="настоящий-opentui"></a>

## Real OpenTUI

The frames are obtained from the production script `tests/fixtures/tui-lsp-settings.ts` through `captureCharFrame()` and `captureSpans()`. PNG are exported by `scripts/render-terminal-captures.py` without changing the text and colors of the renderer. The set includes 120x40, 80x24, 40x12 and 24x8, dark and light themes, overview, shutdown, card, server error and unfinished form.

![Real menu review LSP, dark theme, 120×40](../../assets/lsp-menu/overview-120x40.png)

| Size | Dark theme | Light theme | Native spans |
| --- | --- | --- | --- |
| 120×40 | [Review](../../assets/lsp-menu/overview-120x40.png) | [Review](../../assets/lsp-menu/overview-paper-120x40.png) | [JSON](../../assets/lsp-menu/overview-120x40.json) · [text](../../assets/lsp-menu/overview-120x40.txt) |
| 80×24 | [Review](../../assets/lsp-menu/overview-80x24.png) | [Review](../../assets/lsp-menu/overview-paper-80x24.png) | [JSON](../../assets/lsp-menu/overview-80x24.json) |
| 40×12 | [Review](../../assets/lsp-menu/overview-40x12.png) | [Review](../../assets/lsp-menu/overview-paper-40x12.png) | [JSON](../../assets/lsp-menu/overview-40x12.json) |
| 24×8 | [Review](../../assets/lsp-menu/overview-24x8.png) | [Review](../../assets/lsp-menu/overview-paper-24x8.png) | [JSON](../../assets/lsp-menu/overview-24x8.json) |

Individual states: [disabled](../../assets/lsp-menu/off-120x40.png), [running server](../../assets/lsp-menu/card-running-120x40.png), [diagnostics](../../assets/lsp-menu/diagnostics-120x40.png), [error](../../assets/lsp-menu/server-error-120x40.png), [error in light theme](../../assets/lsp-menu/server-error-paper-120x40.png), [unfinished form](../../assets/lsp-menu/form-draft-120x40.png), [native input 24×8](../../assets/lsp-menu/form-input-24x8.png), [conflict](../../assets/lsp-menu/form-conflict-120x40.png).

<a name="проверки"></a>

## Checks

On Windows, spot checks confirmed strict schemas and patches, saving argv/trust after Off → On, revisions conflicts, shared preparation, canceling initialize/request, real TS/Python/Lua and disabling only Python. Production OpenTUI checks three inputs, native input and resize, direct queue with approval/checkpoints, absence of model requests, trust revocation, real failed initialize and saving the form in case of conflict.

Checks for canonical aliases and workspace escapes use a real directory junction on Windows; assertions are saved without requiring the file symlink privilege. General coverage of queue, Plan/deny/Dont Ask, owners and cancellations remains in `lsp-runtime.test.ts`, `ui-tools-runtime.test.ts` and existing TUI command tests. Desktop fixture uses a real status tool and saved history instead of a remote command; public protocol has not been changed.

The first local launch of LSP files failed with a preparation error: external TLS/TS have not yet been installed. After `bun scripts/prepare-lsp-tests.ts` the scripts are executed with the dependencies fixed. Fixed UI-fixtures expect actual input, state and written bytes with finite deadlines.

On Windows, the fast profile completed 492 tests without errors; typecheck and JS/SDK build passed. In the extended run, 100 checks passed, two required fixture fixes: TS intentionally uses one workspace entry, so the individual root checks were moved to the real Pyright; sequential filling of LRU exceeded 30 seconds. The preparation of 65 real documents is now done in groups of four with the same policy/byte checks, didClose, cap and stale assertions. Full service/runtime/multilingual files after the fix passed: 32 tests, 108.98 s; LRU - 17.07 s. Deadline and production limits were not increased.

Compiled Windows CLI returned 0.6.48 and went through real TS/Python scripts. Compiled menu smoke tested three inputs, queue, approval, checkpoints and cleanup without external test runtime. The npm package is installed separately from the archive; version, SDK declarations and manifest runtime have passed. Stuck network fetch npm metadata stopped; installation from local cache has completed. npm warned about Node ≥26.4.0 for OpenTUI; execution is verified via Bun 1.4.2. When preparing the installed UI bundle, the need for `--outdir` for several assets was discovered; smoke and CI use this method, including real gzip payload.

The skills are established from sources fixed in AGENTS.md. `skillfish` stuck on npm metadata permission; `opentui-design` is derived from the same akiojin/skills via `skills`. React/API, Input, Navigation, State, Adaptation Sizing, Testing, and Visual Hierarchy instructions have been read; application dependencies are preserved.

The first Native run on `49fed85` found three errors in the full Linux set: the context check expected the same “Files have not yet been checked” when explicitly Off, and two Settings scripts used a local search for servers to navigate to other sections. They are reproduced on Windows. The Off check now requires an accurate shutdown message; going to the general search uses Shift+Tab → Ctrl+F with checking the owner of the native input. Clicking the top margin also sets shell focus. Assertions MCP, skills, drafts, permissions and lack of model requests saved; deadlines have not been increased.

Windows native subset confirmed the same Settings error; the remaining 427 tests passed. Two macOS jobs of the first Native run did not receive a runner and were canceled by GitHub with a message about capacity constraints for arm64. A separate [LSP catalog](https://github.com/TheAsrada/ChiselCode/actions/runs/41476304340) on `49fed85` ran on Linux, Windows and macOS, including SourceKit on macOS; subsequent fixes relate to the focus of the UI and fixtures, the backend does not change.

CLI 0.6.48 [published](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.48) from `cd4bd74c33cc2d626131d243a36aa504063c6dd0`. Six required Native jobs, Release and published Windows/npm payload checks have passed. [The](release-0.6.48.md) release report contains results, one Windows network replay, checksums, final source frame, and unverified platforms.
