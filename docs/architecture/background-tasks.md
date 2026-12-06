<a name="архитектура-фоновых-задач"></a>

# Background task architecture

[Architecture overview](../architecture.md) · [Help](../background-tasks.md) · [Check materials](../contributors/reports/background-tasks.md)

`BackgroundTaskService` belongs to application/repository composition. `builtin.background` provides management tools, `/tasks`, formatters and context provider; scheduler and processes belong to core. Lookup, activation, autocomplete, Settings and render do not run commands. The runtime of AI assistants remains separate.

<a name="идентичность-и-подключение-владельца"></a>

## Owner identity and connection

The owner is determined by the session ID, conversation ID, generation and canonical root. `bind` casts the input path through the common `canonicalWorkspaceRoot` and checks that `WorkspaceExtensionScope` matches: Windows case, delimiters, symlink and junction of the same directory do not create a new owner. OpenTUI recovery transfers the root of the open scope; the next runtime and controls use the same generation. Changing the path to the same folder does not stop the backend and does not recreate task entries.

Connections are serialized separately by the root session ID, including connections of its helpers. Checking the existing owner, reading the records, and publishing the new owner constitute one sequential operation. After an asynchronous read, signal, scope, and service availability are rechecked: a canceled restore does not register the owner. A connection error does not block the next attempt.

Another folder, conversation ID or living owner generation is still rejected with `BACKGROUND_OWNER_CLOSED`. Having only completed entries does not allow someone else's tab to take over the owner; normal shutdown performs the same cleanup. Bringing paths does not remove resource fences, does not give the right to kill saved PID and does not restart commands.

<a name="принятие-и-исполнение"></a>

## Acceptance and execution

`run_shell` is executed by default as foreground. Optional fields: `background`, `taskKind`, `label`, `deadlineMs`, `outputBytes`, `readySignal`, `targetWorktreeId`, `retryOf`. An arbitrary cwd outside the permission of root or someone else's copy is not selected as an argument.

Core captures UUID, ordinal, root Session/conversation/generation, child, invocation/turn, origin and actual workspace, deadline and private process identity. Submission key is tied to the owner and the challenge, recorded before spawn. Repeating an accepted call returns the previous result, including completed or expired; receipt remains after deleting logs. Manual retry - new prepare/approval and new identity.

Path: capture/validation → durable acceptance and reservation → fair admission → ordinary `ToolExecutor` prepare/approval/guards/live policy → lifetime access → durable starting handshake → `ManagedProcess` → running/terminal result. Queue, resource, and permission states are distinguishable. Before spawn the error does not create running. Deadline includes queue and confirmations. After accepting background parent tool call receives terminal tool result with handle; actual command outcome separate.

The technical execution Session is not included in the list of conversations and does not allow a regular resume. Background controls have core attestation, effect read and empty workspace access; someone else's extension does not get their rights by name or `builtin.*`.

<a name="передача-ресурсов"></a>

## Transfer of resources

`WorkspaceCoordinator` and durable registry `executions.json` hold canonical workspace and common/local Git resources. Registry schema 2 is the only source of interprocess busyness, and `reservations.json` takes into account the output budget. Migrating schema 1 under a common resources lock preserves execution claims and associated foreground reservations. Check, grant and adopt are executed atomically under a short registry lock. Regular foreground conflicts are serialized. The busy resource of the active background command gives `BACKGROUND_RESOURCE_BUSY`. On unconfirmed completion, both coordinators return `BACKGROUND_RECOVERY_REQUIRED` and `cleanup_unknown`, even while the owner application is running. Service reads and stops do not wait for lease for their task.

The Executor issues a private one-time permission bound to the actual handler, plan, Session and invocation. Service accepts an already held lease, without release/reacquire. `finally` caller releases only untransferred access; service releases the passed one once after confirmed cleanup. Caller DTO, PID or source string are not permission. The interprocess registry preserves the fence of the dead shell owner: PID liveness does not prove the absence of its writers.

Owned detached target is selected via P2.1 worktree port, from committed base and with the usual approvals. Durable role `background_write` blocks apply/remove when active or recovery writer. Independent file tools origin work, common Git/shell lease is preserved. The host shell is not declared read-only by the name `test`/`server` or by the intended write paths.

<a name="общий-процессный-backend"></a>

## General process backend

Foreground and background use `ManagedProcess` and the same approved shell path. In a packaged/compiled application, supervisor is executed by the built-in Bun runtime via `-e`; This is a process helper, not a second model/application executor and not a daemon. The command's stdin is closed; stdout/stderr backpressured, without unlimited execa `all` buffer.

