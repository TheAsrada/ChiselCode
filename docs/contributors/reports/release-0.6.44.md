<a name="выпуск-cli-0644"></a>

# Release CLI 0.6.44

[Materials for participants](../README.md) · [Installation](../../installation.md) · [First launch](../../getting-started.md) · [Launch architecture](../../architecture/project-startup.md)

[CLI 0.6.44](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.44) published by 01.11.2026 at 21:54:41 UTC+05:00 (Asia/Yekaterinburg). The release adds master without project, single path tolerance, protected drafts, and current agent request context. The complete list is in [CHANGELOG](../../../CHANGELOG.md#0644---2026-11-01). [Local report dated October 30](project-startup.md) saved as history of the implementation phase.

Release source - `89a6fe2b0ae0bd87575efdade95377e0d6f8acf4` from `main`. The versions of `package.json`, both `package-lock.json` and `src/version.ts` entries are equal to 0.6.44. Annotated tag `v0.6.44` was created after the four required jobs were accepted and points to this source; tag object is `2a90a203507fc59de1fe4b831e625069a6520ea7`.

<a name="проверки-release-source"></a>

## Release source checks

[Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/41327242438), [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41326949195) and [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41326949132) passed on the exact release source. All four required Native jobs were completed on the first try, without repetitions. Before the tag `verify-release-ci.ts` confirmed the admission; Release re-checked the same source via GitHub API. Used the fixed version of Bun 1.4.2.

| Job | Result | Job time |
| --- | --- | ---: |
| Full source, Linux | 1454 pass, 3 skip, 0 fail; 1457 tests in 184 files in 288.80 s; typecheck, lint, eval and additional UI-fixtures passed | 330 s |
| Native Linux | Installed npm/SDK, compiled CLI and OpenTUI scripts passed | 143 s |
| Native macOS | Platform set of paths, atomic storage and processes; installed/compiled smoke and OpenTUI passed | 395 s |
| Native Windows | Platform set, real updater with replacement EXE, shortcuts/finish-page, installed/compiled smoke and OpenTUI passed | 784 s |

The complete source set was completed once on Linux. Windows/macOS received platform set and delivery checks; overlapping results are not summed. The total time of four jobs is 1652 s (27 min 32 s runner time); this is the amount of runner busyness, not the duration of the workflow wait.

On Windows, we ran 490 quick tests locally (0 fail, 3440 assertions, 50 files, 9.33 sec), typecheck and JS/SDK build. Lint completed without errors with 412 warnings and 58 informational notes. Individual full files tested project open/cancel and request context: 47 pass, 0 fail, 433 assertions in five files; `subagents-runtime.test.ts` - 4 pass, 0 fail; `background-process.test.ts` - 9 pass, 1 skip, 0 fail. These local results complement the remote admission.

<a name="найденные-сбои-и-исправления"></a>

### Found glitches and fixes

Preparatory runs revealed real errors and discrepancies between fixtures and new behavior. Skill library operations have their own validated file boundary instead of being denied by the workspace policy. Fixed early initialization of project selection and compact fallback, saved checks for the first user assistant message and missing extensions. Direct `/cwd path` now returns the editor when canceled, and deadline remains an explicit refusal; the late result does not change the project. Secure saving of a draft is part of the same cancelable operation before acceptance.

Windows [Native run on `bd7525e`](https://github.com/TheAsrada/ChiselCode/actions/runs/41311978179) detected empty label fields when read through WScript Automation on the English runner. Passing the path through the Unicode environment did not by itself fix the check. Diagnostics confirmed the presence of correct Unicode fields in LNK. Fixture now reads `IShellLinkW`/`IPersistFile` from `SLGP_RAWPATH`; [separate check of labels](https://github.com/TheAsrada/ChiselCode/actions/runs/41323658807) was carried out on `29cca229a01322dd08a14e18656afe719163ca1b`. The actual ShellExecute of both shortcuts and the finish-page handler are preserved.

In [Native run on `29cca229`](https://github.com/TheAsrada/ChiselCode/actions/runs/41323867077), Windows' first attempt failed to free the child process. After diagnostics and successful local verification, one repetition of only Windows jobs on the same source is allowed. The replay revealed another glitch: the external limit of 15 s completed the inherited output test before the possible end of the command deadline of 10 s and teardown to 10 s. There was no third repetition. On the release source, the external fixture limit is separated from the command deadline, a watchdog with an execution phase is added, a mandatory `process.stop()` in `finally` and an absence assertion `timed_out`. Production deadlines have not been increased, assertions have not been disabled.

[Separate Windows process run](https://github.com/TheAsrada/ChiselCode/actions/runs/41326959475) on release source passed: 13 pass, 1 skip, 0 fail, two complete files in 94.16 s. After that, I passed all the required Native validation on this source on the first try.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/41328518341) successfully completed all six jobs: source approval, Windows/macOS/Linux builds and npm/SDK, publication. Release API confirmed `v0.6.44`, the absence of draft/prerelease and exactly five assets in the `uploaded` state. The npm package is published in GitHub Release as archive `chiselcode-0.6.44.tgz`.

All five published files have been downloaded; their dimensions and SHA-256 coincided with Release API.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.44-linux-amd64.deb` | 37036140 | `87544e214548b897311f32f451fe27a52b60721084563ba81e4bda656dc69687` |
| `ChiselCode-Setup-0.6.44-macos-arm64.pkg` | 33420306 | `5de1ab71d9e099dc2ef048919bde9e67044b27fb6b11adc0dee3f8044f0038b9` |
| `ChiselCode-Setup-0.6.44-macos-x64.pkg` | 36004057 | `faaa0399acfbaf03477b4c167c13d374e7681927b68e02a72120689e725bf4f1` |
| `ChiselCode-Setup-0.6.44.exe` | 38769796 | `a148511ca0034ac9c9a606986e5201f520e2b0be67edf33a230a3ae33d775118` |
| `chiselcode-0.6.44.tgz` | 5920064 | `6ecb5ff751a6bd08e8c10a88690407b707b88fd32bdc391615e1f469a4af64ff` |

The actual payload has been extracted from the published Windows installer; The binary is launched in a separate directory with isolated data paths. The published npm archive is installed into a separate directory via `npm install --offline` from the warmed-up dependency cache, without skipping install scripts. The initial network wait for the installation was stopped; offline installation completed successfully in 10 seconds. npm for Node 24.19.0 produced `EBADENGINE` for OpenTUI's Node requirement; CLI is tested under the intended Bun 1.4.2. Node runtime is not confirmed by this check.

Both published deliveries returned 0.6.44 and passed `manifest-cli.ts` and `skill-install-cli.ts`: real SSE → tool → model → persisted source, installing the skill via HTTPS/proxy, restoring the wrong revision to the network and immediately loading instructions and references. The npm package additionally tested declarations extension SDK and UI composition, built-in `extension-creator`. The user's installation and data were not replaced.

`update --json` published Windows binary confirmed `current: 0.6.44`, `latest: 0.6.44`, `updateAvailable: false` and five assets. Since publication, the installation/first start guides, architecture, plan statuses and report index have been updated. The subsequent commit contains only the documentation and interface frame; tag and assets remain tied to the release source above.

<a name="настоящий-кадр-opentui"></a>

## Real OpenTUI frame

The frame was obtained from the `captureSpans()` production composition via the startup fixture version 0.6.44. After receiving it, only the tests and CI changed until the release source. Provider and project data are synthetic; This is a real terminal renderer, not a layout.

![Home CLI 0.6.44 without project, 80×24](../../assets/project-startup/release-0.6.44-home.png)

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux. On Linux, the system clipboard without a desktop session and two Windows-only checks CMD/Python are skipped. On macOS, detached orphan and two Windows-only checks are skipped; on Windows - detached orphan. Windows/macOS have platform checks and installed/compiled smoke, rather than a second full source run.

After publication, the Windows payload and npm package are executed locally; DEB and macOS PKG after downloading are checked for size and SHA-256. Linux and macOS ARM64 binaries were launched in the Release workflow. macOS Intel is built on ARM64 runner; There was no separate launch on Intel Macs.

Manual installation via GUI and physical terminals on all platforms has not been tested. The Windows installer has the status Authenticode `NotSigned`; macOS installers are not signed and notarized. Compatible test API uses real transport, but the quality of responses from live models from different providers is not verified.
