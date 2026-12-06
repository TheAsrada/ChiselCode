<a name="внешний-loader-реализация-и-проверки"></a>

# External loader: implementation and checks

[Materials for participants](../README.md) · [Architecture](../../architecture/external-extensions.md) · [SDK](../../extensions/README.md) · [Connectivity](../../extensions.md)

Base: `171905c1d16aa170cbc5a59f90b9d027a5334021`, package 0.6.24, OpenTUI 0.5.12, Zod 4.6.1. Work directly in main, without development branch/worktree/PR. Memory, installer/update/remove and Settings → Extensions are not included in the stage. Implemented and released in [v0.6.25](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.25) 13.10.2026, 11:03 UTC. Tag/runtime source: `558a2b7061b9c5407b734d747509f62deaaa9019`. Subsequent workflow/docs commits in main do not change the runtime tag; the entire P3 is not closed.

<a name="поставляемый-контракт"></a>

## Delivery contract

Public entrypoint `chiselcode/extension-sdk`: standalone declarations, tooling `API_VERSION`, types `ExtensionFactory/HostSdk/ActivationContext/ToolDefinition/EffectPlan/ToolResult/Command/ModelPort/UiContribution/UiDetailsView/ServiceToken`. Runtime factory receives frozen `{sdk, manifest}`, returns `id/version/apiVersion/entry/activate`. Helpers `sdk.defineTool` and `sdk.createServiceToken` come from the host. The internal barrel did not become public SDK.

Manifest `chisel-extension.json`, schema/API 1, one self-contained `.mjs`. Production bootstrap: `extensions path`, `inspect`, `status` (alias `list`), `approve --id --digest --enable|--disabled`; noninteractive trust requires `--ack-process-access`. Recovery `--no-external-extensions` is available before import. Inspection/trust/status/help/version does not execute the package.

Exact receipt includes canonical location and SHA-256 of all regular paths/bytes, manifest and assets. Verified private snapshot is imported using canonical URL without query bust. The regular CLI/TUI uses async application composition. Optional external activation is transactional; errors remove their own contributions, mandatory linked/builtin failures remain strict. Closed queued loading without live demand does not start import; a closed workspace does not remain active in the metadata.

<a name="реальные-сценарии"></a>

## Real Scenarios

| Scenario | Proof |
| --- | --- |
| Freelance author | TypeScript outside checkout typechecks with declarations packed npm package, then built into `.mjs`; no src imports/runtime bare SDK dependency |
| Ordinary import | Prepared files are placed after build/compile, real Home registry/trust, top-level sentinel is missing before trust |
| File tools | Real read/write, malformed schema/forged plan/Plan/stale approval refusal, undo/checkpoint; execute context does not contain Session/sandbox/private grants |
| Model/commands | Side-query via controlled HTTP adapter, separate accounting; autocomplete/view doesn't call the model; modified package does not call fallback paid request |
| Native capabilities | Own SDK process tool executes the approved command once and rejects it to Plan; SDK command port calls production worktree create/remove, background batch/read/status and coding child with the real file in the owned copy; foreign task owner rejected |
| Lifetime/failure | One module import with canonical root aliases, separate activate two roots; partial rollback/cleanup failure, 10-second late activation, four admission slots and canceled fifth import |
| Integrity | Altered asset, reserved/project-disabled identity, path/junction escape and snapshot mismatch do not execute top-level code; Home ancestor alias does not allow package links |
| TUI | Ordinary runOpenTuiAgent without injected definition: three slots, pages/details, Enter/Space, Ctrl+C isolation, ordinary approval/write, return draft and no model request |
| Distribution | Installed npm and compiled CLI execute external package; separate-process raw `process.exit(23)` after trust and recovery flag checked without executing code in test runner; packaging harness checks native external TUI and previous /btw/LSP/worktree/subagent/background scripts |

Fixture/example are not included in defaultExtensions, npm files or installers. The Release workflow delivers SDK declarations to `chiselcode-0.6.25.tgz` next to four installers; npm registry upload fails.

<a name="локальные-проверки-linux"></a>

## Local Linux checks

