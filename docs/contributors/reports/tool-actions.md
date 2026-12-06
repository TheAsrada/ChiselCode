<a name="проверка-сводок-действий-opentui"></a>

# Checking OpenTUI activity summaries

[Participant materials](../README.md) · [Help](../../agent-actions.md) · [Architecture](../../architecture/tool-actions.md)

<a name="исходники"></a>

## Sources

The work was done directly in `main`, without branches, development worktrees and PR. The summary database is `d005b38`, with the background owner and shell fixes saved. [CLI 0.6.32 published](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.32) October 16, 2026. Release source - `ee79111e3b09a558858d8f8f929f2f17ec2b9e2c`; OpenTUI remains 0.5.12.

<a name="сценарии"></a>

## Scenarios

`tool-actions.test.ts` checks for concurrent start/result, message boundaries, expansion, JSON replay, skills/metadata, unknown tools, diff/cards, 1200 operations, undo and late read after close. The file is included in the quick profile.

`tui-tool-actions.ts` runs production `runOpenTuiAgent`, real executor, file read/search, `load_skill`, shell with code 1 and long output. The local scripted endpoint confirms the transmission of instructions to the model. Fixture uses readiness barriers, mouse/keyboard events and a real renderer; opening and reading artifact does not increase model calls. Reopening preserves the counters/error and does not retry the shell. Sizes: 120x40, 80x24, 40x20 and 24x18; all four topics are checked in Unicode and ASCII (8 combinations).

<a name="настоящие-кадры"></a>

## Real footage

TXT/JSON receive `captureCharFrame` and `captureSpans`; PNG builds `scripts/render-terminal-captures.py`. Layouts and image generation are not used.

- [Closed actions and skill loading](../../assets/tool-actions/obsidian-ascii-closed-and-skills-loading.png).
- [Expanded Summary](../../assets/tool-actions/obsidian-ascii-actions-open.png).
- [Skill Details](../../assets/tool-actions/obsidian-ascii-skills-open.png).
- [Closed group error](../../assets/tool-actions/obsidian-ascii-error-closed.png).
- [Full saved output](../../assets/tool-actions/obsidian-ascii-saved-output.png).
- [Narrow screen 24×18](../../assets/tool-actions/obsidian-ascii-narrow-24x18.png).
- [Light theme and Unicode](../../assets/tool-actions/paper-unicode-closed-and-skills-loading.png).
- [Recovered conversation](../../assets/tool-actions/paper-unicode-restored.png).

<a name="воспроизведение"></a>

## Playback

```bash
bun test tests/unit/tool-actions.test.ts
CHISEL_CAPTURE_DIR=dist/tool-actions-captures bun test tests/integration/tool-actions-tui.test.ts
python scripts/render-terminal-captures.py dist/tool-actions-captures
```

Local Linux: fast profile - **356 pass**; the final profile of actions, extensions, background tasks, and eight theme/Unicode combinations is **43 pass**. Separately, we passed 45 checks runtime/diff/tools/scrollback, typecheck, lint without errors and build. Production UI-fixture also passed after compiling into a separate executable file. Tested to preserve draft, focus, expansion, and scroll position on new events. First full Linux source run: 1239 pass, 3 skip, 1 fail - old assertion expected a technical extension line; it was replaced by checking the structured source and the result, after which the affected integration file was passed in its entirety. A repeated full run refers to the mandatory CI of the exact release source. Windows-only clipboard/CMD/Python are not available locally.

Preparation and mandatory checks of the release are carried out according to [check order](../testing.md). Linux source and native installed/compiled smoke have different coverage; results do not transfer to unverified platforms.

The first native run `38849485457` revealed a macOS CI preparation error: platform LSP transport tests were run before installing the pinned external dependencies (9 fail). Eight new UI scenarios on macOS have been released. Before the platform set, the same explicit preparation of LSP, which was already performed in the Linux source job, was added; assertions and the composition of checks are saved. Obsolete runs are canceled when updating the release source, before the tag is created.

<a name="проверки-release-source"></a>

## Release source checks

[Native validation 38849777815](https://github.com/TheAsrada/ChiselCode/actions/runs/38849777815) passed on the exact `ee79111`. All four required jobs are successful; repeating the same source was not required. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/38849777746) is also successful.

| Job | Result | Job time |
|---|---|---|
| Full source, Linux | 1248 pass, 3 skip, 0 fail; typecheck/lint; 14/14 deterministic evals; UI extensions | 6 min 24 s |
| Native smoke, Linux | Installed/compiled CLI, real LSP, tools, helpers/worktree/background, SDK, native OpenTUI | 1 min 56 s |
| Native smoke, macOS arm64 | 59 pass, 3 skip, 0 fail in the platform set; installed/compiled smoke | 2 min 52 s |
| Native smoke, Windows x64 | 61 pass, 1 skip, 0 fail in the platform set; installed/compiled smoke | 5 min 57 s |

Eight new UI scenarios were run entirely on Linux, Windows and macOS. The total duration from the start of run to the end of the last job is 6 minutes 52 seconds; the sum of the runner time of four jobs is 17 minutes 9 seconds. These are different measurements, taking into account the queue and parallel execution. The full Linux test process itself took 322.58 seconds.

Three skip Linux: native clipboard without desktop session and two Windows-only CMD/Python scripts. Both Windows scripts are executed on Windows. In macOS/Windows, Linux-only detached orphan is additionally omitted; Full coverage of all source files on these operating systems is not claimed. Interactive checking of the system clipboard and launching macOS Intel remain outside of this run.

<a name="опубликованная-поставка"></a>

## Published delivery

[Release 38850407614](https://github.com/TheAsrada/ChiselCode/actions/runs/38850407614) completed successfully. The `v0.6.32` tag was created after the native CI and points to the verified `ee79111`; The GitHub Release is published, not draft/prerelease, and is `latest`. Exactly four installers and npm archive CLI/SDK have been published.

All five files were downloaded from the public release: the sizes and SHA-256 matched the GitHub API. Verified formats EXE/PKG/DEB and version npm/DEB; SDK declarations are present in the tarball. The extracted Linux DEB and the installed package from the published tarball showed `0.6.32` and passed the real manifest/model/tool/persistence and external SDK/trust/read/write/Plan/refusal/exit/recovery smoke.

| Asset | Size, bytes | SHA-256 |
|---|---:|---|
| `chiselcode-0.6.32.tgz` | 5798078 | `4a11c1ce728adc78fde7ce53436302ab3c9a7f20317102c2c4771ce08d39fb02` |
| `ChiselCode-Setup-0.6.32-linux-amd64.deb` | 36962150 | `d706280172d6d21b9a16ab573baa7aba8295500d5a8022e3f24487e67e390293` |
| `ChiselCode-Setup-0.6.32-macos-arm64.pkg` | 33298440 | `0b59d5e220a941ce7d059cbf7b146d85aaa88b93e9c60c2552931bea8c0e08bd` |
| `ChiselCode-Setup-0.6.32-macos-x64.pkg` | 35886842 | `ee81240c52215b8fbb613ab7e0faf9e52cbf2ff950aa86550bbabd1cb407f6c4` |
| `ChiselCode-Setup-0.6.32.exe` | 38683526 | `dbbc8d2c6ef9e1fb17be5625553cce487fd2b6884d630673f6c17a7cac8eb7d7` |

Release tested the launch of the new Windows x64, Linux x64 and macOS arm64 binaries. macOS x64 was built on arm64 runner and did not run on Intel. Windows/macOS installers are not signed; The system installation GUI did not start locally. After publication, the documentation was fixed in a separate commit `main`, the tag and assets were kept unchanged.
