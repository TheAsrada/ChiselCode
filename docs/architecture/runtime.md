<a name="цикл-запроса-и-исполнение-инструментов"></a>

# Query cycle and tool execution

[Architecture Map](../architecture.md) · [Development](../development.md) · [Security](../security.md)

Main runtime contracts: model request, states, context, tools and access restrictions.

<a name="путь-запроса"></a>

## Request path

Manual `/compact` uses the same `conversationId`, `generation` and owner life signal as a normal foreground request. Canceling it only completes the compression. Handlers update the current projection of the conversation and the connection of assistants/background tasks; Late context metrics apply only to the model's committed connection. This preserves checking for legacy ports during a real change of ownership.

```mermaid
flowchart TD
  UI[CLI / TUI] --> Run[app/run-prompt]
  Run --> Runtime[AgentRuntime]
  Runtime --> Context[ContextManager]
  Context --> Frame[ContextFrame: instructions + summary + recent protocol units + schemas]
  Frame --> Turn[TurnRunner / ProviderAdapter]
  Turn --> Events[RuntimeEventBus]
  Events --> Session[Durable transcript / runtime state / checkpoints]
  Events --> UI
  Events --> Eval[Eval trace recorder]
  Runtime --> Scheduler[ToolScheduler]
  Scheduler --> Executor[ToolExecutor]
  Executor --> Mode[AgentMode: tool effect check]
  Mode --> Prepare[Handler prepare]
  Prepare --> AfterPrepare[tool.afterPrepare veto]
  AfterPrepare --> Permission[PermissionPolicy / ApprovalResolver]
  Permission --> BeforeExecute[tool.beforeExecute veto]
  BeforeExecute --> Execute[Core rechecks / lease / Handler execute]
  Execute --> Editing[EditingService: preflight / revisions / commit / rollback]
  Execute --> Sandbox[SandboxExecutor]
  Execute --> Artifact[ToolResultStore]
```

`src/app/run-prompt.ts` collects dependencies, configuration and persistence. `AgentRuntime` controls turn transitions, and `TurnRunner` normalizes provider stream. `src/core/agent-loop.ts`, `src/tools/registry.ts` and `src/commands/run.ts` are retained as adapters of the old API; business logic tools are located in handlers, executor and editing service.

`TuiWorkspace` owns a separate `TuiTabExecution` of each tab: active run, queue, AbortController and approval resolver. Follow-up saves a snapshot of the model, workflow and permissions and runs after the previous request for this tab. Background confirmations survive screen switching; Ctrl+C deselects only the selected tab. The first saved checkpoint assigns the session ID to the owner so that opening the history does not create a second launch of the same session.

In one process, `WorkspaceCoordinator` syncs tools along the canonical paths of the workspace, shared Git root, and action resources. Readings share access; change holds exclusive access until the end of execute and rollback. Waiting for approval occurs without blocking. EditingService rechecks revisions of files under lock; process/git actions with a stale state return `STALE_WORKSPACE` after preparation. Canceling a wait frees the queue and does not remove ownership of the workspace.

## Scratch Workspace

`src/scratch/workspace.ts` addresses the temporary folder with the key from the canonical path of the project or working copy and the session ID. The key and base folder are specified by the kernel. The tree appears the first time it is allowed to be used. File management checks object types and path boundaries, and the write first syncs a private temporary file and then atomically publishes it to the same folder. The intermediate file remaining after a failure is removed during the next crawl. The complete catalog can be deleted via `clear`.

Scratch is stored in `ChiselCode Home/scratch/` even when the parent directory is opened. `WorkspacePolicy` excludes ChiselCode overhead from file operations of such a project. Scratch tools access their session folder through a separate file boundary.

`scratch_workspace` goes through a regular ToolExecutor with the effect `workspace_write`. `run_shell` with `scratch: true` saves the project and Git resources in the access plan and adds a temporary folder to it. The working folder of the process changes, but the project identification, shell policy, process control and log remain standard. Before launching, the contents and limits under the blocking are checked. When moved to background, an existing ownership transfer also holds the temporary folder until the process is confirmed to complete.

