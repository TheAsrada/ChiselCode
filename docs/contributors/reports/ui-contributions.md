<a name="ui-contributions-реализация-и-проверки"></a>

# UI contributions: implementation and checks

[Materials for participants](../README.md) · [Contract](../../architecture/ui-contributions.md) · [Help](../../interface-contributions.md)

Implementation base: main `9e4e62cb896cb508e553e23524ef1e21e714865b`, package 0.6.23, OpenTUI 0.5.12. All changes and commits are made directly in main, without development branches/worktrees and PR. Memory is deferred, loader/install/trust and external SDK belong to the next stage. [Release 0.6.24 published](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.24) **12.10.2026 at 20:08:04 UTC**.

<a name="изменения"></a>

## Changes

- Registry and typed schemas are included in the existing host lifecycle: staged/sealed activation, capture, limits, rollback, disposal.
- Owner bindings separate workspace LSP cache from conversation tasks/children; late results and revisions fenced.
- Production LSP, Background Tasks and subagent status/navigation use registered slots. Generic details and own-tool actions work through the usual native renderer and policy/checkpoint path.
- Menu saves Enter consumption, adds Space activation and selection by stable key. Details uses bounded rows/pages/search, a separate input owner and focus recovery.
- UI DTO sanitation precedes cache/events. Saved cards remain readable; unavailable extension view is not a replay tool.

The changes are concentrated in `src/extensions/ui*.ts`, lifecycle/contracts/index and builtin consumers, LSP cached projection, `src/ui/extension-ui.ts`, native details/status/sidebar consumers and application tool queue. Process backend of background tasks is saved.

<a name="реальные-проверки"></a>

## Real checks

An independent linked fixture is launched through the ordinary `runOpenTuiAgent`: three slots, Space, details, pagination, small screen, normal approval, real file entry, Session checkpoint and disposal. Its code is not included in default extensions and does not create a production slash command.

Core tests check namespaces, seal/late/duplicate/rollback, owner caches, late results, monotonic revisions, sanitized limits and 20 bind/dispose cycles. UI tool runtime checks Plan, deny, guards, schema and background resource fence. Passive LSP scenario gets real TypeScript diagnostic, then marks cached data stale after workspace revision; page does not trigger reparse.

