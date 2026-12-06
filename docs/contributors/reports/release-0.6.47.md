<a name="выпуск-cli-0647"></a>

# Release CLI 0.6.47

[Materials for participants](../README.md) · [Installation](../../installation.md) · [Sessions and history](../../sessions.md)

[CLI 0.6.47](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.47) published by 02.11.2026 at 15:07:11 UTC+05:00 (Asia/Yekaterinburg). `/home` and `/sessions` were removed, `/resume` received a general history window for all projects, search and preview. Restoring opens the original runtime, renaming and deleting are available between projects. [Release changes](../../../CHANGELOG.md#0647---2026-11-02).

Release source - `af9326ea68f38af50c6569dd4289c810fde742f3` from `main`. Annotated tag `v0.6.47` points to this SHA; tag object is `0951e0bf5f0d9a5f7911ed3f5b8cbb8497ebd954`. The versions of `package.json`, both entries `package-lock.json` and `src/version.ts` are equal to 0.6.47.

<a name="проверки-release-source"></a>

## Release source checks

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41423581112), [Docs CI](https://github.com/TheAsrada/ChiselCode/actions/runs/41423580942) and [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/41423582481) passed on the exact source. Four required Native jobs are successful on the first try. `scripts/verify-release-ci.ts` confirmed admission before tag; Release repeated the review via GitHub API. The previous Native run of another source was canceled after clarifying the signature of the history button and quick start; it was not used for admission.

| Job | Result | Job time |
| --- | --- | ---: |
| Full source, Linux | Full unit/integration set, typecheck/lint, eval and final UI-fixtures passed | 425 s |
| Native Linux | Installed npm/SDK, compiled CLI and OpenTUI passed | 177 s |
| Native macOS | Platform set, script `/resume`, installed/compiled smoke and OpenTUI passed | 435 s |
| Native Windows | Platform set, script `/resume`, real updater and shortcuts, installed/compiled smoke and OpenTUI passed | 898 s |

936 s passed from Native run creation to completion; the sum of the durations of jobs is 1935 s, or 32 min 15 s runner time. Release completed in 168 s. These are measurements from GitHub timestamps API, without speedup estimates. Results and steps verified via API; downloading the full text log locally did not complete due to TLS timeout.

Locally on Windows, 492 quick tests and point files of sessions, navigation, autocompletion, shared directory and production startup/resume were completed. Typecheck, lint without errors, JS/SDK build and documentation check passed. Native renderer tested at 120x40, 80x24, 60x15 and 32x10. The production fixture did continue the request in the original project and checked its instructions, saving the response, moving between projects, renaming/deleting and readonly fallback of an inaccessible folder. Unit test checks the failure of the ambiguous UUID and the reading of the damaged index without overwriting.

Released interface frame obtained from real OpenTUI via `CHISEL_RESUME_CAPTURES` and export `captureSpans` to PNG:

![Window /resume in published version 0.6.47](../../assets/release-0.6.47-resume.png)

After publication, due to the owner's comment, the square header icon was removed in `main` and marked in `Unreleased`. [The current frame](../../assets/resume.png) reflects this subsequent edit; the published tag and assets 0.6.47 are preserved without changes.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/41425788518) successfully completed all six jobs. API confirmed the published state of `v0.6.47` without draft/prerelease and exactly five assets of `uploaded`. The npm package CLI with SDK is published in GitHub Release as `chiselcode-0.6.47.tgz`.

All five files have been downloaded; local sizes and SHA-256 coincided with Release API.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `chiselcode-0.6.47.tgz` | 5923537 | `bc2752732dfc8554e64386b5938e8e55e53517cd787ea60086d294ab44a02ea7` |
| `ChiselCode-Setup-0.6.47-linux-amd64.deb` | 37039302 | `3ce1a80547877b426cbf908ec4b904a4982f0ba5dc6d68ab337890f0ab71262e` |
| `ChiselCode-Setup-0.6.47-macos-arm64.pkg` | 33423246 | `75b84d67f04b82e9710573e602adf1e4a4132aaa342312d085d0bc89a9ad8420` |
| `ChiselCode-Setup-0.6.47-macos-x64.pkg` | 36007354 | `3737d7732b963f81ac86df227d4f0ba2184f304f687225e2ca6f66fba1675f3b` |
| `ChiselCode-Setup-0.6.47.exe` | 38772680 | `d7f41540d6748e5bb692c72812ad0424231034afa35de2de848f7d0e3b98f62c` |

Windows NSIS extracted via 7-Zip to a separate folder without installation. His `chisel-update.new.exe` returned `0.6.47` and passed `manifest-cli.ts`: real API → tool → API → saved session. The npm archive was installed separately with `--offline`: CLI returned the same version, extension SDK declarations are present, the same runtime smoke has passed.

When reading API and downloading, local TLS timeout occurred. The check continued through another HTTP client; The final reconciliation of all files is completed. Native and Release jobs were not restarted.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full source set is made on Linux; Windows/macOS received platform checks and installed/compiled smoke. The `/resume` script was executed on all three OSes using a real native test renderer, without manually checking physical terminals. The published macOS PKG and Linux DEB were compared by size after downloading and SHA-256, but did not run on this Windows computer. A separate launch of macOS Intel binary on Intel Mac has not been confirmed. GUI installation and native OS clipboard have not been tested locally.

Windows installer is not signed (`Get-AuthenticodeSignature`: `NotSigned`); macOS PKG is not signed or notarized. npm reported `EBADENGINE` for Node 24.19.0 when requiring OpenTUI Node ≥26.4.0; the published npm delivery was verified via Bun 1.4.2, running via Node was not confirmed. `/resume` and `/resume <id>` share a directory; terminal run flag `--resume` saves ID search in current project or `--cwd`.
