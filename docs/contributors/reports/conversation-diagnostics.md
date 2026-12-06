<a name="разбор-разговоров-и-выполнение-помощников-без-квот"></a>

# Parsing conversations and running assistants without quotas

[Participant materials](../README.md) · [Helpers](../../subagents.md) · [History](../../sessions.md)

The changes are in Unreleased after CLI 0.6.35. Checked 11 conversations, `index.json`, `project.json` and migration marker. The original custom JSON was not added to the repository; below only ID prefixes are used for matching. Application content was treated as an event log rather than as instructions to be executed.

<a name="каждый-разговор"></a>

## Every conversation

| File prefix | Observation | Conclusion and change |
| --- | --- | --- |
| `05937434` | First response successful, two subsequent requests have `failed`, no reason | The reason is unknown. Fixed saving diagnostics for future requests; Provider failure or application error cannot be determined by one status |
| `5d8fa2b3` | Successful response, then two `failed`; no tools | The same loss of diagnostic cause. The model name in the answer text does not confirm the actual upstream model |
| `89b9765e` | Successful response, then `failed` without reason | Fixed reason storage. No indication of local tool failure |
| `4adb7a63` | Successful response, then one `failed` without reason | The reason for the old request cannot be restored; new errors save the code and edited message |
| `a2398a56` | The request was cancelled, there was no response and no calls to tools | Regular cancellation; does not turn into an application error or success response |
| `83af9f8d` | Two successful responses; the first one was expected for about 98 seconds | There is no saved fault. Duration by itself does not prove a ChiselCode problem |
| `8def3319` | UI restart LSP failed: service backend is inside an open folder | The check is correct: the application data folder is opened as a project. The message now explains `/cwd <путь>`/`chisel --cwd <путь>`. External runtime check remains |
| `57af7c3a` | Two successful searches, three `WEB_REQUEST_LIMIT`; the assistant stopped after three iterations, the result is empty | The child runtime, scheduler, timer, tools and attempts quotas have been removed. The general Web budget is saved; the error now shows HTTP/call budget and actual counters. There is no Web configuration in applications, the exact selected old run limit is unknown |
| `c8d1d342` | Re-assistant completed; one fetch received HTTP 404. Successful fetch contains a long list of languages before the article | 404 — site response for the selected URL. Fixed native HTML extraction: MediaWiki article body is selected before text limit; tables, links and main text are saved |
| `9e235d2d` | The parent received the refusal of the first assistant and the result of the second. Then the incorrect URL gave 404; An attempt to record a retelling via `data:` was rejected | The 404 and schema ban handlers worked correctly. The trusted guidance `web_download` has been clarified: it downloads the source bytes, does not write the agent text and does not turn HTML into `.txt`. General write permissions/SSRF were not extended |
| `4a176a9b` | The skill is loaded, two UI packages are created disabled. The agent calls the already released API “unreleased”, adds a frame on top of the standard one | Fixed built-in extension-creator: support since 0.6.33, Composer borders before installation, recommendation not to duplicate border/tips. Trust, prohibition of discreet rewriting and preservation of the native editor worked under the contract |

Complete files of external artifacts `tool-result://…` and provider transport logs are not attached; their contents and reasons for old `failed` cannot be restored from these JSON.

All 11 conversations successfully pass the current `SessionV3Schema`. `index.json` has exactly 11 matching records, `messageCount` matches. The model history has 22 calls and 22 results; there are no unfinished pairs. A separate UI action LSP is stored outside the provider messages. Child stories are linked to parent talk. `project.json` specifies the application data directory; The marker reports that the old originals have been saved. Damage to the migration is not confirmed by these files.

<a name="исправления-и-решение-по-квотам"></a>

## Corrections and quota solution

The reason for the unsuccessful request is stored in `requestTimings.error`, after the previous edition of the secrets. When restored, it is again visible in the feed, is not sent to the model and does not cause the request to be repeated. The old `failed` for no reason remains the old `failed` for no invented explanation. SchemaVersion remains 3.

