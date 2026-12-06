<a name="выпуск-cli-0649"></a>

# Release CLI 0.6.49

[Participant Materials](../README.md) · [Installation](../../installation.md) · [Menu navigation and frames](menu-keybindings.md)

[CLI 0.6.49](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.49) published by 03.11.2026 at 20:30:14 UTC+05:00 (Asia/Yekaterinburg).

Release source - `a95967724238acba8417ad31c6790f2ae279343d` from the current `origin/main`. Annotated tag `v0.6.49` points to this SHA; tag object is `d5314a760eb11e2b674d5d4ed6e6f6a902d8a0a7`. The versions of `package.json`, both entries `package-lock.json` and `src/version.ts` are equal to 0.6.49. Local changes have been saved; no branches or development worktrees have been created.

The release combines the normal built-in menu navigation and all six entries from `Unreleased`: handling tool arguments, stopping repeated failures, empty total after tools, working without Git, and checking CI completeness. [Full list of changes](../../../CHANGELOG.md#0649---2026-11-03), [menu implementation](menu-keybindings.md), [tool cycle reliability](tool-cycle-reliability.md).

<a name="проверки-release-source"></a>

## Release source checks

The last commit only changes Markdown, so [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/41647492634) was run manually from main with `platform=all`. All six required jobs and steps completed successfully on the exact `a959677`. [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41647467550) also passed. The standard `scripts/verify-release-ci.ts` confirmed clearance before creating the tag; Release repeats this check via GitHub API.

| Job | Result | Job time |
| --- | --- | ---: |
| Full source, Linux | 1517 pass, 3 skip, 0 fail; JUnit validates all 192 test files; typecheck, lint, eval and final UI fixtures passed | 392 s |
| Native Linux | Installed CLI/SDK, compiled CLI, real TS/Python and OpenTUI passed | 166 s |
| Native macOS | 467 pass, 3 skip, 0 fail; installed/compiled smoke and native clipboard passed | 256 s |
| Native Windows, repeat | 469 pass, 1 skip, 0 fail; updater, shortcuts, installed/compiled smoke and native clipboard passed | 712 s |
| LSP lifecycle, macOS | 56 tests in 8 files and installed/compiled menu passed | 139 s |
| LSP lifecycle, Windows | 56 tests in 8 files and installed/compiled menu passed | 154 s |

The first Windows job stopped with `EBUSY` when deleting the isolated folder in `background-cli.ts`; The result of this smoke was not confirmed by the first attempt. The same scenario with a fresh compiled assembly worked locally on Windows. One repetition of only Windows job was completed on the same SHA; five successful jobs saved. On repeat, background smoke and all remaining compiled UI scripts passed. Timeouts and assertions did not change.

The first attempt took 705 s, the repeat after resuming work took 718 s. There was a pause of 4346 s between them; 5769 s (96 min 9 s) passed from the creation of run to the final completion, including this pause. The sum of the durations of the six final jobs is 1819 s; with the first unsuccessful Windows job (700 s) - 2519 s (41 min 59 s). These are GitHub API timestamps measurements and not an estimate of speedup or billable time.

The final Linux lint contains no errors, 416 warnings and 58 infos. The three Linux skips relate to two Windows-only shell scripts and a system clipboard without a desktop display. Three macOS skips - two Windows-only shell scripts and a Linux detached orphan script; Windows only skips the last one. The full affected UI files are included in the platform subset, the quick profile was not extended by runtime fixtures.

<a name="настоящий-интерфейс"></a>

## Real interface

Models, skills, history, Settings/MCP, working copies, helpers and backgrounds use Tab/Shift+Tab, arrows and named actions. Global home keys are preserved; `/help` not returned. React and the pinned OpenTUI 0.5.12 did not change.

The frames are received by a real OpenTUI renderer via native spans with isolated demo data. [Before/after comparison](menu-keybindings.md#real-before-and-after-shots) and [gallery 120×40–32×10](../../assets/menu-keybindings/README.md) save PNG, TXT and JSON.

![Settings with normal navigation, real OpenTUI 80×24](../../assets/menu-keybindings/after-settings-80x24.png)

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/41663512071) completed all six jobs successfully on the same source; The tag source and Native validation were re-verified before publication. From the creation of run to completion, 369 s passed, the sum of the durations of jobs was 326 s. API confirmed `v0.6.49` without draft/prerelease and exactly five assets `uploaded`: four installers and `chiselcode-0.6.49.tgz` with npm package CLI and SDK. The npm archive is published in GitHub Release, not in the npm registry. Subsequent changes to the report do not change the tag and assets.

All five files have been downloaded; local sizes and SHA-256 coincided with Release API.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `chiselcode-0.6.49.tgz` | 5935480 | `b2fc44b397302d3ef9569e481f0897d20b2c0eb75ea2a6f44dc5a639b6f950dc` |
| `ChiselCode-Setup-0.6.49-linux-amd64.deb` | 37045908 | `4e5caecadc03241a9ef765c84fc23d809e7f199c7fa0861b7ce8654f63012fe4` |
| `ChiselCode-Setup-0.6.49-macos-arm64.pkg` | 33433256 | `5fcddbc07585f0b697f228b7ec8aa8f39fa10888510adc9db3614ed28875909d` |
| `ChiselCode-Setup-0.6.49-macos-x64.pkg` | 36018636 | `7098b560c5729adf5ee79f5cf6583aa95d6085eaff3ef93c1dd5458f2b22eda9` |
| `ChiselCode-Setup-0.6.49.exe` | 38779868 | `e9df7e56e651ff98f0afc82eabd0a04ead5494a17e8b2f7c2180b618f28884cb` |

Windows NSIS extracted via 7-Zip to a separate folder without installation. His `chisel-update.new.exe` returned `0.6.49` and passed `manifest-cli.ts`: real API → tool → API → saved session. The npm archive was installed separately with `--offline --ignore-scripts`: CLI returned the same version, extension SDK declarations were present, the same runtime smoke went through Bun 1.4.2.

After publication, the installation, table of contents and menu implementation report were updated. `bun run docs:check` verified 139 pages, 1561 local links and 0 errors; the new report and gallery are accessible from the table of contents.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux. Windows/macOS received platform checks, full affected LSP files and installed/compiled smoke; The system clipboard has been tested on both OSes. Physical terminals and GUI installation of published installers have not been manually verified.

Published macOS PKG and Linux DEB after downloading were compared by size and SHA-256, but did not run on this Windows computer. Running macOS x64 binary on Intel Mac is not confirmed: Release builds it on arm64 runner. Windows ARM64, Linux ARM64 and other distributions do not receive separate coverage here.

Windows installer is not signed (`Get-AuthenticodeSignature`: `NotSigned`); macOS workflow creates PKG without signature or notarization. npm reported `EBADENGINE` for Node 24.19.0 when requiring OpenTUI Node ≥26.4.0; npm delivery has been verified via Bun 1.4.2, execution via Node has not been verified. The separate ChiselCodeDesktop concept has not changed or been released.