Release source commit: **`342444486b28ad8694c42363b9a57f134e3aa519`**, directly in main. [CI 38298393448](https://github.com/TheAsrada/ChiselCode/actions/runs/38298393448) completed successfully in all six Quality / Real Auto LSP jobs.

Tag `v0.6.24` points to this source. [Release 38301457001](https://github.com/TheAsrada/ChiselCode/actions/runs/38301457001) completed successfully: source verification, Linux/macOS/Windows installers and publication. Release has `draft=false`, `prerelease=false`; all four assets have the status `uploaded`:

| Installer | File | Size, bytes |
| --- | --- | --- |
| Windows x64 | ChiselCode-Setup-0.6.24.exe | 38 637 006 |
| macOS arm64 | ChiselCode-Setup-0.6.24-macos-arm64.pkg | 33 216 811 |
| macOS x64 | ChiselCode-Setup-0.6.24-macos-x64.pkg | 35 811 065 |
| Linux amd64 | ChiselCode-Setup-0.6.24-linux-amd64.deb | 36 895 988 |

| CI Platform | Complete set | Real Auto LSP | Distribution |
| --- | --- | --- | --- |
| Linux | 1148 pass, 3 skips, 0 failures | success | installed/compiled CLI and native TUI: success |
| macOS | 1148 pass, 3 skips, 0 failures | success, including SourceKit | installed/compiled CLI and native TUI: success |
| Windows | 1150 pass, 1 skip, 0 failures | success | early compiled cancellation, installed/compiled CLI/TUI and updater installer: success |

On each platform, the complete set contains **1151 tests / 136 files**. Local Linux full run: **1148 pass, 3 platform skips, 0 failures**. Typecheck passed; lint: 185 warnings, 15 infos, 0 errors; eval: 14/14 in each Quality job. Focused UI/LSP/policy/clipboard, real Session FIFO/cross-process locks and installed/compiled harness were tested separately. Windows/macOS verified by CI rather than local Linux run.

Previous docs HEAD 0.6.23 CI `38256388828` failed with Windows Quality failure due to a 5 second timeout legacy Session migration fixture; it is not declared successful. Fixture budget increased to 15 seconds while maintaining real migration and checks of originals. CI release source 0.6.23 `38252417038` and Release `38255473690` remain confirmed successful runs.

Intermediate CIs `38284054866` and `38285918369` detected premature reading of the Session checkpoint in the compiled fixture and too short filesystem budgets Windows fixtures. The checks now wait for the real terminal tool result; cleaning 64 ignored LSP documents is checked against consecutive standard bounded context boundaries. Production budget 250 ms has not been increased, eager UI scan has not been added. Fixture for creating and reading 500 provider manifests received 20 seconds instead of the general five; Completeness and search checks are retained.

Intermediate Windows Quality `38288302079`, `38291014306` and `38294718993` did not pass the late installed/compiled child cancellation scenario; they are not declared successful. Diagnostics localized waiting for checkpoint after cancellation. Runtime publishes a terminal outcome after the resources are freed, shows the completion stage, maintains a recovery fence in case of a copy freeing error, and does not replace failed cleanup with a normal cancellation. Early and late compiled cancellation paths passed in the final Windows CI. CI expectations are limited: Quality - 35 minutes, shell and early compiled child smoke - 3 minutes each.

A later compiled Windows script additionally localized waiting for a checkpoint after cancellation. Checkpoint of one Session is serialized; same-process storage writers use FIFO before the old cross-process file lock. Release wait is limited, owner token and recoverable guard checks are preserved. Real file checks confirm FIFO, the absence of lost records and waiting for lock by a separate Bun process.

This final report and release availability are updated with a separate commit in main after publication; tag didn't move. The new docs HEAD is not declared to have passed CI until the result of its own workflow. The confirmed checks above refer to the release source.

<a name="кадры-и-воспроизведение"></a>

## Stills and playback

Saved **91 native capture triplets** in `docs/assets/ui-contributions`: 80 frames of five sizes 160×50 / 120×40 / 80×24 / 40×12 / 24×8 in four themes and Unicode/ASCII, two frames of the owner change and nine frames of the real background process. Additional frames show context/menu, approval, unavailable and status overflow. Generation - actual `captureCharFrame` / `captureSpans`, PNG renderer `scripts/render-terminal-captures.py`; browser/imagegen layouts are not used.

Manually reviewed PNG each size:

- [160×50, Obsidian ASCII](../../assets/ui-contributions/obsidian-ascii/production-details-160x50.png).
- [120×40, Paper Unicode](../../assets/ui-contributions/paper-unicode/production-details-120x40.png).
- [80×24, Graphite ASCII](../../assets/ui-contributions/graphite-ascii/production-details-80x24.png).
- [40×12, Ember Unicode](../../assets/ui-contributions/ember-unicode/production-details-40x12.png).
- [24×8, Obsidian Unicode](../../assets/ui-contributions/obsidian-unicode/production-details-24x8.png).

On all sizes title/list and "Back" are available; the small surface reduces unimportant information. Native owner-switch test performs 20 open/close/switch cycles of two conversations of one root and the other root, checks late page cancellation, saving of drafts and absence of growth of keyboard/resize/service subscribers.

We also manually reviewed [another root with a saved draft](../../assets/ui-contributions/owner-switch/other-owner-120x40.png), [native window of the present process](../../assets/ui-contributions/background-production/graphite-unicode-ordinary-tui-120x40-background-popup.png) and [its compact version 24×8](../../assets/ui-contributions/background-production/graphite-unicode-ordinary-tui-24x8-background-popup.png). Process fixture checks for live output, paused follow, selected stop, and return to running main chat.

```sh
bun test tests/unit/extension-ui.test.ts tests/integration/ui-tools-runtime.test.ts
bun tests/fixtures/tui-ui-contributions.ts
bun test tests/integration/lsp-runtime.test.ts -t 'registered passive LSP'
bun tests/fixtures/command-packaging.ts
# Дополнительные реальные кадры; JSON затем преобразуется штатным PNG renderer.
CHISEL_UI_OWNER_CAPTURES=docs/assets/ui-contributions/owner-switch bun test tests/unit/opentui-ui-bindings.test.tsx
CHISEL_CAPTURE_DIR=docs/assets/ui-contributions/background-production CHISEL_CAPTURE_THEME=graphite CHISEL_CAPTURE_UNICODE=1 bun tests/fixtures/tui-background.ts
```

Package harness successfully executed the same linked fixture with ordinary modules in the installed npm bundle and compiled executable on all three OSes. Installed/compiled smokes /btw, worktrees, LSP, subagents and real Background Tasks processes are saved. Headless CLI does not subscribe to UI providers. These checks are not publishing the package to the npm registry.

Limitations: trusted in-process callback does not have CPU/OS isolation; snapshot timeout cooperative. Generic view stores limited plain pages; streaming task logs remain the existing viewer. There is no installation of any arbitrary package or Memory in this release.

[Return to materials for participants](../README.md)