Cleanup uses the existing resource ownership registry. After seven days, runtime deletes only free folders and rechecks the time after receiving the lock. Opening runtime starts a background pass at intervals no more than once per hour per process. Deleting a conversation recording releases the index lock before attempting to empty the folder. If an unconfirmed command remains after a disaster, its resources withstand the normal process backend recovery procedure. [Agent script](../scratch-workspace.md).

<a name="аргументы-и-восстановление-цикла"></a>

## Arguments and Loop Restoration

`app/GitCapability` checks for the presence of `.git` in the canonical folder and its ancestors before selecting schemas without running Git. Only core-owned `git_status`/`git_diff`/`git_commit`, builtin worktrees and `submit_coding`, which needs a Git copy, are hidden in the regular folder. The attached project and `.git` worktree file remain accessible; marker is not considered a repository integrity check or permission. The marker access error is not replaced by the lack of Git. The Snapshot is updated before each foreground/child request, so `git init` and the removal of `.git` are counted in the same conversation.

The generic `ToolCatalog` accepts the availability port from the app, excludes unavailable schemes, and `ToolExecutor` re-checks the snapshot to parser/prepare/approval/execute, including calls from the old history. The request-only instructions explicitly indicate the absence of Git and the prohibition of bypassing this limitation of a regular local task through the shell. Explicit instructions to initialize Git are allowed under the previous shell permissions. External GitHub/MCP services are not considered local Git and are not disabled by this flag.

Local Git reads differentiate between no repository and operation failure. The general Git driver recognizes a specific `fatal: not a git repository` in a fixed locale; `git_status`/`git_diff` return the non-error state `details.git = { available: false, reason: "not_repository" }`, while commit and other operations retain the explicit `GIT_NOT_REPOSITORY`. Damaged `.git`, bare checkout, permissions and other errors are not considered a lack of repository.

`ToolExecutor` leads the tool's JSON Schema representation of arguments through `src/tools/input.ts`, then calls the former parser to prepare, approve and execute. Only string numbers/booleans and `null` are converted for optional fields that are explicitly not nullable. Required and nullable fields are preserved; composite diagrams and links are not guessed. Unknown parameters are passed to the validator, and commands, paths, file contents and IDs are not rewritten. Parser still checks ranges, UUID and handler constraints; Plan blocks an invalid effect until the arguments are parsed. The same rule applies to sending a shell to the background.

The list of corrected fields ends up in `details.inputCorrections` and the text tool result; the original arguments and fingerprint of the call remain in a durable record. Repeating the same ID returns the saved result without repeating the effect. The Zod error contains a short list of fields and a recommendation to fix the call.

Checking for three identical failures is also performed before searching for handler and parser. The first `REPEATED_CALL_DETECTED` is returned to the model as a normal result: it can change the arguments or approach. If two consecutive tool batches consist entirely of calls that have already been blocked, `AgentRuntime` terminates the request with this code after saving all tool results. A successful or otherwise unblocked result resets the counter for such batches. The check applies to the current query and also applies to helpers without a general iteration limit; the remaining calls still respect the existing fingerprints and workspace version.

The completion of the task is checked using the text of the model's current response. Comments before tools do not replace the empty result: runtime requests a text response once, and after the second empty response stores the provider error. The full text of the completed response serves as the source of the result, regardless of the presence of streaming deltas and middleware extensions.

Sources of solution, reproduction and limitations of checks: [tool cycle stability](../contributors/reports/tool-cycle-reliability.md).

`TOOL_FAILURE_LIMIT` further limits the eight-step sequence to only errors, even with different names and arguments. Whole batches are counted; at least one error-free result resets this sequence. Changes already made and all tool results are saved until stopped. Waiting for approval is not replaced by this limit.

## Plan / Build

