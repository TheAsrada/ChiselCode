<a name="выпуск-cli-0650"></a>

# Release CLI 0.6.50

[Materials for participants](../README.md) · [Installation](../../installation.md) · [Folder selection frames](../../assets/folder-picker/README.md)

[CLI 0.6.50](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.50) published by 04.11.2026 at 09:23:38 UTC and confirmed as latest, without draft/prerelease. The release includes saving the last explicitly selected profile and model, simplified folder selection, and restoring project occupancy after interrupted commands. [Release changes](../../../CHANGELOG.md#0650---2026-11-04).

Release source - `03856a5fb3ebd8ec4216cddc4482687ccea57250` from `main`. Annotated tag `v0.6.50` points to this SHA; tag object is `696e96efc9d5cce7100b1d3c5273bda73bd97266`. The versions of `package.json`, both entries `package-lock.json` and `src/version.ts` are equal to 0.6.50. The product code is the same as `eea402027d75ab54c0cbbd583c7e14315443ddab`, except for the version. Subsequent documentation updates do not change tag and assets.

<a name="проверки-release-source"></a>

## Release source checks

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41804772327), [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41804772437) and [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/41804772269) passed on the exact source. All six required jobs and steps are successful on the first try. The standard `scripts/verify-release-ci.ts` confirmed the tolerance before creating the tag; Release repeated the check before building and publishing.

| Job | Result | Job time |
| --- | --- | ---: |
| Full source, Linux | 1539 pass, 3 skip, 0 fail; JUnit verified all 196 files and 1542 tests; documentation, typecheck, lint, eval and final UI-fixtures passed | 444 s |
| Native Linux | Installed CLI/SDK, compiled CLI, real TS/Python and OpenTUI passed | 229 s |
| Native macOS | 488 pass, 3 skip, 0 fail in 63 files; installed/compiled smoke and native clipboard passed | 415 s |
| Native Windows | 490 pass, 1 skip, 0 fail in 63 files; real updater, shortcuts, installed/compiled smoke and native clipboard passed | 799 s |
| LSP lifecycle, macOS | 56 tests in 8 files and installed/compiled menu passed | 178 s |
| LSP lifecycle, Windows | 56 tests in 8 files and installed/compiled menu passed | 229 s |

The complete source set was completed once on Linux: 386.12 s. From the creation of the Native run to completion, 802 s (13 min 22 s) passed, the sum of the durations of six jobs was 2294 s (38 min 14 s). These are GitHub API timestamps and not an estimate of billable time. No replays or timeout changes were required.

Previous [Native run on `eea4020`](https://github.com/TheAsrada/ChiselCode/actions/runs/41686197012) did not receive macOS runners: GitHub reported `The job was not acquired by Runner of type hosted even after multiple attempts` and capacity constraints. These jobs have not started testing. A successful full run of the new release source was used for approval of 0.6.50.

Locally on Linux with Bun 1.4.2 passed 506 quick tests in 54 files in 7.79 s, typecheck, JS/SDK build and running CLI with version 0.6.50. Lint completed without errors, with 446 warnings and 58 infos. A pre-release review of the documentation confirmed 140 pages, 1598 local references, and 0 errors. Overlapping sets are not summed.

The three Linux skips relate to two Windows-only shell scripts and a native clipboard without a desktop display. macOS skips two Windows-only scripts and Linux detached orphan; Windows is detached orphan only. The files `project-navigation.test.ts`, `opentui-projects.test.tsx`, `model-preference.test.ts`, `project-startup.test.ts` and `background-recovery.test.ts` are included entirely in the platform subset. An actual computer reboot was not performed to check legacy claims; it is not replaced by successful crash/recovery fixtures.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/41806727294) completed all six jobs successfully on the same source. From the creation of run to completion, 169 s passed, the sum of the durations of jobs was 258 s. Before publication, the tag source and Native validation were re-checked. API confirmed exactly five assets in the `uploaded` state: four installers and an npm package CLI with SDK. The archive is published in GitHub Release; Publishing to npm registry is not performed by this workflow.

All five files are downloaded to a separate directory. Local sizes and SHA-256 coincided with Release API.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `chiselcode-0.6.50.tgz` | 5942375 | `a7f23d71e8fa78974c0f2658e6fd6a8a32b212778212b12dda48075ca525973f` |
| `ChiselCode-Setup-0.6.50-linux-amd64.deb` | 37050440 | `a63d6d9addbdf8c4a3c8442fd65d06ff4b9d22ce9f145e67c0139b698ad49afc` |
| `ChiselCode-Setup-0.6.50-macos-arm64.pkg` | 33440057 | `b62742c12ed0577454cb811ca062c94450d06b95eb5585423efa66772f86f8e0` |
| `ChiselCode-Setup-0.6.50-macos-x64.pkg` | 36026237 | `a8d76d6dc3288246acc7e0f1fd9884b7b80ad4779054852aaf635404c1b9d665` |
| `ChiselCode-Setup-0.6.50.exe` | 38792599 | `834cc5f1c7df45760a5d305e296a2b0b31d834242056dbae040bc3b0405f61ee` |

Linux DEB is extracted via `dpkg-deb --extract` without system installation. Metadata confirmed `chiselcode`, `0.6.50` and `amd64`; the extracted binary returned 0.6.50 and passed `manifest-cli.ts`: real local API → tool → API → saved session.

The npm archive is installed in a separate prefix with `--ignore-scripts` and dependencies from the npm registry. CLI via Bun 1.4.2 returned 0.6.50 and went through the same manifest smoke; SDK declarations and built-in skill for creating extensions are present. The first installation with `--offline` stopped at `ENOTCACHED` due to missing metadata dependencies in the local npm cache; The normal installation was completed. npm reported `EBADENGINE` for Node 24.22.1 when requiring OpenTUI Node ≥26.4.0; package execution via Node has not been tested.

Installation, model selection, folder selection gallery, and episode table of contents have been updated since publication. The final `bun run docs:check` confirmed 141 pages, 1605 local links and 0 errors. The actual OpenTUI frames and their original spans are saved in the [gallery;](../../assets/folder-picker/README.md); no new images were created for the release.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux; Windows/macOS received platform tests, LSP lifecycle and installed/compiled smoke. Published Windows EXE and macOS PKG locally on Linux are size checked and SHA-256; their launch after downloading and manual GUI installation were not performed. Linux DEB is tested by extracting and running payload, without system installation.

macOS x64 is built on arm64 runner; Launch on Intel Mac has not been confirmed. Physical terminals, Windows ARM64, Linux ARM64 and other distributions did not receive separate coverage here. Release workflow creates Windows/macOS installers without signing; macOS notarization fails. The separate ChiselCodeDesktop concept has not been changed or released.
