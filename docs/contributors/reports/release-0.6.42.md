<a name="выпуск-cli-0642"></a>

# Release CLI 0.6.42

[Participant Materials](../README.md) · [Installation](../../installation.md) · [Skills](../../skills.md) · [Installation Architecture](../../architecture/skill-installation.md)

[CLI 0.6.42](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.42) published by 25.10.2026 at 22:47:48 UTC+05:00 (Asia/Yekaterinburg). The release adds standard installation of external skills using the `npx skills add … --skill …` link or command, checking packages and reading skill help files in the same task. The documentation is divided into user manuals, architecture and reports; local links and navigation are checked by a separate Docs CI.

Release source - `ab847af6bcf9fd1cd9cd5ecd8b093c9d7dd3ded6` from `main`. The versions of `package.json`, root `package-lock.json` and `src/version.ts` are synchronized. Annotated tag `v0.6.42` is created after successful admission of the four required jobs and points to this source; tag object is `6aea0f6472e67d06459cf8beab7ec0eaf206415d`.

<a name="проверки-release-source"></a>

## Release source checks

[Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/40216822538), [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/40216820796) and [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/40216820771) passed on the exact release source. Native CI used Bun 1.4.2; all four jobs completed the first time, without repetitions. Before the tag `verify-release-ci.ts` confirmed the admission; Release re-checked the same source via GitHub API.

| Job | Result | Job time |
| --- | --- | ---: |
| Full source, Linux | 1415 pass, 3 skip, 0 fail; 1418 tests in 180 files in 282.59 s; typecheck, lint, eval and additional source UI-fixtures passed | 326 s |
| Native Linux | Installed npm/SDK, compiled CLI and OpenTUI scripts passed | 180 s |
| Native macOS | 399 pass, 3 skip, 0 fail; 402 tests in 49 files in 152.65 s; installed/compiled smoke passed | 388 s |
| Native Windows | 401 pass, 1 skip, 0 fail; 402 tests in 49 files in 382.94 s; real updater, installed/compiled smoke and UI passed | 821 s |

The complete source set was completed once on Linux. Windows/macOS received platform set and delivery checks. Overlapping results are not summed. Locally, 471 quick tests, release clearance and provider documentation consistency checks, typecheck, lint, JS/SDK build and launch of CLI with version 0.6.42 were passed. Lint retains 401 previous warnings and 58 informational notes, no blocking errors.

Skill tests include source selection, commit commit, blob integrity, binaries, undoing parallel downloads while preserving the root cause, conflicts, portable paths, network permissions, and reading instructions/help in one task. Installed and compiled CLI on three OS went through the usual HTTPS/TLS/proxy script with an isolated library.

From the creation of the Native workflow to the completion of the last job, 824 seconds passed (13 minutes 44 seconds). The total time of jobs is 1715 s (28 min 35 s runner time). These durations refer to CI.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/40217954076) completed all six jobs successfully: source approval, Windows/macOS/Linux builds and npm/SDK, publishing. Release API confirmed `v0.6.42`, absence of draft/prerelease and five assets in `uploaded` state. The npm package is published in GitHub Release as archive `chiselcode-0.6.42.tgz`.

All five published files have been downloaded; their dimensions and SHA-256 coincided with Release API.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.42-linux-amd64.deb` | 37031872 | `5452e26b7608a5913b1fcdb7e542979e38b49b01d9d57ecdecd92a601aeaf6ab` |
| `ChiselCode-Setup-0.6.42-macos-arm64.pkg` | 33401866 | `4a0bf84d1c28ae2fb87de635ff9618359ba9b5fd868b27fd055908f635e7d558` |
| `ChiselCode-Setup-0.6.42-macos-x64.pkg` | 35988561 | `cffd7bf1aab2d6682a518791a7f82f27214e56bb99b528687afc388cf2eafc43` |
| `ChiselCode-Setup-0.6.42.exe` | 38757765 | `e2714b234265b48e242114ddf443d62b8aeb22bff24dcc761fbe277b6530eb54` |
| `chiselcode-0.6.42.tgz` | 5904694 | `df76b68f396f2c930d699ba9479c6b07c190eaf7122829340f068f09b4329de0` |

Linux binary launched from the unpacked temporary DEB; The npm package is installed in a separate temporary directory. DEB manifest, binary and regular CLI returned 0.6.42. Both published deliveries passed `skill-install-cli.ts`: HTTPS-download, pinned snapshot, saving binary asset and reading instructions/help in the same task.

`update --json` in the published Linux binary confirmed `current: 0.6.42`, `latest: 0.6.42`, `updateAvailable: false` and five assets with the same sizes and checksums. The npm archive contains the usual CLI, declarations extension SDK and UI composition, built-in `extension-creator`.

Since publication, the installation guide, skills help, and report index have been updated. The subsequent commit contains only documentation; tag and release files are linked to the release source above.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux; Windows/macOS have platform checks and smoke delivery. On Linux, the system clipboard without a desktop session and two Windows-only checks CMD/Python are skipped. On macOS, detached orphan and two Windows-only checks are skipped; on Windows - detached orphan.

macOS installers are compiled on ARM64 runner `macos-26-arm64`. The Intel package has been verified by the build; separate launch on Intel Mac and manual GUI run of installers on physical devices were not performed. Installers are not signed; macOS notarization was not performed.
