<a name="выпуск-cli-0641"></a>

# Release CLI 0.6.41

[Participant materials](../README.md) · [Installation](../../installation.md) · [Spark and request states](request-activity.md) · [Interface design](interface-design.md) · [Clean home](home-commands.md)

[CLI 0.6.41](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.41) published Oct 25, 2026 12:25:11 PM UTC. The release includes an updated composer and menu, a general motion system and reduced motion setting, a branded spark with real action statuses, and the main one without a service tape. Slash commands `/status` and `/doctor` have been removed.

Release source - `4e06523fdf8451228ad338b665fefaa996312d08`, sent directly to `main`. The versions of `package.json`, root `package-lock.json` and `src/version.ts` are synchronized. Annotated tag `v0.6.41` is created after successful admission of all four required jobs and points to this source; tag object is `fdbc96d70cd7eae930f99c3963d4abdf9d1ebe46`.

The product code is the same as the tested implementation `95b4e36ccf94b9e8411ef179bd8e8826af1ba7a6`, except for the version number; previous results are stored in [spark report](request-activity.md#final-ci). The release tolerance is re-checked against the exact release source.

<a name="проверки-release-source"></a>

## Release source checks

[Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/40191135394) and [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/40191130641) passed on the exact release source, Bun 1.4.2. The `verify-release-ci.ts` script confirmed all four required jobs before creating the tag; Release re-verified the same tolerance via GitHub API.

| Job | Result | Successful job time |
| --- | --- | --- |
| Full source, Linux | 1373 pass, 3 skip, 0 fail; 1376 tests in 177 files in 264.85 s; typecheck, lint, eval and additional source UI-fixtures passed | 311 s |
| Native Linux | Installed npm/SDK, compiled CLI and OpenTUI scripts, including spark, passed | 171 s |
| Native macOS | 361 pass, 3 skip, 0 fail in 139.22 s; installed/compiled smoke passed | 364 s |
| Native Windows | 363 pass, 1 skip, 0 fail in 391.73 s; real updater, installed/compiled smoke and UI passed in one repeat | 848 s |

The complete source set was completed once on Linux. Windows/macOS received a platform set of 364 tests in 47 files and delivery checks. The source script and compiled design fixture tested the real SDK and tools: parallel read/search, separate search, confirmed write and shell, streaming response, stable draft and no model requests from the menu. CI uses Obsidian; Paper separately passed production fixture and native tests of both themes on Linux during implementation.

Locally, before the release source, 446 quick tests were passed in 47 files in 2.16 s, typecheck, lint, JS/SDK build and launch of CLI with version 0.6.41. Lint retains 401 previous warnings and 58 informational notes, no blocking errors. Overlapping sets are not summed.

<a name="первый-windows-job-и-единственный-повтор"></a>

### First Windows job and only repeat

The first Windows job completed with 362 pass, 1 skip and 1 fail in 419.93 s: `subagent-lifecycle.test.ts` exceeded its final limit of 20000 ms. The script creates 37 real task records and checks for cancellation, duplicates, owner occlusion, and access boundaries. There was no functional assertion error in the log. This code and test have not changed; on a previous successful Windows source, the same script took 9343.99 ms.

According to the one-retry rule, in case of an expected temporary failure, only the Windows job on the same source is executed again. On repeat, the script completed in 6379.67 ms with the previous deadline of 20000 ms; All other Windows and delivery checks also passed. The code, timeouts and assertions have not changed. The exact reason for the slowdown of the first job has not been established. Linux source and Linux/macOS smoke preserved successful results without re-executing.

From the creation of the Native workflow to the completion of the last job, 1378 seconds passed (22 minutes 58 seconds). The sum of actually executed jobs, including an unsuccessful Windows job lasting 488 seconds, is 2182 seconds (36 minutes 22 seconds runner time). GitHub copied records of partial rerun successful jobs were not considered reruns. These are check durations, not a measurement of UI speed.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/40192830894) completed all six jobs successfully: source approval, Windows/macOS/Linux builds and npm/SDK, publishing. Release API confirmed `v0.6.41`, absence of draft/prerelease and five assets in `uploaded` state. The notes are published in Russian with absolute links to the materials.

All five published files were downloaded and compared with Release API for size and SHA-256.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.41-linux-amd64.deb` | 37020918 | `f8aae42490126ac276c9ff0ea11bc68f57502009a1faa2912d23d782441ce94f` |
| `ChiselCode-Setup-0.6.41-macos-arm64.pkg` | 33394821 | `fac2cd720109ca0f48d213de5e39bce3354e7cd7fb92fcbd636729b9ec610e57` |
| `ChiselCode-Setup-0.6.41-macos-x64.pkg` | 35978373 | `f2b5c9fec48064070372d41f0e6043b2893bc0e3d7e4992e6a78833fc27451ad` |
| `ChiselCode-Setup-0.6.41.exe` | 38754283 | `ff64039b175e577c1574d44ef4518579725e193d669ba3dec20a67f2105302fe` |
| `chiselcode-0.6.41.tgz` | 5901227 | `c19ea6577e5f6678580da8c95395ae1e57ed014eee1bdd372258a811bd50afc3` |

The Linux binary is extracted from the published DEB without installation on the system. DEB manifest and `--version` returned 0.6.41. `update --json` confirmed `current: 0.6.41`, `latest: 0.6.41`, `updateAvailable: false` and all five assets with the same sizes and checksums. The npm archive contains `chiselcode@0.6.41`, the regular CLI, declarations extension SDK and UI composition, the built-in `extension-creator`.

Installation, design help, architecture and both tables of contents have been updated. Checked 11 modified Markdown files and 206 relative links, anchors and images; the report is accessible from both tables of contents. Versions and all checksums in the table are verified against published files. Implementation reports retain their source/results and reference the release. A subsequent commit changes only the documentation; published tag and assets are not replaced.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux; Windows/macOS have platform checks and smoke delivery. On Linux, the system clipboard without a desktop session and two Windows-only checks CMD/Python are skipped. On macOS, detached orphan and two Windows-only checks are skipped; on Windows - detached orphan. These passes are not declared as successful tests.

The Intel macOS package was built, but a separate launch on a physical Intel Mac and a manual GUI run of the installers were not performed. Installers are not signed; macOS notarization was not performed. The speed of the physical terminal and SSH was not measured. The Desktop concept was not changed and was not released.