`src/runtime/agent-mode.ts` defines the modes, instructions and policies of allowed effects. Plan only shows the models of the `effect=read` and `effect=external_read` tools. Executor re-checks the mode before parse/prepare/approval, including for unknown call models and pending approvals. Build retains the existing PermissionPolicy. Mode instructions are added when each context is assembled, including emergency compaction.

`session.mode` stores the selected mode; `session.runtime.turnMode` fixes the request mode. In TUI, `agentMode` belongs to the tab controller, `runningMode` shows the running query. The queue seizes mode when sending. Switching the UI does not change the runtime of the current request. Saving the selection after idle uses metadata update under the same lock as checkpoints; the full transcript is not overwritten by the outdated copy. More information about solutions and sources: [agent modes](../agent-modes.md).

<a name="политика-подтверждений"></a>

## Confirmation Policy

The order of confirmations is set separately via `ApprovalMode`: `default`, `acceptEdits`, `dontAsk`, `bypassPermissions`. `session.approvalMode` stores the selection of the next request, `runtime.turnApprovalMode` stores a snapshot of the current one. TUI and the queue capture it along with the workflow; `run-prompt` passes to runtime and executor. `setExecutionModes` saves both settings atomically without replacing history. Old `ask/auto` are converted to `default/acceptEdits`. [User instructions](../permissions.md).

`PermissionPolicy` resolves `allow/ask/deny` after checking the Plan constraints and preparing the action. Accept edits automatically resolves effect `workspace_write`; `process`, `git_write`, `library_write` and external changes are checked separately. Dont ask rejects actions that require confirmation. All modes retain explicit prohibitions, path restrictions, and file relevance checks.

Bypass availability is stored only in the user config and is checked by runtime before the start of the request, each action and execution of the prepared action. Disabling it returns the selected Bypass tabs and queue to Manual and revokes access for the next actions of the active request. Settings entries are serialized with a theme and sidebar; The UI doesn't play instruments; Permissions are issued by PermissionPolicy via the approval resolver. For the Web, a separate explicit confirmation may allow a search or one domain for the duration of the current session.

<a name="mcp-через-существующий-runtime"></a>

## MCP via existing runtime

`ToolSpec` stores structured `source` (`local`, `skill`, `mcp`, `web`), effect and, if necessary, `workspaceAccess`. MCP source saves server ID, original name, title, annotations and classification. `McpToolProvider` represents exactly one server; `ToolCatalog.replaceProvider` atomically publishes its snapshot. Calls are made by the same `ToolExecutor`, PermissionPolicy, scheduler, approvals, checkpoints and ArtifactStore as local tools.

```mermaid
flowchart TD
  Catalog[ToolCatalog] --> Local[LocalToolProvider]
  Catalog --> Skill[SkillsToolProvider]
  Catalog --> MCP[McpToolProvider: один сервер]
  MCP --> Manager[McpConnectionManager]
  Manager --> SDK[McpConnection / официальный SDK]
  SDK --> Stdio[Stdio]
  SDK --> HTTP[Streamable HTTP]
  Manager --> Trust[ConfigStore / fingerprint trust]
  SDK --> Secrets[CredentialStorage / redactor / authentication]
  Manager --> UI[/mcp / CLI doctor]
```

Manager separates the connection lifecycle and cancellation of each call. In TUI manager, it is common for tabs of one project: canceling the wait for one tab does not interrupt the initialization for the rest. Explicit states (`connecting`, `connected`, `authentication_required`, `reconnecting`, `error`, `disabled`, `disconnected`), budget reconnect is limited and does not repeat tool calls. A lost change is returned by `executionUnknown`; the new catalog snapshot is checked by fingerprint before calling the already prepared handler. SDK receives an accurate discovery snapshot via `toolDefinition`, excluding hidden retry of the operation in case of parameter negotiation error. Duplicate tool names are eliminated entirely so that an ambiguous schema does not change the action classification.

