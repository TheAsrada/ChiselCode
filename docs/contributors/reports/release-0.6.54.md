<a name="выпуск-chiselcode-cli-0654"></a>

# Release ChiselCode CLI 0.6.54

[Materials for participants](../README.md) · [Installation CLI](../../installation.md) · [Background tasks](../../background-tasks.md)

Release [CLI 0.6.54](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.54) is built from commit [6d1a2e10f751e7d43c5c83f377821f9e0d7d14d6](https://github.com/TheAsrada/ChiselCode/commit/6d1a2e10f751e7d43c5c83f377821f9e0d7d14d6).

<a name="исправление"></a>

## Correction

On Linux, GNU `timeout` creates an additional group within a shell session. Supervisor takes into account all groups in this session and checks the tree after the shell exits and the output channels are closed. Confirmed completion allows you to continue working with the project. If termination is not confirmed, the local and interprocess coordinators save the resource and return `BACKGROUND_RECOVERY_REQUIRED` with status `cleanup_unknown`. Viewing and managing the task is tied to the original owner.

Locally on Linux x64, the `timeout 3 sleep 0.4; printf done` script before the fix gave exit 0 and `cleanup_unknown`. After the fix, the integration test checks for reading by the second session, stopping the group by the ChiselCode deadline, and maintaining the lock in a separate session of the child. The local CLI test with the SSE provider tested reading the file from the second process and through the readonly assistant on the source code, the compiled binary and the isolated npm archive. Updated background task help, architecture, diagnostics and CHANGELOG. [Playback](../testing.md#normal-changes).

The release also included a pixel-by-pixel display of the main logo. Footage of real OpenTUI in Foot shows the result in the Paper and Obsidian themes. [Logo check](../../assets/logo-linux/README.md#coder-mini-pixel-by-pixel-output).

<a name="проверки-перед-тегом"></a>

## Checks before tag

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/43473543672) and [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/43473543997) are successful. The script `verify-release-ci.ts` confirmed the six required jobs and steps [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/43473543735) on the release source.

| Platform | Result |
| --- | --- |
| Linux x64 | Full source, 1594 passed, 3 skipped, 0 failed, 203 files. JUnit has been verified to be complete. Successfully installed/compiled CLI and SDK, Linux package/curl lifecycle and native OpenTUI smoke. |
| macOS arm64 | Platform set, 535 passed, 3 skipped, 0 failed, 69 files. Successful LSP, installed/compiled CLI and SDK, native OpenTUI smoke. |
| Windows x64 | Platform set, 537 passed, 1 skipped, 0 failed, 69 files. Successful LSP, installed/compiled CLI and SDK, native OpenTUI smoke, updater and shortcuts. |

The first [macOS smoke](https://github.com/TheAsrada/ChiselCode/actions/runs/43473543735/job/132051363800) was canceled by GitHub without running the steps: the hosted runner did not receive the job after several attempts. [Repeat of only this job](https://github.com/TheAsrada/ChiselCode/actions/runs/43473543735/job/132060796108) passed on the same SHA, the other five results were saved.

Locally on Linux, 47 related tests with two Windows passes, 528 quick tests, typecheck, lint, assembly and documentation checking were completed.

<a name="публикация"></a>

## Publication

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/43478400020) successfully compiled and published six installers, a portable Linux archive, `install.sh`, Homebrew/AUR recipes, npm archive CLI with SDK and `SHA256SUMS`.

| File | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-0.6.54-linux-x64.tar.gz` | 46381414 | `dd2f313b5a5e27b299d108a25d6a959904cab70aecf5e21472918071f7bee7bd` |
| `ChiselCode-Setup-0.6.54-linux-amd64.deb` | 39444108 | `37839c3bc0db10f3a91902e633933ced24816cde013f57901b09a16add37c2f0` |
| `ChiselCode-Setup-0.6.54-linux-x86_64.pkg.tar.zst` | 45484450 | `77e7e58dc09b76699b0ad9526b1bd7c54fd4295601deed7ff266e06edac6c57a` |
| `ChiselCode-Setup-0.6.54-linux-x86_64.rpm` | 45618284 | `a3f381fe6fca0fe3a98e846bb3651583bc49a803096828fad0aa672263a90783` |
| `ChiselCode-Setup-0.6.54-macos-arm64.pkg` | 33461721 | `7c634979655adb080f93954ec5de72541b012c0c0a64c4339fc45968463a7647` |
| `ChiselCode-Setup-0.6.54-macos-x64.pkg` | 36045630 | `8f0846fcd100eb64d5fc472694b79b6e86cf44c0b245c63679d643e48a1078b1` |
| `ChiselCode-Setup-0.6.54.exe` | 38792781 | `81abb788a6f5fc99439229d4dd2486320c7a4a47cd056f90d22153a7b658ae72` |
| `SHA256SUMS` | 1073 | `d262b4866f7af69e376a263626173f6221fd962eb789e92e2f0fb25f8b53947d` |
| `chiselcode-0.6.54-aur.tar.gz` | 715 | `061704d4310fd05c2be78e4c1d913abe237975e8425dd92067ff4850948476dd` |
| `chiselcode-0.6.54.tgz` | 5964242 | `80dad79dc5c9ff97a4314a66d10c9e51da74c482bdc851fb6e92f222998c6b3a` |
| `chiselcode.rb` | 571 | `c1d55c20847cf0c29aa53ac42704d422cc9e9135a2251fda37e6a25899a0d55d` |
| `install.sh` | 2730 | `9e4cca9105cf677f8665303fba6f2e9f136815f4f9b45b5177d1c2af58db040b` |

All 12 files have been downloaded. For each, the `uploaded` status, size, and SHA-256 from GitHub API, including `SHA256SUMS` itself, have been checked. The `sha256sum -c SHA256SUMS` team verified the 11 files listed. The tag points to a verified source.

The binary from the portable Linux archive and the binary from DEB matched byte byte. Both launched and showed `0.6.54`. On the published portable binary and CLI from the published npm archive, the script `run_shell` → `read_file` from the second process and the readonly helper is repeated.

<a name="границы-проверки"></a>

## Verification limits

The full source set was run on Linux. Windows and macOS are verified by platform sets and smoke. The downloaded EXE and PKG were not installed manually. macOS x64 is built, running on Intel Mac has not been tested. Installers released without signature, macOS PKG without notarization. The Linux distribution is designed for x64 with glibc.

The npm archive and Homebrew/AUR recipes are available in the GitHub Release. Publishing to npm registry, separate Homebrew tap and AUR was not performed.