Final full run: **1165 pass, 3 skips, 0 failures**, 1168 tests / 139 files, 10899 assertions, 194.41 s. Missed native OS clipboard and two Windows-only CMD/Python checks; they are not declared locally verified. Typecheck passed. Lint: **215 warnings, 25 infos, 0 errors**. Eval: **14/14**. Build, SDK declaration generation, installed and compiled standalone author/import/capability checks passed; command packaging harness passed, including installed/compiled native TUI old and new scripts.

The full npm tarball is also installed in a separate temporary TypeScript project outside of checkout, typecheck/build went through without src imports. This is a separate Linux proof; cross-platform fixture uses public exports/declarations of the present installed package.

Native captures: [docs/assets/external-extensions](../../assets/external-extensions/README.md), **88 TXT + 88 JSON + 88 PNG**, four themes × Unicode/ASCII, details 160×50/120×40/80×24/40×12/24×8, status/error/context/menu/approval/unavailable source/return draft. PNG exported from real captureSpans, manually checked all five sizes, four themes, both modes, error and approval. On a small screen, when the list is ready, secondary summary/attribution give way to lines; empty/unavailable saves explanation and readonly retry; “Back” remains available.

<a name="ci-и-windows-regression-базы"></a>

## CI and Windows regression databases

Final release source `558a2b7061b9c5407b734d747509f62deaaa9019`: [CI 38378693802](https://github.com/TheAsrada/ChiselCode/actions/runs/38378693802), attempt 2 - **success, all six Quality / Real Auto LSP jobs Windows/macOS/Linux**. Only macOS Real Auto LSP repeated after retryable `WEB_TIMEOUT` when loading Lua backend; the repeat went through the entire catalog and Swift on the same SHA. Windows full suite: 1166 passes, 2 skips, 0 failures; `/btw` OpenAI 12.16 s and Anthropic 11.35 s, each with the same deadline of 30 s. Installed/compiled external import, SDK authoring, real UI action/write, child/background/worktree and previous regressions took place on all three OSes.

[Release 38385429803](https://github.com/TheAsrada/ChiselCode/actions/runs/38385429803) confirmed source tests and assembled four installers. His new SDK step failed on `tar | grep -q` with `pipefail`: declarations were present, but closing the pipe early gave a tar write error. The check in main has been fixed to include a full list in the file and an exact lookup. [Recovery 38387484219](https://github.com/TheAsrada/ChiselCode/actions/runs/38387484219) - **success**: SDK is built from an unchanged tag, installers are taken from successful jobs of the same source, all five assets are verified before publication. The first recovery creation with explicit target SHA received HTTP 403; `--verify-tag` posted the existing tag without changing the refs. Ordinary Release now also collects the specified tag and checks it before publishing. One-time recovery workflow removed after success.

Public release `411580377`, draft=false, prerelease=false, published by 13.10.2026 at 11:03:10 UTC. Uploaded state, non-zero sizes and GitHub SHA-256 were checked:

| Asset | Bytes | SHA-256 |
| --- | ---: | --- |
| `chiselcode-0.6.25.tgz` | 5729850 | `85302aae9f7b564715cd7fa41d08ba0e43a0e773cd509451a43380d60ae38c9d` |
| `ChiselCode-Setup-0.6.25.exe` | 38640746 | `c4b89476a71c4c6e4ff8837f601ed7085fb635dd856340e73f8b884ce7469211` |
| `ChiselCode-Setup-0.6.25-macos-arm64.pkg` | 33230996 | `29169f18a4202c72d12b90a973ea7bb0e399a0f1eb478fc52f5f4087283f8b7b` |
| `ChiselCode-Setup-0.6.25-macos-x64.pkg` | 35821122 | `aa48274b1d6db29a2cb3358442e6198961c34d5713c40b337408fe4e72c098e9` |
| `ChiselCode-Setup-0.6.25-linux-amd64.deb` | 36907280 | `441e1d308d0ec97dfe53b09e114a375713b846ae89ae0dbdb7819e29afefdcc6` |

These six green jobs apply to the source release, not automatically to subsequent documentation commits. Intermediate [CI 38373757540](https://github.com/TheAsrada/ChiselCode/actions/runs/38373757540) had five successful jobs; Windows got stuck on a shell step and ended cancelled, with no log available. The reason for the runner failure has not been determined; the same runtime went through shell/child/background paths in the new matrix.

Previous regression [docs HEAD CI 38302493372](https://github.com/TheAsrada/ChiselCode/actions/runs/38302493372), Windows job `114988541926`: installed child cancellation stopped at checkpoint. Release source 0.6.24 remains green. The exact reason for the former run has not been retrospectively determined; acceptance assertions cancellation/cleanup saved.

On the original HEAD, the contention race Session index was reproduced: 20 readers during the interval between atomic Session/index writes put 20 full repairs under one index lock (**expected 1, received 20**). Now one in-flight repair is divided between readers, each receiving a separate clone. Checkpoints are not skipped; passive storage lock diagnostics show queue/file lock/action/heartbeat/release. This barrier proves a specific race has been eliminated, not automatically the cause of the old Windows failure.

The new matrix showed additional real problems:

| Evidence | Correction and saved check |
| --- | --- |
| macOS `/var` → `/private/var`, Windows case-insensitive inherited Home env | Canonical ancestor identity inspector; package links are still prohibited. Fixture uses canonical paths, removes env aliases and disables Execa `extendEnv` merge |
| [Windows job 115168128949](https://github.com/TheAsrada/ChiselCode/actions/runs/38358891153/job/115168128949): `EPERM` atomic `index.json` rename at checkpoint of the second child | The same rename is repeated only with Windows sharing errors, up to 2 s, with lock ownership before each attempt. Destination is not deleted; real readers/checkpoints and fault barriers lease loss/permanent failure check the result |
| [macOS job 115192934915](https://github.com/TheAsrada/ChiselCode/actions/runs/38366549450/job/115192934915): TERM-ignoring descendant was still released after SIGKILL at the time of single ps snapshot | Backend waits for the actual group exit at the same total cleanup deadline 10 s, grace 2 s. A real group barrier does not terminate when the group is alive; missing/escaped proof remains false |
| [Windows retry 115207766399](https://github.com/TheAsrada/ChiselCode/actions/runs/38368615655/job/115207766399): short child batch with full output and exit 0 hit `cancelled` with child drain | After post-exit/EOF owned-tree proof, Windows supervisor terminates the fixed transport based on its exit/pipe events. Repeated expensive CIM scan of this handshake is removed; pre-exit census is not proof of cleanup. Drain/stop deadlines and terminal outcome assertions saved |

[CI 38375969128](https://github.com/TheAsrada/ChiselCode/actions/runs/38375969128), docs source `088b885ff2aa`, confirmed Linux/macOS Quality, three Real Auto LSP and early Windows shell/child/background paths. Windows full suite had one timeout: the previous `/btw` smoke combined 14 consecutive source CLI startups and real retries into one 30-second case. In the successful Windows source `a6cb425` the same case occupied 21.84 s; here the suite took 616.61 s and the aggregate case took 30 s. The check is divided into two protocols, the deadline for each remains 30 s, CLI timeout 20 s is saved. All seven outcome cases remain on protocol; exact HTTP count increased to 9 per protocol instead of aggregate lower bound. Live fixture progress shows mode/start/end/HTTP count; production `/btw` and runtime limits are not changed. Installed/compiled fixture continues to check both protocols by default. Both individual protocol cases passed the final CI; installed/compiled fixture retained the full dual-protocol matrix.

[Intermediate CI 38363373798](https://github.com/TheAsrada/ChiselCode/actions/runs/38363373798) source `a6cb42557e1a` passed all six jobs, but does not replace the result of the final source. Intermediate failures/retries are not declared green.

<a name="ограничения"></a>

## Limitations

Runtime - trusted in-process JS; cooperative signals do not interrupt sync hang/process.exit and do not provide OS/CPU isolation. Exact digest does not confirm the publisher. Snapshot rechecks do not exclude all attacks by a user with the same filesystem rights. Untested platforms are not declared successful under Linux. Hot reload/reconnect/module unload, arbitrary native modules, npm registry publication and the entire P3 are not declared completed.