`McpRuntimeBinding` connects providers and `discover_mcp_tools` to a regular directory. Turn selection limits the number of MCP circuits to 32 and 96 KiB, takes into account prompt, pinned/explicit/recent tools; Plan filtering is performed before selection. Model providers receive deterministic valid wire aliases; session/runtime preserve canonical `server.tool` so OpenAI/Anthropic name restrictions don't break namespaces.

The transport resolves secret/env references, separates stderr from MCP stdout and normalizes SDK errors/results. Redactor is applied before events, results, artifacts and checkpoints. Progress is a temporary runtime event, not a transcript message. Capabilities resources/prompts/tasks are saved in connection info. The Skills over MCP extension uses `resources/read` through the [skills catalog](mcp-skills.md); `McpAuthentication` allows the official SDK OAuth provider. Automatic sampling/elicitation is not enabled, unsupported `input_required` does not become a dummy termination. [Workflow, trust model and restrictions](../mcp.md).

## Native Web

`WebToolProvider` registers `web_search` and `web_fetch` through a common ToolCatalog. Their effect is `external_read`, permission is `network`, workspaceAccess is `none`. Therefore, Plan allows them, read scheduler runs in parallel, and network wait does not hold workspace lock. AgentRuntime and UI do not contain HTTP code. [Decision on quotas, migration and search routing](web-search.md).

The built-in `web_download` of the same provider has the effect `workspace_write`: PermissionPolicy intersects the Fetch network permission with the write permission, Plan/readonly does not receive a handler. SafeWebHttpClient streams to core sink with backpressure; the general deadline includes no more than three attempts and Retry-After. Desktop/Downloads directories are resolved through Windows Known Folder API, Foundation, or XDG, not by model assumption. The network writes to the closed staging canonical Home without project changes. A local copy at the destination is created, checked and cleared under the destination lease and interprocess lock: hard link without rewriting or rename with a second revision check. Copying between volumes does not require intervolume rename. The network does not hold workspace/Git lease; a regular shell retains its protection. [File downloading and restrictions](../downloads.md).

`ExaSearchBackend` and `ParallelSearchBackend` use the common `HostedMcpSearchClient`: the official SDK/Streamable HTTP starts with the supported `initialize` (legacy negotiation) endpoints of these fixed endpoints, without the unsupported `server/discover`, and calls only the fixed search tool via the SafeWebHttpClient. SDK cannot change endpoint, execute another tool, or receive automatic sampling/elicitation. Adapters separately validate payload and normalize title/URL/domain/snippet; server schema and protocol envelopes do not go into the model directory. Parallel uses only `web_search`, pages are read by native fetch.

`AutoSearchBackend` is a regular WebSearchBackend with a fixed chain Exa → Parallel or Brave → Exa → Parallel if there is a key. All candidates are announced in the preview tool. PermissionPolicy issues a capability only for the listed and allowed hosts, re-checking deny before connecting. The router uses these destinations, divides a single timeout between attempts and tries each service no more than once if there is a quota/outage/HTTP 401 or an incorrect result/missing search capability. For the latter, RuntimeError contains the trusted local phase; no damaged data becomes evidence. Deny, HTTP 403, SSRF, changing the protocol endpoint and canceling do not cause failover. Within a lifetime provider, the last successfully responding backend gets priority; eligibility is recalculated by capability for each call. If it fails, the remaining allowed backends are available again, without permanent blocking of the service and hidden replay. Result saves the real provider and routing.attempted; a successful empty result does not change the service. Explicit provider does not use this router.

`ToolSpec.guidance` contains native tool instructions. `ToolCatalog.instructionsForTurn` includes them for actually selected and available tools, excluding MCP, extension and arbitrary skill content. For regular skill handlers, the text fixed by the core during creation is used, and not the body of the skill or the modified spec. Runtime receives instructions through the common extension point RuntimeTools to token budgeting/compaction; tool schemas and transcript do not contain guidance. Disabling Web removes its instructions the next time you select a directory. The general rules of untrusted external data apply at all times. [Full system prompt contract](system-prompt.md).

