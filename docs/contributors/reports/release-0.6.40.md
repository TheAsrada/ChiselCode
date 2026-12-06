<a name="выпуск-cli-0640"></a>

# Release CLI 0.6.40

[Participant materials](../README.md) · [Installation](../../installation.md) · [Manager and real personnel](worktree-manager-0.6.40.md) · [Provider analysis](provider-client-diagnostics.md)

[CLI 0.6.40](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.40) published on October 24, 2026 at 14:56:33 UTC after successful release source verification. The release includes a graphical working copy manager, fixes to shell parameters, Chat Completions request format, HTTP 400 diagnostics, and Git tools boundaries.

Release source - `f987268db7c0344107720e6787fa12057b93c956`, sent directly to `main`. Annotated tag `v0.6.40` is created after passing all required jobs and points to this source; tag object is `c688bc0e304605192c6950887ef3f825e10a4cfd`.

<a name="проверки-release-source"></a>

## Release source checks

[Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/40103615424) passed on the exact source with Bun 1.4.2. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/40103614606) is also successful.

| Job | Result | Job time |
| --- | --- | --- |
| Native smoke (windows-latest) | Successfully | 12 min 35 s |
| Native smoke (macos-latest) | Successfully | 4 min 22 s |
| Full source (ubuntu-latest) | Successfully | 6 min 48 s |
| Native smoke (ubuntu-latest) | Successfully | 2 min 33 s |

Full Linux source: **1357 pass, 3 skip, 0 fail**, 12092 expect calls, 1360 tests in 173 files in 345.98 s. On Linux, the system clipboard and two CMD/Windows Python checks were missed. Typecheck, lint, eval and additional OpenTUI/extension fixtures also passed. Lint does not contain blocking errors; Previous warnings were not disabled.

Additional platform set of 359 tests in 45 files: Windows - 358 pass, 1 skip, 0 fail in 358.98 s; macOS - 356 pass, 3 skip, 0 fail in 106.58 s. The Windows pass refers to the detached orphan check; macOS passes - detached orphan and two checks CMD/Windows Python.

On three operating systems, installed npm and compiled smoke, real OpenTUI, tools, working copies, LSP, MCP, skills and extensions were completed. The Compiled production script of the new manager on each OS created a copy through real Git approval, executed the usual model → read/write → model, saved origin before transfer, showed diff, transferred the result with a fingerprint check, returned to origin, closed the tab, refused dangerous deletion and deleted a separate clean copy. Checked resize and absence of unnecessary model queries/chat views. Windows additionally went through a real update of the executable file and a restart of the console.

<a name="первый-кандидат-и-исправление-проверки"></a>

### First Candidate and Validation Fix

[The first Native run](https://github.com/TheAsrada/ChiselCode/actions/runs/40102935183) on `d07116b20629d9018c152ae6f85f8f022184c23f` failed Windows: a new fingerprints test with several real Git processes was interrupted by the standard Bun limit of 5000 ms. The remaining 357 tests in the Windows suite passed, one was missed; full Linux source and both native job Linux/macOS were successful.

The next commit only changed the deadlines of the two new Git scripts to a final 30000 ms. Assertions and production code have not changed. Locally, both scenarios were completed in 2.78 s. On Windows, the fingerprints test completed successfully in **12967.30 ms**, which confirms that the previous 5 seconds were insufficient and the new limit was met. At the final source, all four mandatory jobs were completed again; the first run is not used as a release tolerance. Therefore, the full Linux source is executed once on each of the two candidates, without repetitions for each installer.

Locally on Linux/Bun 1.4.4, before publication, we passed a quick profile (438 pass), target runtime/UI kits, source script for both themes, compiled fixture manager, typecheck/lint/build/compile, installed npm manifest and compiled CLI manifest/worktree smoke. These overlapping sets do not add up to CI.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/40104570998) successfully completed all six jobs: re-checking the tolerance of the exact commit, Windows/macOS/Linux build, npm/SDK and publishing. GitHub Release API confirmed the tag `v0.6.40`, the absence of draft/prerelease and five assets with the status `uploaded`. The notes are published in Russian with absolute references to the reference.

All five files are downloaded from the published release. Their sizes and SHA-256 coincided with Release API and `update --json` data from the published Linux binary.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.40-linux-amd64.deb` | 37016592 | `5ad94c52a0b83d6e43d7cc331b0a0e68955e0c47fcbbba1d2700c04a6c34ab9e` |
| `ChiselCode-Setup-0.6.40-macos-arm64.pkg` | 33388661 | `ef3fd392107cdcf396131ef96893533a0c6559176a042240c20f96f9724aaca8` |
| `ChiselCode-Setup-0.6.40-macos-x64.pkg` | 35973921 | `a27efd0e969d4cec89ced24a8203d7de02eb60542bebc79573cede35e10ef9bd` |
| `ChiselCode-Setup-0.6.40.exe` | 38747056 | `b45be7888108911bff949d90ed639159f2be722b0a076ba48d9e715077a69ffc` |
| `chiselcode-0.6.40.tgz` | 5893277 | `fa49fcd5a1e13ee93d759583af0d21fe35c8ce080615fd903a81e14f12631c35` |

The executable file was extracted from the published DEB without installation into the system: `--version` returned `0.6.40`, `update --json` - `current: 0.6.40`, `latest: 0.6.40`, `updateAvailable: false` and all five assets with matching checksums. The npm archive contains `chiselcode@0.6.40`, declarations extension SDK, `ui-composition.d.ts` and the built-in `extension-creator`.

Updated installation, working copies and providers help, architecture, problem solving and tables of contents. After publication, 14 modified Markdown files and 229 relative links, anchors and images were checked; the new report is accessible from both tables of contents. Before the source commit, 10 Markdown files and 244 implementation links/images were separately checked.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux; Windows/macOS have platform checks and smoke delivery. The macOS x64 package is built, but there is no separate launch on a physical Intel Mac. GUI installers were not launched manually; Installers are not signed; macOS notarization was not performed.

The original gateway live account was not used. Tests of the real SDK and the local HTTP endpoint confirm the client's fixes, but do not establish the underlying cause of the former HTTP 400 external service. The original Windows folder and the origin of its bulk Git changes in history are not reproduced. The Desktop concept repository has not been modified or released.