`run_shell` checks for directory existence after path resolution via `WorkspacePolicy` and repeats the check under block before spawn. This also applies to commands after confirmation or waiting in queue. Scratch Workspace prepares its catalog according to session rules before verification. When spawn fails, the process layer retains the system cause. Confirmed failure before start allows you to free up resources. In case of an uncertain outcome, `BACKGROUND_RECOVERY_REQUIRED` applies.

Foreground and fallback `run_shell` transmit diagnostic text without a filter according to the words `error`/`failed`: traceback, source lines and test results remain together. Limiting the inline result and transferring the large output is performed by the common `ToolResultStore`. Hint CMD complements the result, does not rewrite the command, does not repeat it and does not change the real exit code; for Unix utilities, it takes into account the command and pipeline boundaries, and not just the OS message language.

Core fixes `ShellRuntime` to spawn: CMD on Windows, `/bin/sh` on Linux/macOS. `collectDynamicContext` and the description of `run_shell` give the model the same dialect, including the child loop. Windows backend runs CMD with `/d /s /c`, disabling AutoRun; Python gets UTF-8 defaults. Invalid `;`/missing command is explained after the present failed result; There is no replay or exit code replacement.

The built-in Windows transport uses standard PowerShell only as a fixed helper: the UTF-8 configuration is performed before CMD is launched, and the approved command/cwd/executable is passed as data and removed from the environment before the user process starts. PowerShell does not interpret the user string. `.NET Process` closes stdin and reads stdout/stderr 4096 bytes each through `BaseStream.ReadAsync`, without line buffers. Private frames with base64 return exact bytes to the general sanitizer; user output cannot become a control frame. Helper remains alive until process exit, EOF and the addressed core acknowledgement after the census of descendants. The same code is built into the regular bundle and compiled binary; There is no separate installation or daemon.

Only your own console hosts helper with verified parent PID and system executable path are excluded from the census. The name `conhost.exe` alone is not enough; user descendants continue to hold resources. PID of the original CMD comes from a live private handshake and is saved during promotion. Diagnostic phase is not proof of cleanup and does not issue stop rights for someone else's PID.

Supervisor retains core-owned handle, pipes and addressed stop. On POSIX the shell is launched in a separate session. On Linux, supervisor checks SID, covers groups within the session and after TERM, if necessary, sends KILL after two seconds. On macOS, the stop is addressed to the shell group. Until spawn, Windows helper holds the native process handle of the living owner application. Its completion triggers the bounded stop of its own tree even if the inherited pipe remains open. To stop you need a live handle. After a crash, the lock is removed by durable confirmation of the original backend or a proven change in OS boot on the same host.

Checkpoint, session patch and event use one immutable snapshot revision. Promotion waits for the last foreground entry and deletes its marker only after checking the confirmed background revision and process token. More recent streaming output does not replace the revision of this transmission; an unconfirmed entry and someone else's token save the marker.

On Linux, supervisor becomes a subreaper via the built-in FFI and takes over orphaned children, including processes in separate sessions. After the shell and EOF exit, it collects terminated children through the non-blocking `waitpid`. The kernel response `ECHILD` confirms that the tree no longer contains processes. The shell exit code is recorded separately. Process snapshot is used to stop groups in a command session, including the group GNU `timeout`. If, after the shell exits, a living child remains in a separate session, and its groups have already completed, the result remains `cleanup_unknown`. The lock is also maintained when the subreaper is unavailable. Windows uses a checked descendants tree and an expected taskkill. Cleanup after a stop request is limited to 10 seconds.

Promotion does not call spawn: core re-addresses the usual approval/guards/live policy and accepts process/logs/timers/access. The old foreground abort is only detached after the transfer. The absolute deadline is maintained. Approval does not hold registry lock; completion/timeout during approval returns the actual outcome without restart. Admission promotion and starts are coordinated; repeated action on one instance does not transfer lease twice.

<a name="вывод-и-хранение"></a>

## Withdrawal and storage

The generic [`ProcessLog`](../../src/processes/log.ts) belongs to the process layer and is also used by the HostSandboxExecutor. It decodes UTF-8 piece by piece, removes ANSI/OSC/control and normalizes CR. `SecretRedactor` with holdback is applied before files, UI/events/tail. Two bounded stream buffers and backpressure store the append sequence; The order of different pipes is not declared to be an ideal wall-clock order. The long field/string does not accumulate to an infinite newline. Disk errors and output limit cause controlled stop, without raw fallback.