`src/network` separates user proxy/CA/mTLS from runtime and UI. `networkRequest` shares TLS and credentials proxy/origin; `enterpriseFetch` provides SDK streaming HTTP with identity deselect and reselect when redirecting. Direct SDK requests use native Bun fetch with proxy explicitly disabled; separate Node transport separates TLS proxy/origin. This preserves the native lifecycle of threads where proxy separation TLS is not required. LLM drivers and HTTP MCP use a common interface, and SafeWebHttpClient additionally checks DNS and tunnels CONNECT to a public IP with byte/decompression/redirect limits. [Network setup](../network.md).

```mermaid
flowchart TD
  Executor[ToolExecutor] --> Policy[PermissionPolicy: network capability]
  Policy --> Web[WebToolProvider]
  Web --> Search[WebSearchBackend: Auto / Exa / Parallel / Brave]
  Web --> Fetch[WebFetchService: session cache]
  Web --> Download[Core web_download: streamed staging]
  Search --> HTTP[SafeWebHttpClient]
  Fetch --> HTTP
  Download --> HTTP
  Download --> Publish[Verified SHA-256 / destination lease / atomic publish]
  HTTP --> URL[UrlPolicy: DNS and IP validation]
  HTTP --> Network[Shared networkRequest: proxy / CA / scoped mTLS]
  Fetch --> Extract[LinkeDOM / Readability / bounded Markdown]
  Web --> Results[ToolResultStore / source metadata / runtime events]
```

Network permission by default allows public search/fetch; explicit Ask/Deny are preserved, project config only limits user rights. Deny and Web disable are checked before Allow, tool/domain/session grants and Bypass. Capability is issued by the executor after a successful policy check or approval and checks every connection, including redirects and reading from cache. Allow does not replace the separate URL/DNS/SSRF boundary. Explicit deny and Web disable revoke access even after confirmation. With Ask, confirmations of parallel calls are serialized; After the first session grant issuance, the pending call rechecks the policy. Grants are stored only in process memory, scope includes workspace and session ID.

URL policy allows public HTTP/HTTPS on ports 80/443 without credentials. All are checked DNS answers; transport connects to the selected validated IP, and Host/SNI and TLS certificate validation use the original hostname. This eliminates the duplicate DNS lookup between the check and the connection. Each redirect repeats the check; another domain name requires a valid permission. HTTP client limits response headers, connection/total timeout, redirects, compressed/decompressed bytes and cancellation. There is no separate Web limiter: counters for tool calls, HTTP exchanges per move/minute, start intervals and concurrency quota have been removed. The general read scheduler of tools is preserved. Compatible preprocess migration removes only the old `maxRequestsPerTurn`/`maxConcurrent` in user/project config, while maintaining other strict checks.

Exa, Parallel and Brave are behind the WebSearchBackend interface and use fixed endpoints. Exa and Parallel agree on MCP without API key; Brave does not transfer the key during redirects or other backends to Auto. CredentialStorage stores the link; SecretRedactor removes the known key to events, artifacts and checkpoints. Fetch does not require a search key.

Extraction builds the limited DOM, removes UI noise and saves headings, lists, tables and code blocks. LinkeDOM provides a small DOM parser, Mozilla Readability helps pages without main/article; native Markdown serializer saves technical examples without browser runtime. Cache stores only extracted documents, aliases canonical URLs, TTL and limited LRU. The session stores source metadata in invocation result details, without a separate search index. Generic result references preserve the origin "open"/"search hint"; compactor wraps observed URLs and artifact URIs into importantReferences, including the model summary, with an explicit untrusted data flag.

Tool results are marked `contentTrust: untrusted_external`. A closed artifact store stores this label in the sidecar; `read_tool_result` repeats short reference framing for any range, including repeated offload. The sources and warning remain tool protocol data and do not become system/developer instructions. Model instructions require checking important snippets through fetch and referencing the public final URL. Deterministic fixture evals check protocol and policy; The resistance of a particular model to prompt injection requires a separate live eval.

<a name="три-вида-состояния"></a>

