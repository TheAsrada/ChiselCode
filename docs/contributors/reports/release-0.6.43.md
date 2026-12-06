<a name="выпуск-cli-0643"></a>

# Release CLI 0.6.43

[Participant Materials](../README.md) · [Installation](../../installation.md) · [Skills](../../skills.md) · [Installation Architecture](../../architecture/skill-installation.md)

[CLI 0.6.43](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.43) published by 28.10.2026 at 13:03:49 UTC+05:00 (Asia/Yekaterinburg). The release fixes skill installation after incorrect `revision`, default directory selection when name matches, and GitHub error reporting. Details of the behavior are in the [skill manual](../../skills.md#install-via-link-or-command) and [CHANGELOG](../../../CHANGELOG.md#0643---2026-10-28).

Release source - `2fbbebbe881d5243914c2816569dcf498213c0c8` from `main`. The versions of `package.json`, root `package-lock.json` and `src/version.ts` are synchronized. Annotated tag `v0.6.43` was created after the four required jobs were accepted and points to this source; tag object is `13e8c617fc069f23eb1a7134968898b8ceb5935c`.

<a name="проверки-release-source"></a>

## Release source checks

[Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/40652237401), [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/40652226990) and [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/40652227301) passed on the exact release source. Native CI used Bun 1.4.2; all four jobs completed on the first try, without repetitions. Before the tag `verify-release-ci.ts` confirmed the admission; Release re-checked the same source via GitHub API.

| Job | Result | Job time |
| --- | --- | ---: |
| Full source, Linux | 1432 pass, 3 skip, 0 fail; 1435 tests in 180 files in 368.55 s; typecheck, lint, eval and additional UI-fixtures passed | 420 s |
| Native Linux | Installed npm/SDK, compiled CLI and OpenTUI scripts passed | 188 s |
| Native macOS | 416 pass, 3 skip, 0 fail; 419 tests in 49 files in 151.76 s; installed/compiled smoke passed | 361 s |
| Native Windows | 418 pass, 1 skip, 0 fail; 419 tests in 49 files in 390.57 s; real updater, installed/compiled smoke and UI passed | 850 s |

The complete source set was completed once on Linux. Windows/macOS received platform set and delivery checks; overlapping results are not summed. Locally passed 476 quick tests, typecheck, JS/SDK build, documentation check and launch of CLI with version 0.6.43. Lint in CI retains 400 previous warnings and 58 information notes, no blocking errors.

Skill checks confirm null SHA rejection before network and write, `null` support, explicit version save, default directory and full path selection, 422/429 messages, limited JSON error reading, reversal, permissions, SSRF, integrity, and atomic publishing. A separate scenario for compressing the context of extensions was carried out: a small reserve for history is calculated over the current catalog of tools, and automatic and emergency compression are checked explicitly.

From the creation of the Native workflow to the completion of the last job, 854 seconds passed (14 minutes 14 seconds). The total time of jobs is 1819 s (30 min 19 s runner time). These durations refer to this CI run.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/40653831063) completed all six jobs successfully on the first try: source approval, Windows/macOS/Linux builds and npm/SDK, publishing. Release API confirmed `v0.6.43`, absence of draft/prerelease and five assets in `uploaded` state. The npm package is available in GitHub Release as archive `chiselcode-0.6.43.tgz`.

All five published files have been downloaded; their dimensions and SHA-256 coincided with Release API.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.43-linux-amd64.deb` | 37025478 | `5f8121d5a2003477aec77bb5ddca95b62a6dd2a2af07af0fd835e881e9d7b4b7` |
| `ChiselCode-Setup-0.6.43-macos-arm64.pkg` | 33405065 | `b785e405aa277ecdd4d4ca91b8c4fd52a8280309509d1dee77c14e1675c462f5` |
| `ChiselCode-Setup-0.6.43-macos-x64.pkg` | 35992847 | `e1c3c052c36e2bb60fbee4e0c2d68e903786e236f7ca2805cce5e897505dfa1e` |
| `ChiselCode-Setup-0.6.43.exe` | 38757008 | `7e3db85af0ec9feebc6b9578dde494b938cf432e4443a55279b150874b7c5290` |
| `chiselcode-0.6.43.tgz` | 5907865 | `50dea1270428f94bc111967caa637548a9f80b3ad5c35b961126db6b6a2a9ece` |

Linux binary launched from the unpacked temporary DEB; The npm package is installed in a separate temporary directory. DEB manifest, binary and regular CLI returned 0.6.43. Both published deliveries passed `skill-install-cli.ts`: correction of zero SHA to network, selection of `skills/caveman`, HTTPS/TLS/proxy and immediate loading of instructions and help through standard tools. Fixture libraries and projects are isolated from user data.

`update --json` in the published Linux binary confirmed `current: 0.6.43`, `latest: 0.6.43`, `updateAvailable: false` and five assets with the same sizes and checksums. The installed npm package tested the regular CLI, declarations extension SDK and UI composition, built-in `extension-creator`.

The installation guide and report index have been updated since publication. The subsequent commit contains only documentation; tag and release files are linked to the release source above.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux; Windows/macOS have platform checks and smoke delivery. On Linux, the system clipboard without a desktop session and two Windows-only checks CMD/Python are skipped. On macOS, detached orphan and two Windows-only checks are skipped; on Windows - detached orphan.

The CLI installation script uses managed compatible API and real transport; it checks the execution of the tools in the delivery. The quality of responses from live models from different providers is not checked by this script.

macOS installers are compiled for ARM64 runner. The Intel package has been verified by the build; separate launch on Intel Mac and manual GUI run of installers on physical devices were not performed. Installers are not signed; macOS notarization was not performed.
