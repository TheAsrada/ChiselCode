<a name="структурированная-лента-действий"></a>

# Structured activity feed

[Architecture](../architecture.md) [Help](../agent-actions.md)

<a name="решение"></a>

## Solution

OpenTUI stores one `TranscriptEntry.toolAction` per invocation ID. Core callbacks pass the same `invocationId` as `RuntimeEvent` and `session.runtime.invocations`; queued/approval/progress completes the state, start/result updates the record. Lines from the previous renderer are not parsed. Messages, contextual entries, and individual cards remain boundaries.

`groupToolActions` - general projection of sequential entries into groups of actions or skills. The order is determined by the start of the call; the later result updates this entry to include parallel execution across the message boundary. When dividing an expanded group with an independent card, the expansion is transferred to the remaining actions by invocation ID. Unknown tools use a common representation with a name and a result.

`actionIsSeparate` leaves file changes, meaningful presentations, subagent/background results and downloaded files out of groups. An invisible boundary `toolBoundary` is maintained at the call site: a late independent result does not merge reads on both sides of a parallel call. A call waiting to be acknowledged shows its own line. The regular command `run_shell` remains in the group under `foregroundTaskId`; background events attach process buttons. Transferring to background transfers control to the previous independent card without restarting.

<a name="восстановление-и-данные"></a>

## Recovery and data

Replay reads `tool_use`, `tool_result`, invocation results, diff and presentations. It calls the same upsert and builds the same projection, including source, errorCode and artifact. For the old result, the name and saved text remain; The skill information is not guessed from the instructions or the current library.

`load_skill` stores the name, description and source of the read snapshot in `details.skill`. Provider-facing output contains the same instructions. The skill line shows metadata and the result of the read, does not state the application or change the permissions.

Before offloading a large unsuccessful output, the normalizer stores a limited `details.failureReason` from the sanitized result. Artifact remains complete. The UI reads pages through `ToolResultStore`, checking whether invocation/URI belongs to an open conversation and generation/signal. The model and executor are not called when expanded.

<a name="состояние-и-пределы"></a>

## Condition and limits

The disclosure, pages and limit of visible actions are in `TuiController.presentation.actions`. The group key includes the kind and ID of the first call; the output key is invocation ID. Result updates do not replace keys. Tabs retain state, changing/closing owner cancels later reading; The initial story has been collapsed.

The grouping is done first, then the 240-line ribbon window. The uncovered group assembles 40 operations with an obvious continuation. The output is divided into parts of 6000 characters; artifact reads 100 lines each. A large row is accessible in successive parts of the same page. The original results and artifacts are not deleted.

Live action details are taken from the structured call and shown on the stage's sticky line. The closed group maintains a summary and a separate line for the reason for the error.

The mouse uses `DialogAction` with anti-drag/selection protection. Keyboard targets have stable string IDs; scrolling to target changes based on explicit user navigation. When revealed, sticky follow is disabled. Split-footer commits completed groups compactly, leaving the interactive feed in the footer when Tab has focus.