## Three types of condition

| Essence | Contents | Behavior during compaction |
| --- | --- | --- |
| `session.messages` | Full durable transcript, including calls/results | Can't be deleted or overwritten |
| `session.context.activeCheckpoint` | Structured summary, border index, time and evaluation tokens | Updated; the model gets summary and recent tail |
| `session.runtime` | Turn state, invocations, observed file revisions, loop guard | Saved at checkpoint and resume |

Project sessions use `schemaVersion: 3`, public providerId/profileId. Lazy migration v2 saves transcript and adds runtime/context without recording when reading. When loading, the checkpoint boundary is checked by the length of the history; when assembling the context, it is checked by atomic protocol units.

After recording usage in `mainSpend`, the session recorder passes the updated session to OpenTUI before the tool executes or the next model request starts. The tab controller checks the owner generation and session ID, then merges this snapshot with subagent and side-question spending by revision. Checkpoints and task completion reuse the same total. The storage schema and SDK format stay compatible.

<a name="контекст"></a>

## Context

Based on the model ID, the base text GPT‑6.2 or the universal base is selected. Design rules, skill catalog and screened JSON snapshot of the environment are collected in the same way. Additional instructions vary depending on the available tools and mode. [Composition, assistants and checks](system-prompt.md).

ContextManager considers system, instructions, summary, messages and tool schemas. Budget is calculated after calculation: output is limited by the model's capabilities and the free space after buffer, with no general limit of 4096 or a quarter of the window. The well-known separate input limit is also respected. Manual constraints do not increase the actual limits of the model.

