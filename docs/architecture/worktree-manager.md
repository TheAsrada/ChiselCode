<a name="графический-менеджер-рабочих-копий"></a>

# Graphical working copy manager

[Architecture](../architecture.md#working-copy-service) · [Documentation](../en/README.md) · [Manual](../worktrees.md)

The manager was released in [CLI 0.6.40](../contributors/reports/release-0.6.40.md). OpenTUI uses the standard `builtin.worktrees`, `WorktreeService`, ToolExecutor and tab mechanism. The demo prototype from [plan](../contributors/plans/worktree-manager.md) is not imported into the product.

<a name="модель-состояния-и-область-прав"></a>

## State model and scope of rights

`WorktreeDescriptor.kind` distinguishes between `origin`, `managed`, `external`. The field added is compatible: the old `readOnly` is retained and still applies to worktree service record management. It is not a filesystem permission check. The origin textual representation directly explains the project's normal permissions; the commit-result attribute appears only for a managed copy with a known base and a different HEAD.

The UI does not declare missing counters to be zeros. Unavailability of deletion based on known counts/users/state - hint. The final refusal/resolution always belongs to the backend, including another process and state changed after refresh.

Zero `run_shell.targetWorktreeId` and `retryOf` are rejected by Zod before prepare. The message prompts you to omit the field for a regular command. Unknown record ID returns `INVALID_TOOL_INPUT`; mismatch of an existing entry with Git/immutable marker remains `WORKTREE_RECOVERY_REQUIRED`. There is no redirection of the wrong ID to another root.

<a name="путь-действия-интерфейса"></a>

## Interface action path

`OpenTuiWorktrees` receives application-owned `WorktreeManagerActions`, bound to controller, generation and root. The adapter checks that `/worktree` belongs to `builtin.worktrees` in the active scope.

`runWorktreeInspection` executes `list`, `status` and `diff` through the staff plans of `ToolExecutor` in a temporary session in memory. The call uses Plan mode, tool checks, and general Git and registry locks. The list can still check the registry against the Git state. Project grants, lock waits, and reads are related to the lifetime of the window, conversation, and scope. Canceling the window releases the pending checks and allows the agent request to continue.

Creation, transfer, deletion and opening use foreground lane. If it is busy, the manager offers to repeat the action after completing the request. Before execution, the command owner, scope, and generation are checked again.

`runExtensionCommand` creates a familiar runtime with configuration, Session, lock, policy, grants and one-time core capabilities. The Quiet flag only changes the presentation: the UI itself shows the result and does not add duplicate lists to transcript/chatPresentations. Runtime invocations and checkpoints are preserved; revoking and rechecking permissions is not disabled. The model is not called, and no model messages are generated.

Manager does not store its file executor or patch/rollback algorithm. CLI and explicit subcommands continue to work through the same backend. `/worktree` without arguments is intercepted only by the interactive shell; one-time CLI saves the text/JSON result.

<a name="открытие-origin-и-вкладок"></a>

## Opening origin and tabs

The regular `open(ID)` only accepts a verified managed copy. The new `openOrigin()` gets the main project from the verified origin entry or the actual Git check of the same common directory. After admission, the Git identity is re-verified; dispose closes the temporary lease. Arbitrary cwd from UI/model is not accepted.

Application activates the required workspace scope before creating the Session and tab. If a conversation in this folder is already open, it is selected. Origin does not receive `Session.worktree` managed copy. Closing a tab uses the active busy/cleanup guards and saves the folder. Long-lived processes and results are not deleted for the sake of a UI button.

<a name="связь-preview-и-apply"></a>

## Relationship between preview and apply

`diff` returns an additional `details.worktreePreview`: paths of valid files and SHA-256 fingerprints of the source/result text pair, as well as the number of omitted items. This is test data, not capability and not write permission.

GUI transmits `expectedFiles` for the selected paths. When preparing to apply, the service compares them with the new snapshot. The discrepancy gives `WORKTREE_STALE` before recording. Then existing immutable plans, source/target checks, staging, writer leases, changes during approval and concurrent-safe rollback continue to apply.

Optional field: old CLI and tools retain the contract. Interactive confirmation of the regular executor still shows the prepared up-to-date diff. GUI does not automatically replace it after an outdated view and does not remove erroneous results from the history.

<a name="input-и-отображение"></a>

## Input and display

Common `OpenTuiDialog`, `DialogAction`, `FileDiffCard` palettes and input ownership were used. Manager remains mounted under the permission dialog, but does not accept input while approval takes precedence. Mouse actions check press/release, selection, drag, sizes and input revision; Enter cannot confirm the delete you just opened because the default is cancel.

The selection is tied to the ID, the search is tied to the name and path. When the selected copy disappears, the UI returns to the list rather than substituting another folder for the old action. The refresh error saves the previous snapshot with an expiration label; The full text of the error is available on a separate screen. The small window leaves a return and does not allow the mutation to be confirmed in the truncated dialog.

<a name="проверки"></a>

## Checks

- `tests/unit/worktree-actions.test.ts`: readonly area, unknown counts, ignored/users and nil UUID.
- `tests/unit/opentui-worktrees.test.tsx`: real renderables, two themes, shape/resize, blocked remove and safe cancel.
- `tests/integration/worktrees-runtime.test.ts`: real Git, grants, origin admission, regular origin record, preview fingerprints, conflict/stale/rollback/retention/ownership.
- `tests/fixtures/tui-worktree-manager.ts` and integration wrapper check real OpenTUI, Git and permissions. The request to the test provider remains open while the manager downloads the list. While holding the registry lock, Esc closes the window and cancels the pending check. The agent's response comes after closing.

The full source is executed once on Linux. Native smoke additionally compiles and runs the full manager script on Linux/macOS/Windows. Windows/macOS runs the entire affected runtime/UI/paths files according to the [check order](../contributors/testing.md). Physical terminals and user Git-config are not replaced by headless renderer results.

<a name="сервис-рабочих-копий"></a>

## Working Copy Service

Graphic manager, quiet command lane, origin admission and preview fingerprints are described in [device manager](worktree-manager.md).

`builtin.worktrees` is included in an explicit default composition; empty `ExtensionHost([])` remains empty. Factory owns application/repository bookkeeping; workspace service token gives captured-root port. Registry identity - canonical `git-common-dir`; workspace - working root + worktree-specific git-dir obtained via Git and realpath, including linked `.git` file and call from subdirectory.

`src/worktrees` prepares immutable private snapshots and plans. Mutation capability is located in the core WeakMap, tied to Session/invocation/lifetime; JSON input and mutable plan.data do not fake it. Only ToolExecutor after Plan/policy/approvals/guards issues a one-time grant. Core-issued mixed access plan is captured once: source read, origin write, worktree-local index/HEAD, repository-common Git metadata and registry. There is no re-acquire inside the handler. File roots are independent; shared refs/config/registrations and generic shell use the common Git write lease. Revisions affect write resources, not all file observations of neighboring worktrees.

Global/per-repository registry uses version checks, atomic fsync/rename and existing cross-process Home lock. Create intent stores immutable base before mutation; apply intent - source/target identity, selected before/after hashes and Session/invocation checkpoint link. Reconciliation is not a replay resolution. Ownership marker and disk stamp protect against accidental registry/path substitution; This is not a sandbox vs JS with full user access. Use admission/remove share registry lock; heartbeats check host/PID and Linux process start identity, unknown live owner blocks remove.

Default worktree registration comes before LSP: reverse scope cleanup first stops the processes, then releases the use lease. Origin and all open tabs retain their scopes; the last root to leave closes LSP/scope, saving the disk tree. `run-command` issues foreground invocation only narrow `worktrees.open(ID)`; verified descriptor is passed to the core application action, holding the admission lease until the scope/tab is opened. Side-query context `/btw` port does not receive this. Session.worktree — optional presentation metadata schema 3, not capability.

Apply uses existing EditingService.replaceBatch/commit, real fresh-read observations, staged writes, validation before each write and concurrent-safe rollback. There is no other patch engine/executor/history store. Git driver uses executable+argv, minimal environment without Git routing variables, bounded binary output, deadlines/tree termination; hooks, fsmonitor, external diff/textconv and auto-maintenance are disabled. Access to Home does not extend WorkspacePolicy: only the issued capability of a specific owned tree/origin. Detailed limits and recovery: [Worktrees](../worktrees.md).

Owners of internal modules and direction of imports: [limits of responsibility](module-boundaries.md#working-copies).