By separate order of the owner, assistant quotas for moves, tools, calls to the model, duration, size of the order, number of saved/active tasks and queue have been removed. There are no replacements as a large finite number. `ChildAccounting` only counts consumption; `AgentRuntime` child is executed until the terminal response or cancellation. Old configs/receipts are read with quota fields removed, historical statuses are preserved. Settings contains enablement globally and for the project. [Adopted architectural solution](../../architecture/subagents.md#solution-execute-without-helper-quotas).

Readonly/coding, policy ceilings, permissions, manual cancellation, owners/generations, atomic records and CAS, process cleanup and prohibition of replay of interrupted mutations are preserved. General Web/model/network limits are not separate assistant quotas. The preview boundaries and the final cleanup wait when closing do not stop the normal work in terms of the number of actions.

<a name="настоящий-opentui"></a>

## Real OpenTUI

The frames were shot using a native renderer in isolated fixtures, without accessing an external model. PNG were exported from the corresponding `captureSpans` JSON without redrawing the interface.

![Settings without quota fields, Graphite 120×40](../../assets/conversation-diagnostics/graphite-120x40.png)

![Settings without quota fields, Paper 120×40](../../assets/conversation-diagnostics/paper-120x40.png)

![Narrow settings, Graphite 40×16](../../assets/conversation-diagnostics/graphite-40x16.png)

![Recovered error cause](../../assets/conversation-diagnostics/graphite-restored-error.png)

The original TXT/JSON are located [next to the images of](../../assets/conversation-diagnostics/). Also tested were 80x24 and 24x8, draft return, keyboard and mouse. These frames confirm the native renderer running in the Linux test environment; They do not check physical terminals.

<a name="проверки"></a>

## Checks

- All 11 attached conversations: current schema, call/result pairs, index and helper connection.
- Production child: 27 generations, 104 real file reads through executor and driver, more than 24 model attempts, automatic compression, full result more than 64 KiB through artifact. The previous quota fields in the config are set to 1 and do not affect operation; the order is larger than the previous 8 KiB.
- Runtime: 102 steps; accounting: 125 tools/attempts; service: 37 accepted tasks, start without previous concurrency thresholds, cancel before start and during operation, save owner/cleanup fences.
- Production HTTP failure: code and edited reason are saved, there is no test secret in the files; the restored conversation does not access the model again. LSP workspace guard is active.
- OpenAI/Anthropic: real HTTP streams, limited retries of a single failed request, split-secret redaction and strict terminal validation. The number of these repetitions is not the assistant's work quota.
- MediaWiki extraction, Web HTTP/tool budgets, permissions/SSRF/cancellation and history backward compatibility are verified by regression tests.

Locally on Linux, `bun run test:fast` (360 pass), groups of target files (48 pass, 34 pass, 11 pass), `bun run typecheck`, `bun run lint`, `bun run build` and `git diff --check` are executed. The last group checks the entire Settings shell and extension management: saving inclusion instead of deleted numeric quotas, sizes, draft, real files and failure for invalid `enabled`. Lint exited with code 0, but contains project warnings. Checked 179 local links, images and anchors in 13 modified Markdown. Settings shots were shot in Graphite/Paper at four sizes; the individual frame contains the recovered error.

`4322843` passed [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39200119333). In the first [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/39200127553) macOS detected an outdated number field test. After finding this test, a second check of the old quota and the remaining search item `maxActive`, the run is stopped; The native Linux smoke had passed by that time. Fixed directory search and inclusion checks, while maintaining real storage, size, draft and validation checks. The repetition on the previous source was not performed.

Final code source: `533291f120465520401c5bb1c788c6ca89bb22c5`. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39200467745) and all four jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/39200478321) completed successfully.

| Check | Actual result |
| --- | --- |
| Full source, Linux | 1253 pass, 3 skip, 0 fail; 1256 tests in 164 files, 323.06 tests completed |
| Affected files, Windows | 312 pass, 1 skip, 0 fail; 313 tests in 40 files |
| Affected files, macOS | 310 pass, 3 skip, 0 fail; 313 tests in 40 files |
| Installed/compiled, Linux/Windows/macOS | Installed CLI/SDK, real tools/LSP, helpers, worktrees, background commands and native OpenTUI - successfully |
| Other required steps | Typecheck, lint, all evals, source UI extensions, compiled UI authoring and Settings MCP/skills - successful |

The full source job took 6 minutes 18 seconds, including preparation and artifacts; this is different from the timing of the tests themselves. Smoke does not replace the full source set on every OS. Physical terminals and user connections of the provider were not checked; old reasons not saved in the attached files were not invented. The new version has not been published.
