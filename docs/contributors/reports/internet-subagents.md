<a name="скачивание-файлов-и-контекст-помощников"></a>

# File downloading and helper context

[Materials for participants](../README.md) · [Downloads](../../downloads.md) · [Helpers](../../subagents.md)

Implementation base - `main e8bfad2`, CLI 0.6.30. Implementation completed prior to separate release order CLI 0.6.31; Publication details are below. The Desktop concept repository does not change.

<a name="реализация"></a>

## Implementation

`web_download` is registered in the core WebToolProvider, not in the extension host. It uses the old URL/DNS/TLS/redirect/network boundaries and streaming SafeWebHttpClient with backpressure. Network read permission overlaps with write permission; Plan and readonly are rejected. Coding export is limited to the working copy. System directories are resolved through the OS, without model-supplied shell command.

The network writes to the closed staging canonical Home, does not change the project and does not hold the workspace lease. A local copy near the destination is created and deleted under the destination lease and interprocess storage lock: the short file phase does not allow the root shell to access the sidecar file. The size is checked, SHA-256 and the assignment is revised again. Different disks do not require inter-volume rename. No-clobber uses hard link; overwrite requires immutable assignment and atomic rename. Cancellation applies to network, rate limiter, copy and wait lock. Errors clear staging.

Token reservations and owner envelopes have been removed from assistants. Admission/concurrency, time, number of steps/attempts/tools, permissions and actual spend are saved. Old config/record/receipt fields are discarded when read without losing history and usage. There are no separate input/output/general token quotas. ContextManager uses real capabilities and normal model settings; auto-compaction saves the current task and atomic tool units. Display clipping no longer applies to model input or full result. Preview is limited, the full large answer is stored in an artifact accessible to the parent. Model-visible wait/status does not repeat the full task/context/attempt ledger; native details save the full descriptor.

<a name="проверки"></a>

## Checks

`tests/integration/web-download.test.ts` uses real HTTP server, production executor and policy. Only socket mapping of the public verified address is sent to fixture. Redirect/SSRF, 429/Retry-After/general deadline, break, size, existing file, overwrite, cancellation, lack of workspace-wide lease during networking, competing entries and cleanup are checked. The OS returns absolute paths; XDG is tested with localized and redirected directories.

`tests/fixtures/subagents-context.ts` uses production SubagentService/runChildAgent, real HTTP driver and local scripted model. Legacy configs with tiny quotas do not affect execution: model summary and two generation requests with input above the previous threshold pass, provider output capability 65536, observed spend 270000 and reading the full large artifact. This is a runtime/protocol test, not a quality assessment of the external LLM.

`tests/fixtures/web-download-cli.ts` tests the regular CLI through a custom HTTP proxy and a public address, without production test flags. Checks for the installed npm package and compiled CLI are included in the standard CI. `tui-subagent-settings.ts` opens the real settings with legacy config and checks to save the draft. [OpenTUI](../../assets/internet-subagents/graphite-120x40.png) native frames: Graphite and Paper, TXT/JSON/PNG, 120x40, 80x24, 40x16 and 24x8.

On Linux, `bun tests/fixtures/web-download-live.ts` passed: real public search/fetch, readonly child, main runtime and `web_download` saved the Python image to the system Desktop. The model is scripted and local, there are no paid model requests. PNG signature, 83564 bytes and SHA-256 `515d56e5b2bb0ea82350bc42fca54149ca135815a1c7d3fedd8e44615a77d37a` have been verified; source - `https://www.python.org/static/community_logos/python-logo-master-v3-TM.png`. A repeat online run after staging isolation on `ecfa6ea` confirmed the same PNG and hash; actual path: `/home/agent/Desktop/ChiselCode-network-check-1792051168159.png`.

Locally on Linux we passed typecheck, lint (0 errors; 352 warnings, 53 infos), all 14 deterministic evaluations, build and compile. Full set on `ecfa6ea` - 1216 pass, 3 platform skips, 0 fail, 149 files. Separate checks confirm the correct progress of HTTP compression and the absence of project changes during the network; The root shell sees the result without temporary sidecars. A separate regression proves that cancellation waits for sink writes to start: retry/cleanup do not precede writes to disk. Installed/compiled package smoke completed successfully with real command/side-query/worktree/LSP/subagent/background/UI/loader/theme scripts. The regular `web_download` was separately checked through the installed npm package and compiled CLI: production permissions, public address, user proxy, saved file and SHA-256.

