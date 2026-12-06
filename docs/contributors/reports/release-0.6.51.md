<a name="выпуск-cli-0651"></a>

# Release CLI 0.6.51

[Materials for participants](../README.md) · [Installation](../../installation.md) · [Model waiting diagnostics and LSP](provider-wait-and-lsp.md)

[CLI 0.6.51](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.51) published on November 9, 2026 at 21:32:31 (UTC+05:00). Changes include limiting pauses in the response stream, separate model and tool statuses, repeating diagnostics after a LSP provisioning timeout, ChatGPT connectivity, and Settings autosave. [Change history](../../../CHANGELOG.md#0651---2026-11-09).

The tag `v0.6.51` points to the original commit `667ed44f1dc819e8a118c4b4ecae5a7dfe5f1f86` from `main`. The annotated tag object is `0ac70121a6938b3ead9ff34702283d0f77db6dad`. The versions in `package.json`, both entries `package-lock.json` and `src/version.ts` are the same.

<a name="проверки-исходников"></a>

## Source checks

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/42652714142) and [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/42652713835) passed on the tag commit. The clearance script verified all six required tasks and their steps before submitting the tag. Release repeated the check before building and publishing.

| Problem | Result | Duration |
| --- | --- | ---: |
| Full source, Linux | 1573 passed, 3 were missed due to platform conditions. JUnit verified 201 files and 1576 tests. Documentation, typecheck, lint, eval and additional UI scripts passed | 410 s |
| Native smoke, Linux | Installed CLI and SDK, compiled CLI, real LSP and OpenTUI | 219 s |
| Native smoke, macOS | Platform tests, native clipboard, installed and compiled smoke | 430 s |
| Native smoke, Windows | Platform tests, updater, shortcuts, native clipboard, installed and compiled smoke | 875 s |
| LSP lifecycle, macOS | Tests for configuration, cancellation, processes and menus, installed and compiled smoke | 183 s |
| LSP lifecycle, Windows | Tests for configuration, cancellation, processes and menus, installed and compiled smoke | 184 s |

Native validation took 892 seconds from creation to completion. The sum of the durations of six tasks is 2301 s. The complete Linux set was completed in 356.86 seconds. Two Windows-only shell scripts and a native clipboard without a graphical session are skipped on Linux.

[The previous run of](https://github.com/TheAsrada/ChiselCode/actions/runs/42651038955) on `cf7be85` detected two integration check failures. One wait was for the previous status of "I Think" and the agent fixture was passing `AbortSignal` to `structuredClone`. The scenarios were corrected and ran locally, then the entire set was run on the new SHA. The product code between these commits is the same. [Real HTML LSP](https://github.com/TheAsrada/ChiselCode/actions/runs/42651166702) tested on Linux, macOS and Windows on `cf7be85`.

On Linux, 525 quick tests, 27 checks LSP lifecycle/transport, typecheck, lint and assemblies JS/SDK and compiled CLI were passed locally. In the heartbeat test, after the completed command, the assembled CLI stopped waiting in 60.03 s, broke the connection and saved `timeout` and the only result of the command. In the LSP test with a forced boot timeout, the following diagnostic started the actual HTML server and returned the result `current`. Local profile `work2` with `claude-haiku-5-5` received `ExceededBudget` on both installed 0.6.50 and 0.6.51 from the local npm archive.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/42655312154) completed six tasks on the same SHA in 178 seconds. GitHub confirmed the publication of the version as latest, four installers and an npm archive with CLI and SDK. The archive is available in GitHub Release. Publishing to the npm registry is not included in this process.

| File | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.51-linux-amd64.deb` | 37065010 | `a8cfd02050be9cfec5705a235b3c9e7fd52191051bfb4f27deb4a4e390107b27` |
| `ChiselCode-Setup-0.6.51-macos-arm64.pkg` | 33456047 | `89ea7f3ff1cea5d89607c249f4653045727db0041354835a2fd07058e9c159b3` |
| `ChiselCode-Setup-0.6.51-macos-x64.pkg` | 36039115 | `6adb3fec8d8fed8e622fbf32e3366b6ac729c9dd13afa15e37fe2e369d4c49f9` |
| `ChiselCode-Setup-0.6.51.exe` | 38793164 | `f52ee936c80d520bf8f98317f456f2d94eb9980e6e1353a32cd7551a05a319b1` |
| `chiselcode-0.6.51.tgz` | 5956789 | `6a1907f709fe1a38f38b544c6b655d309012aa1e99ba008661db118ddbaca268` |

The sizes and SHA-256 of all downloaded files coincided with GitHub Release API. The binary was extracted from Linux DEB via `ar` and `bsdtar`. Metadata confirmed `chiselcode`, `0.6.51` and `amd64`. The binary reported version 0.6.51 and went through the script with API local, executing the tool and saving the conversation. The same scenario happened for CLI from the published npm archive, installed in a separate prefix. Declarations SDK have been verified in the archive.

<a name="ограничения-проверки"></a>

## Verification Limitations

The full set of initial tests was performed on Linux. macOS and Windows have passed their platform tests, LSP lifecycle and smoke. The downloaded EXE and PKG are locally verified by size and SHA-256. Manual installation via Windows and macOS was not performed. The macOS x64 package is built on arm64 runner, running on Intel Mac has not been tested. Windows and macOS installers were released without a signature. macOS notarization was not performed.
