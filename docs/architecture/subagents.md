<a name="внутренний-сервис-помощников"></a>

# Internal assistant service

[Contents](../en/README.md) · [Architecture Overview](../architecture.md) · [User Help](../subagents.md)

<a name="composition-и-полномочия"></a>

## Composition and powers

The general basis of the system prompt is the same for the main and child models. The assistant receives his own catalog of skills and access to the staff `load_skill`; installation and recording of skills remain prohibited. [Assembly and trust boundaries](system-prompt.md#assistants).

`SubagentService` - core-owned repository/application service. `defaultExtensions` links it to the real `runChildAgent`, the common WorktreeService and `builtin.subagents`. An empty ExtensionHost remains empty. Activation, lookup and command listing do not run models or copies.

The Core binding captures the Session/conversation/root/generation, profile, model, endpoint, policy, and snapshot of the conversation. DTO does not contain keys, SDK, renderer or mutable Session. Linked foreground command receives narrow `subagents` port with submit/list/status/wait/result/cancel; submit goes through the same production tools and executor. Initiated calls are tracked until the invocation is released; The accepted task lives until the owner closes, not the end of the callback. The saved invocation port is rejected after completion. `/btw` does not receive this port.

`controlActions` is explicitly specified in the command contribution, validated and recorded along with the callback. TUI calls limited `executeControl` to foreground queue for list/status/wait/result/cancel. The context contains the verified owner port, without tools/model. Submit remains a normal allowed action. There is no classification based only on the line `/agent` in the renderer.

Internal capabilities are not public SDK. In-process JavaScript is not sandboxed; restrictions apply to the provided API, not arbitrary system imports.

<a name="принятие-и-scheduler"></a>

## Acceptance and scheduler

Preparation synchronously captures immutable task/model/config/reference projection before allocation and approvals. The model snapshot includes factory drivers from the providers catalog. The child runtime uses it along with the captured definition, profile and endpoint. The optional `model` changes the ID and original model limits in this shot. The executable driver and credentials remain inside runtime.

Stable operation key — parent Session, turn and invocation ID. Retry returns the previously accepted task. Durable allocation and parent receipt precede scheduler/model/create. Save error does not launch child.

Each accepted task runs after durable allocation, without quotas on the number of tasks, queue or concurrency. Start deferred beyond parent executor lease; wait/network/approval does not hold filesystem, common Git or registry locks. Mandatory serialization of single resource operations and the common ApprovalArbiter are preserved.

Coding start uses a separate technical Session and a real P2.1 executor for create. Private worktree plan allows only core creation consumer. The Generic revision check for this private create is replaced by precise repeated checks of captured OID, Git identity, its registry record and destination: creating a neighboring managed copy does not make its own intent obsolete. Common write lease is preserved; approvals do not hold lease. This is not an exemption to arbitrary Git or shell.

<a name="дочерний-runtime-и-контекст"></a>

## Child runtime and context

Each child has a new Session, ContextManager, event bus, checkpoint writer, tool runtime, signal and a real AgentRuntime loop. Readonly uses scope origin; coding receives verified detached root and separate extension/LSP scopes. Parent pending protocol/observations/undo are not cloned. Handoff — bounded reference data with provenance; context none excludes history, preserving the task, applicable owner/project constraints and hard policy. Required task/system/tool ​​schemas are checked before the network; reference units are deleted entirely with truncation.

`recovery: new_child` prohibits execution of initial pending protocol blocks. Viewing a saved child and a regular CLI resume do not start a new unrestricted runtime. After a crash, only examination of the result and a new explicit instruction are allowed.

<a name="права-подтверждения-и-ограничения"></a>

## Rights, Acknowledgments and Restrictions

`ChildToolPolicy` first checks the mode, actual handler identity and sealed spec fingerprint; then crosses frozen parent policy with live origin/user/child policy. Checks are performed before prepare and execute. Plan prohibits coding regardless of Bypass/JSON. Readonly does not receive shell/write/delegation; coding receives workspace edits and a resolved run_shell, but not shared Git writes, lifecycle worktrees, skills writes, MCP or arbitrary extension tools. Web redirects recheck both network policies, and not just the first URL.

Application ApprovalArbiter does not preempt the active request. Among those waiting, the foreground gets priority; after two foreground admissions, the next child is available. Address includes root owner, child/session/invocation/generation/mode/cwd. Session grants do not extend the frozen ceiling. Noninteractive approval completes the task with honest approval_unavailable, without freezing and replay.

`ChildAccounting` to `src/subagents/accounting.ts` takes into account actual tools, attempts, usage and cost without limiting execution. There are no separate quotas for moves, tools, requests, tokens and duration. Actual usage and cost are idempotently summed from attempt receipts, unknown usage/cost are stored as unknown. Old config/record/receipt quota fields are discarded during lazy migration; `timed_out`/`budget_exhausted` are read as historical statuses, but they do not stop new tasks.

Model capabilities are transmitted without reduction to artificial ceilings. A regular ContextManager with auto-compaction processes the history of the parent separately from the assigned current order. Handoff does not go through display clipping; The full large result is saved in the parent artifact store, preview is limited separately. Tool calls/results remain atomic units. A real mandatory context overflow returns a standard model window error.

Helpers use the [common retry policy](provider-streams.md#decision-to-retry-the-request). Their wrapper applies the access policy and records the cost of each attempt. It disables compatibility retries and the driver checks for thread completion. Native `count_tokens` has been replaced by local evaluation for request preparation.

<a name="запись-и-расходы"></a>

## Registration and expenses

The Home/subagents registry stores owner file schemaVersion 1 under interprocess `withLock`: UUID owner hash, revision, process identity/token/heartbeat. The number of entries, ordinal, attempts, order size and total register size do not have the same artificial ceilings. The regular file, symlink, owner, lock ownership, and revision checks are preserved. There is no registry in the repository and no new home root.

Child writes only its Session. Parent `patchChild` updates the revised receipt/spend under the same index lock as main save and patchSideQuery. Main full save merge - current independent metadata; derived total = own main + side + children. Duplicate and late receipts do not add cumulative expense again. Child Session shows its own consumption; regular conversation lists do not include child technical sessions again. SchemaVersion Session remains 3: optional typed child fields are added, legacy entries are saved.

Inline result is limited to 16 KiB, saved preview - 64 KiB. The complete large answer is saved as a separate untrusted artifact in the artifact store parent; The standard read_tool_result reads its ranges. Progress preview is limited to 256 events; the complete history of the instruments remains in Session. These view boundaries do not stop execution or reduce the context of the model. Known credentials and terminal controls are removed before callbacks/events/UI/storage, including split deltas.

<a name="lifetime-и-ui"></a>

## Lifetime and UI

The foreground ending does not close children TUI. Owner close fences output, cancel queue/model/tools/approval and wait for bounded cleanup. Coding use lease `subagent_write` is released after tool bindings/LSP/host cleanup. An unconfirmed or deceased write owner saves the recovery block and does not turn into a free copy. WorktreeService blocks apply/remove when active or unknown writer. No automatic discard/remove.

Headless drain waits for the group before leaving. View and resume reconcile saved active records only after process identity check; unknown/live foreign owner is blocking the new runtime. Interrupted mutations do not replay.

The UI uses the existing right panel, `AgentsSidebar`, `OpenTuiAgentDetails`, Palette and shared dialog. Typed core events set stable IDs/ordinal; selection is not determined by index or transcript parsing. Active input owner is fixed before global listeners: tree/details do not send Ctrl+C to main. Approval above passive details and `/btw`; hide does not cancel the operation. Settings remains the central popup with grouped navigation.

<a name="решение-выполнение-без-квот-помощников"></a>

## Solution: Execute without helper quotas

Accepted October 19, 2026 on behalf of the owner. Instead of increasing values ​​or using very large numbers, the admission checks themselves, the general timer, the tool/config/record quotas fields, and the child loop limit have been removed. Only the main runtime retains its own iteration limit; `recovery: new_child` executes until terminal response or cancellation. Headless drain waits for completion without an artificial deadline. Closing the owner still first cancels the job, then uses the cleanup final wait and saves the recovery block on an unconfirmed stop.

The settings only show enabling globally and for the project. Old files are read without migration with loss of history or accounting. Removing quotas does not change readonly/coding capabilities, prohibiting re-execution of interrupted mutations, and allowing common tools. [Regression scenarios and conversation analysis](../contributors/reports/conversation-diagnostics.md).

[Contents](../en/README.md) · [Development](../development.md) · [Test materials](../contributors/reports/subagents.md)
