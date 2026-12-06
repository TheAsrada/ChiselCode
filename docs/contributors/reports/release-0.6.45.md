<a name="выпуск-cli-0645"></a>

# Release CLI 0.6.45

[Materials for participants](../README.md) · [Installation](../../installation.md) · [Interactive mode](../../interactive.md)

[CLI 0.6.45](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.45) posted by 02.11.2026 at 06:32:31 UTC. Added manual command `/compact`, removed duplicates `/new`, `/sidebar`, `/mode`, `/ask` and `/auto`; Fixed repeated auto-compression of the restored session. Details are in [CHANGELOG](../../../CHANGELOG.md#0645---2026-11-02).

Release source - `b742391c31c10266dc9fd581e03d87068d38d06c` from `main`. Annotated tag `v0.6.45` points to this SHA. Versions `package.json`, `package-lock.json` and `src/version.ts` are equal to 0.6.45.

<a name="проверки-release-source"></a>

## Release source checks

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41399040138) and [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41399040140) have been released to release source. [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/41399058355) completed all four required jobs: full source set on Linux - 1460 pass, 3 skip, 0 fail in 185 files; native smoke on Linux, macOS and Windows - successful. `scripts/verify-release-ci.ts` confirmed these jobs to the exact SHA before creating the tag; Release repeated the check.

Locally on Linux: 27 point tests and 492 quick tests passed; typecheck, lint without errors, JS/SDK build, compiled CLI, npm archive installation and documentation check passed. Real OpenTUI frame with command hints received via `CHISEL_COMMAND_PREVIEW=1 bun test tests/unit/opentui-spike.test.tsx --test-name-pattern 'slash suggestions keep'`. `/plan`, Shift+Tab and F4 are visible in the frame. Lint reported 412 warnings and 58 informational notes, with no errors.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/41400280293) completed all six jobs. Release API confirmed `v0.6.45`, published state without draft/prerelease and exactly five assets in `uploaded` state. All five files have been downloaded; dimensions and local SHA-256 coincided with Release API.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.45-linux-amd64.deb` | 37038184 | `431b612d1329a09adb0e71c6e6c9b1566d1bd5a03203b24992350ec9c301f88c` |
| `ChiselCode-Setup-0.6.45-macos-arm64.pkg` | 33420881 | `ae39d8cf75f20960a94ad14d23b7a7c624dd86c2da5b0278bcdb1ed285df340c` |
| `ChiselCode-Setup-0.6.45-macos-x64.pkg` | 36004938 | `710d12b06367c52e215a4d4b1b5400e016fc46db9564f4593a8a6a004a207bf9` |
| `ChiselCode-Setup-0.6.45.exe` | 38766762 | `a05efbbade632c49785bdcd0c42d909ed46319b47ae85018e6cb0d1ac1e26c2d` |
| `chiselcode-0.6.45.tgz` | 5920879 | `b74e1fdb217f55ee44591066f8aef79165edc8b9308844be927564a8f248b902` |

The published DEB was extracted to a separate folder: its binary returned `0.6.45`. The published npm archive is installed separately in offline mode: CLI returned `0.6.45`, declarations extension SDK are present.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux; Windows and macOS received platform checks and installed/compiled smoke. The downloaded Windows EXE and macOS PKG are compared here by size and SHA-256, but after publication they were not launched locally; their assembly and testing was performed by the Release workflow. macOS Intel binary is built on ARM64 runner, without a separate launch on Intel Mac. Manual installation via GUI and physical terminals have not been tested. Windows installer and macOS packages are not signed or notarized.