Reading uses absolute byte cursor + output generation, checks canonical regular file/no symlink and owner before access. UTF-8 borders are not cut; page contains oldest/cursor/next/end/truncated/eof/expired. Maximum 32 KiB per call. UI reads only pages, displays up to 512 rows; search for retained logs explicit, bounded, local, without shell grep or arbitrary path.

Typed owner records schema 1 and reservations live in canonical Home with atomic writes/locks. Session receives narrow revision patches of cards and refs; writer does not save stale whole parent Session. Main, `/btw`, child spend and chat metadata merge. Background shell does not consume model tokens.

Retention deletes only safely terminal output/history, preserving receipt and recovery markers. Resume saved starting/running does not create permission to replay/reconnect/kill PID. A queue that is not running becomes interrupted; unknown tree - lost/interrupted with recovery fence. There is no automatic release of unknown writer based on old metadata.

`recover` and automatic reconciliation use the supervisor receipt from `background-tasks/cleanup`: task/owner ID, instance and private token must match the accepted launch. The receipt is written atomically after exit, EOF and native tree confirmation; escape, lack of receipt, incorrect identity and file corruption do not release the claim. The control channel, output and receipt are independent: loss of the application triggers a bounded cleanup and does not prevent the confirmation from being saved. Commands, secrets and stdout/stderr are not included in the receipt.

The release decision is recorded in the execution registry before task projections are updated; unfinished projection is repeated after restart. The confirmation is deleted after saving the result and clearing the associated worktree-use records. A checkpoint error does not override a proven cleanup; saved capture/output-limit failures do not turn into successful results. Concurrent recovery calls share one operation. PID, DTO and the absence of a leader are not considered proof of the completion of descendants.

For legacy claims without a receipt, the native checkpoint of the host is saved: Linux uses machine-id/kernel boot_id, macOS uses IOPlatformUUID/kern.bootsessionuuid, Windows uses MachineGuid and GetTickCount64. On Windows, only a decrease in uptime by more than one second relative to a previously saved checkpoint proves a change in boot; the clock and LastBootUpTime are not used for release. If there is no native identity, a different host or insufficient monitoring, the claim is retained. If, after rebooting Windows, uptime has already exceeded the previous checkpoint, a new check and subsequent reboot are required. This is a conservative waiver, not a withdrawal of time protection. Expired/deleted entries are excluded from the history list, but status/duplicate receive the previous receipt without being respawned.

<a name="владельцы-политика-и-уведомления"></a>

## Owners, Policies and Notices

Main tasks live between turns, but close with conversation/application. Child tasks are limited by own worktree, frozen parent ceiling, live policy and child deadline; readonly/Plan do not receive process capability. Root parent sees its own child tasks. Before terminal result child batch bounded drain/service stop and cleanup are executed before release writer use; the result contains real task outcomes. There is no transfer of the child task to the parent.

Feature disable and live policy narrowing cancel queue/stop processes, save data. Main Ctrl+C cancels owner group; The captured input of the background viewer does not override main. Stop-all receives the captured list UUID after a separate confirmation. Wait cancellation and close viewer do not stop.

The Completion envelope is deduplicated by task ID + terminal revision and delivered through the existing context provider on the following regular model boundary. It is limited and labeled as data, not instructions. Callback does not write `parent.messages`, does not synthesize tool_result without a call and does not launch a paid idle turn. Events fenced by owner/generation; stdout coalesced, one shared elapsed clock and cleanup listeners.

Headless batch drain is limited by the general deadline; service stops when main exits. JSON contains IDs/outcomes/cleanup/partial refs; failed/unresolved task is not hidden by the successful main code.

<a name="представление"></a>

## Presentation

According to the owner, the input is located in **Menu → Background tasks**, and the list/logs are shared OpenTUI Dialog. The fourth sidebar tab is not created. Native popup uses a Palette of four existing themes, stable UUID selection, owner groups, actual tail, states and signed output budget usage. Narrow/fullscreen layouts save open/stop/back; main draft/scroll are saved.

Existing chat API expanded with typed target `background_task` and open/promote/stop/wait actions. Dispatcher checks live owner via core port. The Same task card is updated by revision, the full stream is not inserted into the transcript. Foreground promotion and busy resource card use the same renderer. See [registration contract](extension-chat.md).

Related contracts: [Helpers](subagents.md), [Working copies](../worktrees.md), [Permissions](../permissions.md), [Configuration](../configuration.md).

Owners of internal modules and direction of imports: [limits of responsibility](module-boundaries.md#background-tasks).
