<a name="выпуск-cli-0638"></a>

# Release CLI 0.6.38

[Member Content](../README.md) · [Installation](../../installation.md) · [Interactive Extensions](../../extensions/interactive-ui.md) · [Agent Events](../../extensions/agent-events.md)

[CLI 0.6.38](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.38) published October 21, 2026. SDK v1 is supplemented with forms, local handlers, independent panels, media, design and agent event chains. Updated built-in `extension-creator` and Notes Studio example. [The implementation and actual frames of OpenTUI](extension-widgets.md) belong to the predecessor task; In preparation for the release, the application UI did not change.

<a name="допуск-к-выпуску"></a>

## Clearance for release

Release source - `55054ebb5bf76a243371d6d20bf2c478936cc0d0`. The preparation and commits are done directly in `main`. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39629586017) and all four required jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/39629588832) are successful on this SHA. Bun 1.4.2 used.

| Check | Actual result | Job duration |
| --- | --- | ---: |
| Full source, Ubuntu | 1331 pass, 3 skip, 0 fail; 11902 assertions, 169 files, tests 331.17 s; typecheck/lint, 14 eval and source UI are successful | 387 s |
| Native Ubuntu | Installed/compiled CLI, external SDK, LSP, assistants, Settings/MCP/skills and new widgets | 108 s |
| Native macOS | 314 pass, 3 skip, 0 fail; 2447 assertions, 41 files, tests 109.99 s; installed/compiled smoke | 337 s |
| Native Windows | 316 pass, 1 skip, 0 fail; 2457 assertions, 41 files, tests 196.41 s; real NSIS updater, installed/compiled smoke | 624 s |

The selected CI did not have rerun. From the creation of the workflow to the last completed job, 643 s passed, including the macOS queue; This is the waiting time, not the amount of runner minutes. On Windows, a large context script completed in 28.67 s, delegation with background commands in 35.22 s.

Locally on Linux/Bun 1.4.3 passed the fast profile (428 pass, 0 fail, 3199 assertions, 43 files, 2.11 sec), typecheck, lint and CLI/SDK build; CLI showed `0.6.38`. Lint completed without errors, with warnings. After the change, the entire fixture was checked by `subagents-runtime.test.ts`: 4 pass, 0 fail, 10 assertions, 21.59 s; went through typecheck, dot lint and diff check again.

<a name="первый-прогон-и-исправление-fixture"></a>

### First run and fixing fixture

[The first Native CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39628466247) on the version preparation commit `9df459466a94679d8981e2650a4ed790f6d930ea` failed with a Windows error. Full source Linux: 1331 pass, 3 skip, 0 fail, 11897 assertions, 169 files, 317.53 pp. Native Linux/macOS is successful. Windows: 314 pass, 1 skip, 2 fail, 2453 assertions, 41 files, 202.07 sec.

`subagents-context.ts` passed 40000ms to `control.wait`, but production API limits one poll to 30000ms. After 30001 ms `running` returned, 21 generations and 80 reads. In the `55054eb` fixture continues polling until the terminal state or the previous total budget of 40 s inside the external test deadline of 45 s. 104 real readings, 27 generations, model compaction, usage and full artifact are saved. Production API, deadlines and assertions have not changed.

The second failure was for `subagents-runtime.ts`: one background command received `cancelled`, code 0, and a confirmed cleanup, although the output contained both expected lines. The reason for this termination has not been established; added diagnostics of terminal state, exit code, cleanup and output tail. The first unsuccessful job was not restarted. The new `platform=all` CI is made on a modified source; there was no repetition of the background command failure.

Production `verify-release-ci.ts` confirmed four successful mandatory jobs of the exact source before creating the annotated tag `v0.6.38`. Tag sent to this SHA; published tags and assets are not replaced.

<a name="публикация-и-проверка-файлов"></a>

## Publishing and checking files

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/39631336487) completed all six jobs successfully. He re-verified Native CI of the exact source, compiled and published four installers and an npm archive CLI/SDK. GitHub API confirmed latest `v0.6.38`, not draft/prerelease, and annotated tag with source `55054ebb5bf76a243371d6d20bf2c478936cc0d0`.

From the creation of the Release workflow to the completion of the last job, 678 s passed, including the macOS queue; The macOS build itself took 33 seconds.

All five published files have been downloaded. Dimensions and SHA-256 matched GitHub API; signatures EXE/PKG/DEB/tgz have been verified.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.38-linux-amd64.deb` | 37012104 | `37258a93673eb656756f50bdc3f299fcb78bb906450868e33d7d0b6613fda747` |
| `ChiselCode-Setup-0.6.38-macos-arm64.pkg` | 33373523 | `f19a91c9f51153c14dcfb0bd5326717197bfd5b943b2f0c7f34b19951e106fc5` |
| `ChiselCode-Setup-0.6.38-macos-x64.pkg` | 35962417 | `1bcabb5be218b8fd858226c1a2acd4046344893676df84566a2886fb9e45cf1a` |
| `ChiselCode-Setup-0.6.38.exe` | 38742641 | `02ca634db3be6c09b356aa4843e0055d814d31d06105d06c774b51bc72948294` |
| `chiselcode-0.6.38.tgz` | 5881518 | `5b48e0201aff07d5dde63bbe7e8685326a230b13a1415baa06deebdfdf9b8e77` |

Extracted published DEB and CLI installed from published npm archive into isolated prefix showed `0.6.38`. DEB went through the real scenario of the local HTTP-provider: gateway SSE → tool → model → persisted checkpoint. The full source set was not re-run for each public format.

The published npm package passed external SDK smoke: separate TypeScript consumer public declarations, exact package trust, read/write/Plan, model/tool hooks and coding assistant, rejection of modified bytes, raw exit and recovery. Public SDK is imported separately: `API_VERSION=1`, all six `SDK_CAPABILITIES`, declarations UI/events/capabilities are present. The three built-in skills in DEB/npm matched the release tag source byte byte.

`update --json` of the published Linux binary received the latest `0.6.38`, `updateAvailable: false` and all five files from SHA-256. npm archive published in GitHub Release. Installation under Node 24.19.0 completed with a warning from the OpenTUI dependency engine about Node ≥26.4; CLI and smoke were executed under Bun 1.4.3.

Release tested the launch of Windows x64, Linux x64 and macOS ARM64. macOS x64 built; launch on Intel has not been tested. Windows/macOS installers are not signed. GUI full installation wizard and physical terminals were not manually checked; Windows updater was checked by real NSIS and console processes in CI. Desktop is not included in this release.

Installation, SDK/UI help, hotkeys and navigation have been updated since publication. A historical implementation report is saved with clarification of subsequent release and expectation errors. In 15 modified Markdowns, 264 local links, anchors and image paths were checked, there were no errors; the new report is available from the table of contents. The publication results are recorded by a separate documentation commit in `main`; release source, tag and assets do not change.