Drivers read limits via a configured connection: OpenAI-compatible `/models`, Anthropic model metadata. A metadata retrieval error does not block the request; backup exact ID parameters are located in `src/providers/model-limits.json` with a link to [models.dev](https://models.dev/api.json) and update date. Unknown IDs do not receive similar name limits. For OpenAI, unknown output is not sent; Anthropic requires an explicit limit, obtained from API, directory, or config.

`context_updated` passes a snapshot of the current projection to the session and UI before calling the model and after the response. Official Anthropic uses count-tokens API. If it is unavailable for other adapters, the rating UTF-8 bytes / 3 is applied; the measured provider input calibrates subsequent history changes. The cache is taken into account once according to the semantics of the protocol. Hidden reasoning/output usage is not added as if this text is stored in history. After compaction, the new projection is calculated again; in local counting, the ratio of the observed size to the local estimate is transferred to the new projection. Cumulative session usage remains separate. The UI marks the score with `~` and does not show the percentage for an unknown window.

Compaction works on atomic units: assistant with several tool calls and all corresponding tool results form one unit. Pending unit and the newest unit are saved entirely. The last user request is captured verbatim, even if there were many tool calls before and after it. If the required context already exceeds budget, runtime returns `CONTEXT_BUDGET_EXCEEDED`. When autoCompact provider is enabled, overflow allows one emergency compaction and one retry per run only if the request size has actually decreased.

Summary contains goal, user constraints, architecture, decisions, completed work, changed files, verification, failed attempts, open problems, references and next action. Production composition roots pass the model summarizer to the ContextManager: the same adapter/model receives the previous summary and the old history prefix as data, without tools. Logs and payloads are limited to preview with links to artifacts; user instructions are not cut off. The answer should be complete JSON according to the scheme. Verification is taken from the observed tool results, changed files are supplemented with the actual undoStack. If the window is unknown, the response is truncated, or the response is unavailable, deterministic fact retrieval is used, preserving the entire user message. Login errors and quota exhaustion interrupt the progress. [Duration and repetitions of summary requests](provider-streams.md#decision-to-retry-the-request).

Compaction first builds the checkpoint candidate and considers the full request before/after. Only context reduction allows activeCheckpoint replacement; cancellation does not replace it. Durable transcript does not change. Started/completed/failed events control the time card, and successful `context.compactions`s save position, tokens, precision, source and time for replay. These UI fields are not included in ChatMessage. `context_summary_usage` accounts for the available cost of each summary attempt separately from the agent's response.

There is no permanent file tree in the system. `InstructionResolver` reads root `CLAUDE.md`, `AGENTS.md`, `CHISEL.md`; native `CHISEL.md` takes precedence in case of conflict. Instructions are the context, permissions are executed separately. Directory-scoped resolution remains an extension of the next stage.

Larger outputs are stored in a private session artifact store. In the model-visible result there remains a short preview, `tool-result://UUID` and an indication of `read_tool_result`. Reader only accepts artifact URI and a range of strings; workspace boundary does not expand. Full diffs remain separate UI fields.

<a name="исполнение-инструментов"></a>

## Instrument performance

`ToolCatalog` stores definitions and selection API. `LocalToolProvider` and `SkillsToolProvider` supply handlers; the new provider does not require changing AgentRuntime. Handler accepts schema-validated input, builds a plan without mutation, then executes it after policy/approval. Approval interaction is located exclusively in executor / approval resolver.

Invocation passes `queued → prepared → awaiting_approval/running → succeeded/failed/denied/cancelled`. Pending approval does not turn into provider result and does not delete the assistant message. Before the pause, `AgentRuntime` collects all completed batch results from the original call ID, including the results after the pending approval call. Resume only executes calls without tool result; waiting again does not add duplicates. Deny becomes a short error tool result, after which the model can continue.

Durable transcript maintains recording order: for example, A/C before pause and B after confirmation. `assembleMessages` orders the results of the completed protocol unit by the original tool calls to calculate the context and request the provider: A/B/C. The saved history, ID, content and error flag do not change; an incomplete unit is not rebuilt.

A successful duplicate call ID with the same canonical input returns the saved result. ID with a different input gives `PROTOCOL_ERROR_DUPLICATE_CALL_ID`. An Invocation saved as running before the crash is not replayed automatically: `INTERRUPTED_INVOCATION` is returned because the outcome of the mutation may have been unknown.

A completely read-only batch is executed by a maximum of four workers. Mixed batch goes sequentially in provider order; the results retain their original order no matter the completion order. AbortSignal goes to handlers and shell. Canceled calls receive an explicit state and result. Host executor terminates the process tree and reports `sandboxed=false`; permission policy is not an OS sandbox.

Both paths of the regular `run_shell` - `BackgroundTaskService.foreground` and `HostSandboxExecutor` - receive `ManagedOutcome` and undergo the general conversion `tools/shell-result.ts`. The process layer stores observed `exitCode: number | null`, `signal`, stop reason, cleanup confirmation and monotonic measurements `waitMs`/`cleanupMs`. It does not evaluate the `128 + N` shellcode. The purified stream forms a common `ProcessLog` from the [process layer](../../src/processes/log.ts). The module is used by the background service and HostSandboxExecutor; it depends on the process capture contract, runtime errors and redaction, without depending on the background service. The summary is not mixed into the log.

Public `ToolExecutionResult` does not change. Optional `details.shell` contains `reason`, `stopReason?`, `exitCode`, `signal`, `timeoutMs`, `waitMs?`, `cleanupMs?`, `cleanupConfirmed`, `captureComplete`, `captureFailed`, `summary` and when transferring the log `outputOffloaded`. The top `details.exitCode` is retained, the unknown value is `null`. `normalizeResult` leaves a summary in `output` for the `tool_result` model message and transfers the already cleared log to artifact; incomplete capture is clearly indicated. Old results without `details.shell` are read the same way. A hook can format a successful response, but not change the observed outcome, summary, or cleared log. Late AbortSignal does not overwrite the confirmed outcome; the canceled execution is saved as `cancelled`.


After three identical failures without runtime workspace change, the next call receives `REPEATED_CALL_DETECTED`. This is a signal to change strategy, and not an automatic stop of the entire agent. Grep uses rg, and in its absence - built-in search; traversal excludes ignored/symlink paths and limits the volume.

## Editing

Read writes canonical path → SHA-256/size. These observations survive the resume. Write/edit/delete an existing file requires a fresh read; a change after read or approval is detected by a recheck before commit.

`apply_patch` supports Add/Update/Delete, Move to, multiple hunks and files. All paths, revisions, hunks and final contents are checked before the first mutation. Commit prepares sibling temporary files, saves mode and replaces files via rename. If a failure occurs, operations already applied are rolled back. Concurrent change that interferes with rollback is explicitly listed in `PATCH_PARTIAL_FAILURE.details.rollbackFailed`. This host implementation does not promise a complete filesystem transaction and protection from all OS-level TOCTOU races.

EditingService returns semantic model message, structured diffs, changes and new revisions. Session retains the same undoStack; editing is independent of its format. Managed skill files use the same batch commit in a separate, explicitly permitted storage area. For skill update plan is also fixed until approval; project read-before-write does not apply to this explicit managed-library update.

<a name="архитектурные-инварианты"></a>

## Architectural invariants

1. AgentRuntime does not access the filesystem directly.
2. Tool handlers do not show UI approvals.
3. Compaction does not destroy durable transcript.
4. UI-specific diffs are not sent by the provider.
5. Workspace-changing tool invocations pass permission policy.
6. Structured file mutations pass EditingService; shell and Git are executed through their own process contracts after policy.
7. Model-visible output may differ from raw artifact.
8. Permission policy is not considered sandbox.
9. Provider wire quirks and SDK errors are localized in drivers; TurnRunner accepts generic stream.
10. Changes in agent behavior should be accompanied by conformance tests and measurable eval cases.

## Evaluation

`bun test` tests deterministic mechanics without a paid model. `evals/` creates an isolated copy of the fixture, runs setup, starts the real AgentRuntime and evaluates the commands, filesystem, forbidden diff paths and observable trajectory. JSON and Markdown reports save separate success/failure/infra_error/safety_violation, trace, tokens, tool/turn counts, compaction, artifacts and timings. Baseline comparisons require the same task/trial/model/provider/fixture hash/settings.

The Scripted provider measures the mechanical correctness, not the intelligence of the model. Live suite is launched manually or workflow_dispatch with the exact model ID and credentials; runtime-only scripted cases are marked `mockOnly`. PR CI only uses conformance and deterministic evals. The current baseline of the old runtime is `evals/baselines/runtime-v1-mock.json`. Comparative adapters Claude Code/OpenCode, model rubric grading and expensive scheduled benchmarks are not included in P0.

<a name="формат-сессий-и-совместимость"></a>

## Session format and compatibility

`requestTimings` stores optional `error: {code?, message}` for the reason the request failed. The message goes through the same secrets revision before being recorded; it is restored in chat outside provider messages. SchemaVersion remains 3; an old entry for no reason is read without a fictitious diagnosis.

The session retains the operating mode `mode` and the order of confirmations `approvalMode`; runtime stores individual snapshots of a running query. Tabs and queue retain their own values. Metadata is changed under general locking without rewriting history. For an old session without approvalMode, the default value is determined by the project configuration. More details: [permission](../permissions.md).

The project session saves schemaVersion=3, providerId (an arbitrary string), profileId and model. Full correspondence, runtime/context, summary/checkpoint, undo and structured interface diffs are saved. Format v2 with provider migrates in memory to providerId and `${provider}-default`; slash namespace is replaced with a hyphen in the old profile ID. When reading, the file is not overwritten. The following checkpoint/save/rename atomically saves v3. A separate session backup is not automatically created; configuration backup is described in [settings transfer](../provider-migration.md).

An unknown or remote provider does not interfere with reading the history and summary. The new request receives a controlled unavailable error; you need to explicitly select an available profile. A missing profile also requires selection. Session index schemaVersion=2 - recoverable cache: old or damaged index is built from files without overwriting them. The previous project registry schemaVersion=1 does not change. For old calls, a non-persistent compatible alias provider is retained; the stored identity is independent of the enum.
