<a name="выпуск-cli-0637"></a>

# Release CLI 0.6.37

[Participant Materials](../README.md) · [Installation](../../installation.md) · [Streaming replies](../../architecture/provider-streams.md)

[CLI 0.6.37](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.37) published October 20, 2026 with correction to `chunk.choices[0]` and verification of OpenAI/Anthropic streaming events. Initial preparation HEAD - `9c374ac`; preparation is done directly in `main`. A description of the cause, event handling, and regression scenarios is in the [streaming response contract](../../architecture/provider-streams.md).

<a name="допуск-к-выпуску"></a>

## Clearance for release

Release source - `6cde1ef46a2f3d26dfefd93b2c4db13428847dc4`. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39360554783) successful on this SHA. All four required jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/39360566319) completed successfully; Only Windows job was repeated once on the same source. Bun 1.4.2 used.

| Check | Actual result | Job duration |
| --- | --- | ---: |
| Full source, Ubuntu | 1313 pass, 3 skip, 0 fail, 165 files; tests 330.91 s; typecheck/lint, eval and additional UI scripts are successful | 389 s |
| Native Ubuntu | Installed npm package, compiled CLI/OpenTUI, external extensions, Settings/MCP/skills | 149 s |
| Native macOS | 312 pass, 3 skip, 0 fail, 40 files; tests 75.80 s; installed/compiled smoke | 197 s |
| Native Windows, repeat | 314 pass, 1 skip, 0 fail, 40 files; tests 159.41 s; real NSIS updater and installed/compiled smoke | 431 s |

The complete source set was completed once on Linux. The CLI installed on all three OS went through the scenario with a local HTTP server, gateway SSE → tool → model → checkpoint: heartbeat, finish without delta and usage without choices. From the initial launch of Native workflow to the end of the last job, 867 s passed, including Windows diagnostics and retry; This is the waiting time, not the amount of runner minutes.

<a name="первый-windows-прогон"></a>

### First Windows run

In ['s first attempt,](https://github.com/TheAsrada/ChiselCode/actions/runs/39360566319/attempts/1) Windows platform step completed with 312 pass, 1 skip and 2 fail, 209.96 s. `background-process.test.ts` received `exitCode: null` instead of 0 in the inherited output scenario after the leader exited, 11.34 s with a deadline of 10 s. `subagent-lifecycle.test.ts` exceeded the total deadline of 20 s in the admission/cancellation/storage scenario. Windows job took 276 seconds and did not reach installed/compiled smoke.

These tests and the background/subagents code have not changed relative to 0.6.36. Assumes runner time delays; their systemic cause has not been established. One repetition of the entire Windows job was completed on the same SHA, without changing the code, assertions and deadlines. The same scenarios were completed in 1.75 s and 4.01 s; then we went through the real updater, installed/compiled CLI and OpenTUI. Successful Linux/macOS jobs were not repeated.

Production `verify-release-ci.ts` confirmed four successful required jobs on the exact source before creating and sending the annotated tag `v0.6.37`. The tag indicates the verified SHA; published tags and assets are not replaced.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/39361890462) completed all six jobs successfully. He re-verified Native CI of the exact source, compiled and published four installers and an npm archive CLI/SDK. GitHub API confirmed latest `v0.6.37`, not draft/prerelease, and annotated tag with source `6cde1ef46a2f3d26dfefd93b2c4db13428847dc4`.

All five published files have been downloaded. Dimensions and SHA-256 matched GitHub API; EXE/PKG/DEB/tgz formats have been checked using file signatures.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.37-linux-amd64.deb` | 36997134 | `bf09e79988e40decaba0ee96488e5af7e7383397cfe2a5bfb91f46285ea35345` |
| `ChiselCode-Setup-0.6.37-macos-arm64.pkg` | 33359819 | `236c6aee048b9f70fd738b8d08e895fe093960eaa4c4a1e4464993300beb8dfa` |
| `ChiselCode-Setup-0.6.37-macos-x64.pkg` | 35944808 | `2248c95ae30aba6d4a37324acfed849bc24b15323be740b9cffcc724711a8a95` |
| `ChiselCode-Setup-0.6.37.exe` | 38737982 | `bc4fd1b60e0ef98bfb4d7a85967b90d5fb9462a2d5b0ba903372c15c8e61402b` |
| `chiselcode-0.6.37.tgz` | 5863477 | `b2d06b20ea8a26e8f3e789ead0834a955dafb4ac4024bf8abcb8c03036365b22` |

Extracted published DEB and CLI installed from published npm archive into isolated prefix showed `0.6.37`. Both went through a successful scenario with a local HTTP-provider, gateway SSE → tool → model → persisted checkpoint and a negative `--malformed-stream`: clear `transport`, one HTTP attempt, lack of executed tools and saved error reason.

`update --json` of the published Linux binary received the latest `0.6.37`, `updateAvailable: false` and all five files from SHA-256. Public SDK is imported separately (`API_VERSION=1`), declarations are present. The three built-in skills in DEB/npm matched the release tag source byte by byte. npm archive published in GitHub Release.

npm installation under Node 24.19.0 completed with OpenTUI dependency engine warning about Node ≥26.4; CLI and smoke ran under the Bun supported 1.4.3.

Release tested the launch of Windows x64, Linux x64 and macOS ARM64. macOS x64 built; launch on Intel has not been tested. Windows/macOS installers are not signed. GUI full installation wizard and physical terminals were not manually checked; Windows updater was checked by real NSIS and console processes in CI. The publication results are recorded as a separate documentation commit in `main`; release source, tag and assets have not changed.
