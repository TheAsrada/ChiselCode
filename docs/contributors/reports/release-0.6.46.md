<a name="выпуск-cli-0646"></a>

# Release CLI 0.6.46

[Materials for participants](../README.md) · [Installation](../../installation.md) · [Interactive mode](../../interactive.md) · [Context diagnostics](../../troubleshooting.md#unknown-context-window)

[CLI 0.6.46](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.46) published by 02.11.2026 at 13:40:14 UTC+05:00 (Asia/Yekaterinburg). Corrected `/compact` after the usual message, added the catalog of exact model IDs, moved the `/cwd` button to the bottom line of the main page. The complete list is in [CHANGELOG](../../../CHANGELOG.md#0646---2026-11-02).

Release source - `e8fa9a76ffdf8eb03c2d84d4d880d5192a38377d` from `main`. Annotated tag `v0.6.46` points to this SHA; tag object is `749e5646eebae9d357dfdb739e53930e709f3929`. The versions of `package.json`, both entries `package-lock.json` and `src/version.ts` are equal to 0.6.46.

<a name="проверки-release-source"></a>

## Release source checks

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41412229044), [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41412228134) and [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/41412228850) passed on the exact release source. All four required Native jobs were completed on the first try. `scripts/verify-release-ci.ts` validated tolerance before creating tag; Release repeated the review via GitHub API.

| Job | Result | Job time |
| --- | --- | ---: |
| Full source, Linux | 1461 pass, 3 skip, 0 fail; 1464 tests in 185 files in 378.15 s; typecheck, lint, eval and additional UI-fixtures passed | 434 s |
| Native Linux | Installed npm/SDK, compiled CLI and OpenTUI passed | 202 s |
| Native macOS | Platform checks of paths, atomic storage and processes; installed/compiled smoke and OpenTUI passed | 452 s |
| Native Windows | Platform set, real updater and shortcuts; installed/compiled smoke and OpenTUI passed | 767 s |

770 s passed from the creation of the Native run to its completion; the sum of the durations of four jobs is 1855 s, or 30 min 55 s runner time. These are measurements from GitHub timestamps API, without speedup estimates. The release workflow completed in 159 s from the creation of run to the update of the final status.

Locally on Windows, 492 quick tests and 37 main, navigation and production startup tests were completed with the local HTTP provider. Typecheck, JS/SDK build and documentation check passed; lint completed without errors, with 412 warnings and 58 information notes. Linux source omissions apply to real Windows CMD/Python and native OS clipboard.

This OpenTUI frame was received on release source via `CHISEL_STARTUP_CAPTURES` and `CHISEL_STARTUP_RECENT=1 bun test tests/integration/project-startup.test.ts`; PNG is exported from `captureSpans` without changing the contents.

![Home OpenTUI 0.6.46 with button /cwd at the bottom](../../assets/release-0.6.46-home.png)

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/41414451837) successfully completed all six jobs. Release API confirmed `v0.6.46`, published state without draft/prerelease and exactly five assets in `uploaded` state. npm package CLI with SDK is published in GitHub Release as archive `chiselcode-0.6.46.tgz`.

All five files have been downloaded; their sizes and local SHA-256 coincided with Release API.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.46-linux-amd64.deb` | 37036690 | `76d6ad8099f577ad49e162a5f8b7b8b18a6ffb0499ee884cb7a7cf0ef8baab9f` |
| `ChiselCode-Setup-0.6.46-macos-arm64.pkg` | 33421095 | `f0aaa84eb71de0f120baa91a9a439ab40d78d59ebbe3e6ff1912864585cbadae` |
| `ChiselCode-Setup-0.6.46-macos-x64.pkg` | 36005258 | `7c48146201cddd71dece72354ca6e7012958be5793696d711e26f051ab0b3763` |
| `ChiselCode-Setup-0.6.46.exe` | 38770298 | `e9256259add6ddb256238023750cea133b1e00159d7ea785e2af0c82ad59c869` |
| `chiselcode-0.6.46.tgz` | 5921256 | `393267f9b03d79a7f22e0bc68f9c58c340c067ded9855a4748539d8ada1b94e4` |

Windows EXE extracted via 7-Zip to a separate folder without running the installer; his payload returned `0.6.46`. The published npm archive is installed separately in offline mode: CLI returned `0.6.46`, declarations extension SDK are present. In both payloads, the local HTTP provider returned the exact ID `deepseek-v4.1-flash-1017` without limits: window 1,000,000 from the catalog, outgoing response limit 393216 and saved context snapshot were checked. `manifest-cli.ts` also confirmed the real cycle API → tool → API and saving the result in both formats.

Local TLS timeout when receiving a report and two assets was eliminated by re-downloading; CI and Release jobs were not restarted. Metadata, tag/source and SHA-256 are verified after successful download.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux; Windows and macOS received platform checks and installed/compiled smoke. Published macOS PKG and Linux DEB after downloading were locally verified by size and SHA-256, but did not run on this Windows computer. A separate launch of macOS Intel binary on Intel Mac has not been confirmed. Manual installation via GUI, physical terminals and native OS clipboard have not been tested.

Windows installer is not signed (`Get-AuthenticodeSignature`: `NotSigned`); macOS packages are not signed or notarized. npm reported `EBADENGINE`: OpenTUI requires Node ≥26.4.0, Node 24.19.0 installed locally. Running npm delivery verified via Bun 1.4.2; normal running via Node was not tested.
