<a name="пакеты-расширений-реализация-и-проверки"></a>

# Extension Packs: Implementation and Testing

[Contributor index](../README.md) · [User manual](../../extensions.md) · [Service contract](../../architecture/extension-packages.md) · [Loader/SDK report](external-extension-loader.md)

The package manager has been released in [v0.6.27](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.27) **14.10.2026**. Changes are made directly to main; There are no new development branches/worktrees/PR. Tag/source - [6394d4f881587697a8abbd5e1e9afbfc372aa7b7](https://github.com/TheAsrada/ChiselCode/commit/6394d4f881587697a8abbd5e1e9afbfc372aa7b7), main implementation commit - 99d58cb. Published 0.6.26 is unchanged. Parallel desktop changes c9e50ac are saved in main with version 0.6.28 and do not apply to source 0.6.27.

<a name="реализованное-поведение"></a>

## Implemented Behavior

General PackageManagementService, bounded folder/streaming STORE/DEFLATE ZIP ingestion, immutable managed versions, separate exact trust, schema 1→2 migration, per-id CAS, journals/commit receipts/reservations/recovery. Production CLI: inspect/install/update/enable/disable/versions/rollback/remove/recover; the old approve/Home-only loader/recovery flag is retained.

Application version leases protect installed/runtime bytes until shutdown/confirmed exit. Crash use remains unknown. Owner markers outside the hash, selected/active/unknown versions are not erased; legacy manual folders are saved. SDK v1, approved EffectPlan, UI/themes/accent and user state installer does not change.

<a name="проверено-на-linux"></a>

## Tested on Linux

- Folder and STORE/DEFLATE ZIP give the same digest. Paths/case collisions/link attributes/CRC/metadata/encryption/truncation are rejected without escape.
- Untrusted install disabled, factory is not executed; source after install has been removed. Exact update/rollback work, denied/stale update saves prior.
- Two separate applications hold v1/v2: remove deferred, graceful process exit allows cleanup, SIGKILL leaves unknown lease and bytes.
- Real SIGKILL on published and registry_committed: the first does not create a selection/trust, the second restores the committed outcome without replay. The check includes the previous 30-second stale storage lock.
- Standalone TS author uses packed public declarations outside checkout; ordinary CLI install/approve/next-startup read tool, ZIP update, rollback, disable/enable/remove work without internal source import.
- Ordinary runOpenTuiAgent: real light/dark previews, draft/focus/theme/accent saved; update takes effect after restart, rollback returns the theme, disable/remove gives fallback without changing the desired preference.

Full suite: **1193 pass, 3 platform skips, 0 fail**, 11092 assertions, 144 files. This is a Linux run, not a Windows/macOS proof. Typecheck/build/compile passed; lint completed without errors (276 warnings, 50 infos). All 14 eval scenarios are successful.

Installed npm and compiled executable executed a new extension-packages-cli fixture: external author with public declarations, actual folder/ZIP, trust, ordinary SDK file tool, update/rollback/disable/remove after removing source. The general command-packaging smoke passed for CLI/TUI, /btw, LSP, worktrees, subagents, background processes, UI and themes. Existing external SDK CLI regression also passed: real read/write/Plan, model/child/background/worktrees, modified asset refusal, raw exit and recovery.

One final run was interrupted by changing the helper module during tests; its results are excluded. The given 1193 passes refer to repetition on unchanged sources. After the last fd-open hardening, targeted package/loader regression was performed; the final source is entirely CI verified below.

<a name="платформенный-ci"></a>

## Platform CI

[CI 38434556225](https://github.com/TheAsrada/ChiselCode/actions/runs/38434556225) checks release source 6394d4f. All three Quality jobs completed successfully, including typecheck/test/lint/eval/build, real external author package, folder/ZIP install, ordinary installed npm and compiled CLI, native UI/themes and previous runtime regressions.

| Platform | Full suite | Assertions | Quality |
| --- | --- | --- | --- |
| Linux | 1193 pass / 3 skips / 0 fail | 11096 | success |
| macOS | 1193 pass / 3 skips / 0 fail | 11102 | success |
| Windows | 1194 pass / 2 skips / 0 fail | 11115 | success |

On each OS, 1196 tests were performed in 144 files. Windows also passed separate real crash/recovery, shell Unicode, child runtime and compiled child UI cancellation checks. Windows/macOS local failed to start; these are the results of CI runners.

The first run of 99d58cb ([38432481348](https://github.com/TheAsrada/ChiselCode/actions/runs/38432481348)) ended in failure on Windows: `/lsp-status` generic exceeded the default 5000 ms, EPERM was registered next to cleanup storage lock; Real Auto LSP received WEB_TIMEOUT when loading Lua backend. At the release source, all five `/lsp-status` scripts passed with the saved assertions and the same timeout; generic - 1279 ms. The cause of a single timeout is not declared proven or corrected by changing the limit.

At attempt 1 release source Real Auto LSP macOS/Windows received WEB_TIMEOUT when loading Bash/C#, respectively. After Quality is completed, only failed jobs are repeated. Result **attempt 2 - success in all six Quality / Real Auto LSP jobs** Windows/macOS/Linux; macOS also tested real SourceKit with Xcode. Timeouts, assertions and backend list are not changed.

Tag v0.6.27 addresses exactly 6394d4f. [Release 38503462415](https://github.com/TheAsrada/ChiselCode/actions/runs/38503462415), attempt 1 — **success in all six jobs**. His own Verify release source: 1193 pass / 3 skips / 0 fail, 11096 assertions, 1196 tests / 144 files. Public release not draft, published by 14.10.2026 at 03:02 UTC. All five assets have the uploaded state:

- chiselcode-0.6.27.tgz - ordinary npm CLI and public SDK declarations;
- ChiselCode-Setup-0.6.27.exe;
- ChiselCode-Setup-0.6.27-macos-arm64.pkg;
- ChiselCode-Setup-0.6.27-macos-x64.pkg;
- ChiselCode-Setup-0.6.27-linux-amd64.deb.

These results refer to the published source 0.6.27. CI of the subsequent main with desktop changes and documentation - a separate run; the success of a published issue does not imply that it will be successful.

A separate commit 6394d4f clarifies `restartRequired`: a known loaded version that matches the desired selection does not require a restart; update/disable/unknown use are required. Checking these states is stored in the package suite.

<a name="native-кадры"></a>

## Native footage

56 sets of TXT captureCharFrame / JSON captureSpans / PNG are located in [docs/assets/extension-packages](../../assets/extension-packages). PNG are built from real spans using the render-terminal-captures.py script; browser/imagegen were not used. The matrix includes 160×50/120×40/80×24/40×12/24×8, light/dark, Unicode/ASCII, details/approval, source failure, update before/after restart, rollback, disable/remove/fallback. Draft/focus and desired theme/accent are checked by assertions. Selected wide/small PNG were reviewed manually; manual review of each file is not claimed.

![Light theme before restart after update](../../assets/extension-packages/ascii/update-before-restart-160x50.png)

[Dark catalog](../../assets/extension-packages/ascii/north-catalog-160x50.png) · [Light catalog 24×8](../../assets/extension-packages/unicode/linen-catalog-24x8.png) · [Real resolution SDK write](../../assets/extension-packages/ui-obsidian-ascii/external-approval-120x40.png) · [Details 24×8](../../assets/extension-packages/ui-obsidian-ascii/external-details-24x8.png).

<a name="документация-и-ограничения"></a>

## Documentation and restrictions

The custom route is separate from the author package/SDK API. Added separate package lifecycle and architecture contracts. Quickstart uses SDK 0.6.26+ for themes; chat.register returns void, DTO returns render. After updating the actual availability, 602 relative file/anchor/image documentation links were checked - 0 issues; git diff --check for documentation changes passed.

No Memory, marketplace/network installer, dependency scripts, full Settings → Extensions or hot unload/sandbox. Synchronous trusted JS can terminate/block the application. Unknown crash use persists and requires checking, not unsafe PID cleanup.
