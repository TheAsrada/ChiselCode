<a name="выпуск-cli-0648"></a>

# Release CLI 0.6.48

[Materials for participants](../README.md) · [Installation](../../installation.md) · [Menu LSP and frames](lsp-menu.md)

[CLI 0.6.48](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.48) published by 03.11.2026 at 11:22:42 UTC+05:00 (Asia/Yekaterinburg). A single code analysis menu opens from the panel, F9 and Settings. General and individual switches are saved immediately, inheritance and manual settings are saved when Off → On, enabling remains lazy. Custom LSP commands have been removed; six instruments and staff permits retained. [Release changes](../../../CHANGELOG.md#0648---2026-11-03).

Release source - `cd4bd74c33cc2d626131d243a36aa504063c6dd0` from `main`. Annotated tag `v0.6.48` points to this SHA; tag object is `361ebf8b8dd03eacbe0d9b6ecd23c4f68dc78e4e`. The versions of `package.json`, both entries `package-lock.json` and `src/version.ts` are equal to 0.6.48. Subsequent documentation changes do not change tag and assets.

<a name="проверки-release-source"></a>

## Release source checks

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41586627512), [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41586627515) and [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/41586628314) are successful on the exact source. The regular `scripts/verify-release-ci.ts` confirmed six required jobs before creating the tag; Release repeated the review via GitHub API.

| Job | Result | Job time |
| --- | --- | ---: |
| Full source, Linux | 1476 pass, 3 skip, 0 fail; typecheck, lint, eval and final UI fixtures passed | 328 s |
| Native Linux | Installed npm/SDK, compiled CLI, real TS/Python and OpenTUI passed | 219 s |
| Native macOS | Platform set, installed/compiled CLI and native OpenTUI passed | 267 s |
| Native Windows, repeat | 429 pass, 1 skip, 0 fail; real updater/shortcuts, installed/compiled smoke and OpenTUI passed | 855 s |
| LSP lifecycle, macOS | 56 tests in 8 files and installed/compiled menu passed | 116 s |
| LSP lifecycle, Windows | 56 tests in 8 files and installed/compiled menu passed | 199 s |

The first Windows job of this source passed all 429 source checks, then Chocolatey received HTTP 504 while preparing NSIS. Updater apparently failed due to missing `makensis`. One repetition of only Windows job was completed on the same SHA; five successful jobs saved. On repeat, the preparation, the real replacement of EXE and the rest of the tests passed. Deadlines and assertions have not changed.

From creation of Native run to completion, including replay, 1513 s (25 min 13 s) passed. The sum of the durations of the six final jobs is 1984 s; together with the first unsuccessful Windows job (577 s) - 2561 s (42 min 41 s). These are GitHub API timestamps measurements and not a speedup estimate or rounded billable time. Release completed in 154 s.

A previous [Native run on `49fed85`](https://github.com/TheAsrada/ChiselCode/actions/runs/41476297119) revealed a deprecated wait for text when Off and two scripts that used LSP's local search to navigate between Settings sections. They are reproduced and corrected on Windows: the transition uses Shift+Tab → Ctrl+F with checking the owner of the input; the top field receives mouse focus. His macOS jobs didn't get runners due to capacity constraints. This run was not used to allow release. Details of local checks and corrections are stored in the [implementation report](lsp-menu.md#checks).

A separate [LSP catalog](https://github.com/TheAsrada/ChiselCode/actions/runs/41476304340) passed on `49fed85735da939e6a11b123ba2c5646ff01d8a3`: 17 external backends on Linux/Windows/macOS and SourceKit on macOS. The backend source did not change after this. Jobs took 259/628/373 seconds, respectively, the entire run took 679 seconds. The directory checks the available capabilities: for Kotlin the symbols response is confirmed, the diagnostics in this fixture remains `unavailable`; `observed` results are not announced `current`.

Locally on Windows passed 492 quick tests, affected runtime/UI files, typecheck, build, lint without errors and documentation. Lint stores 417 warnings and 58 informational notes. Real TS/Python/Lua, unprovision/initialize/request, cleanup with failure and retry, permissions, owner fences, revisions and foreign configuration sections are checked by real scenarios, without the fast network fixtures extension.

<a name="настоящий-интерфейс"></a>

## Real interface

After fixing the release source `cd4bd74`, the production OpenTUI fixture was re-executed, preserving the native spans and text; PNG is exported by standard `render-terminal-captures.py`. Tested three inputs, switches, direct `ui_tool`, approval/checkpoints, manual form, conflicts, server errors and cleanup. [Full Design Gallery](lsp-menu.md#real-opentui) contains both themes and sizes up to 24x8.

![Code analysis menu from release source 0.6.48, real OpenTUI 120×40](../../assets/release-0.6.48-lsp.png)

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/41589228411) completed all six jobs successfully. API confirmed `v0.6.48` without draft/prerelease and exactly five assets `uploaded`. The npm package CLI with SDK is published in GitHub Release as `chiselcode-0.6.48.tgz`.

All five files have been downloaded; local sizes and SHA-256 coincided with Release API.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `chiselcode-0.6.48.tgz` | 5929841 | `3295da35954fb5ec0f8aa987527ba66b6d1e1ae9b8196a936bda3ff844844e1c` |
| `ChiselCode-Setup-0.6.48-linux-amd64.deb` | 37047944 | `a23a1b7423a0acb6e0cd6721c5f859efad002ac1e3d0dc0679c234d162d411ac` |
| `ChiselCode-Setup-0.6.48-macos-arm64.pkg` | 33428049 | `2d511b82aebbf86e6c228d3941a1f4c59beb7d3def743224b39df066c7cff22f` |
| `ChiselCode-Setup-0.6.48-macos-x64.pkg` | 36010902 | `a622aa1e7fd88f7cabb89525bf1be64920f97c450160908b6534f41e3334a939` |
| `ChiselCode-Setup-0.6.48.exe` | 38774377 | `15876cc09625ec7748f46a051f7ebbff85e8dc151b3cadd7b14543f68db2494d` |

Windows NSIS extracted via 7-Zip to a separate folder without installation. His `chisel-update.new.exe` returned `0.6.48` and passed `manifest-cli.ts`: real API → tool → API → saved session. The npm archive was installed separately with `--offline --ignore-scripts`: CLI returned the same version, extension SDK declarations are present, the same runtime smoke has passed.

After publication, the installation, table of contents, implementation report and release instructions were updated. `bun run docs:check` verified 133 pages, 1503 local links and 0 errors; the new report and frame are accessible from the table of contents.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux. Windows/macOS received platform checks, full affected LSP files and installed/compiled smoke. The three Linux skips relate to the two Windows-only scripts and the opt-in system clipboard; Windows subset also does not include opt-in clipboard. Physical terminals, native OS clipboard and GUI installation of published installers have not been manually tested.

Published macOS PKG and Linux DEB after downloading were compared by size and SHA-256, but did not run on this Windows computer. Running macOS x64 binary on Intel Mac is not confirmed: Release builds it on arm64 runner. Windows ARM64, Linux ARM64 and other distributions do not receive separate coverage here.

Windows installer is not signed (`Get-AuthenticodeSignature`: `NotSigned`); macOS workflow creates PKG without signature or notarization. npm reported `EBADENGINE` for Node 24.19.0 when requiring OpenTUI Node ≥26.4.0; npm delivery has been verified via Bun 1.4.2, execution via Node has not been verified. React and pinned dependencies are preserved; the separate ChiselCodeDesktop concept was not changed or released.