During native checks, three fixtures have been clarified: obtaining model metadata is separated from three generation requests SDK smoke; draft recovery is checked after the real OpenTUI frame; cancellation of durable lock is expected by the usual `await` before error checking. The latter eliminated the hang of promise matcher Bun on Windows when the polling timer was still waiting. Checks for `CANCELLED`, FIFO and the safety of someone else’s lock are preserved; a separate Windows run completed in a second.

A separate early Windows run found PowerShell/C# cold starts exceeding the previous five seconds for Known Folder API. The system request is allocated 15 seconds with the same cancellation; two consecutive requests are checked with a total budget of 35 seconds. For the Web search/fetch test with real parallel checkpoints and reload, a final IO budget of 15 seconds is allocated; for six model steps with Web, editing and real native shell - 30 seconds. HTTP deadline, repetitions, permissions and assertions saved.

Native [matrix CI](https://github.com/TheAsrada/ChiselCode/actions/runs/38741185672) on source `cc945771a1757ee432b9112c51aaf8cc4c76e6b3`, attempt 1, completed successfully in all six Quality/Real Auto LSP jobs Windows, macOS and Linux. Full sets: Linux and macOS - 1216 pass, 3 platform skips; Windows - 1217 pass, 2 platform skips. Everywhere 0 fail, 149 files. Typecheck, lint, evaluations, build, installed/compiled CLI and SDK smoke were completed on each OS; The logs separately confirm native `web_download` with a verified file and SHA-256 in both delivery options. Windows installer is tested by local assembly in CI. The native frames are saved in the artifacts of this run. The subsequent commit of the report does not change the runtime source.

Linux online run does not advertise cloud runner folders as redirected to real OneDrive. The Windows/macOS check uses a real system path prompt, but actual OneDrive sync is not configured in this environment. No-clobber requires hard links; authorization on sites, cookies and resume downloading are not included in this scope. Failure to fit mandatory rules or the order itself returns the constraint of the present model window; individual assistant quotas are not refundable.

<a name="выпуск-cli-0631"></a>

## Release CLI 0.6.31

[CLI 0.6.31](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.31) published on October 15, 2026 at 15:16:04 UTC. The annotated tag `v0.6.31` points to the release source `3d61b6abd004be98c105a7803677e4936c3cddf2`; versions `package.json`, `package-lock.json` and `src/version.ts` are consistent.

Before the tag was created, [native CI matrix](https://github.com/TheAsrada/ChiselCode/actions/runs/38749466513) was successfully completed, final attempt 2: six Quality/Real Auto LSP jobs on this exact source. In the first attempt, Windows Ruby preparation failed with an error, and the runtime test of two coding assistants exceeded 45 seconds. Both Windows jobs were repeated without code changes, timeouts or assertions and passed; The runtime test completed in 38.3 seconds. Final complete sets: Windows - 1217 pass, 2 skip; Linux and macOS - 1216 pass, 3 skip. Everywhere 0 fail, 149 files; installed/compiled CLI and SDK smoke are successful.

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/38757473362), attempt 1, completed successfully: checked the tag sources, collected four installers and the CLI archive with SDK extensions, then published exactly five files. All published files have been downloaded; their sizes and SHA-256 matched the GitHub metadata:

| File | SHA-256 |
| --- | --- |
| `ChiselCode-Setup-0.6.31.exe` | `679944b3d3c73ffe359ffdd3770db2e84a0859f9b3bfcd7a55987e30e9af06a2` |
| `ChiselCode-Setup-0.6.31-macos-arm64.pkg` | `fc3d2a000afbca114b7b234bae25f1c25bf4d690a6c98d4ce30e387ac2b76585` |
| `ChiselCode-Setup-0.6.31-macos-x64.pkg` | `c9f4e74057aa732861775cb9dac41835f67983784bca595acdb6582d39da1739` |
| `ChiselCode-Setup-0.6.31-linux-amd64.deb` | `9520b6f4f785854a5d64478903be2ed421c91fb74eab2af50eaa8ee784919bc8` |
| `chiselcode-0.6.31.tgz` | `d4c8f7e930bab63db32b15fa20ccab7426cf06363dbffe873e386a595fbff8e6` |

On Linux, the payload of the published DEB was extracted and the published npm archive was installed in a separate temporary directory. Both CLI showed 0.6.31 and passed `web-download-cli.ts`: production permissions, public address check, trusted proxy, stream file and checked SHA-256. The npm package is additionally checked for the import of public SDK extensions and the presence of declarations. Publishing to npm registry failed.

Native CI ran runtime on Windows x64, Linux x64 and macOS arm64. macOS x64 tested by cross-build; failed to launch on Intel Mac. Online installation of published EXE/PKG and actual OneDrive synchronization have not been tested. Windows and macOS installers are not signed; macOS notarization is missing.
