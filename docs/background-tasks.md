<a name="фоновые-задачи"></a>

# Background tasks

For `run_shell`, the `cwd` parameter specifies an existing directory within the selected project. If a real `targetWorktreeId` is specified, the path is measured from the selected copy. Typically `cwd` can be omitted to run the command from the root. The absolute path of the original project along with the ID of the other copy is rejected. For temporary scripts, the `scratch: true` parameter selects the [Scratch Workspace](scratch-workspace.md) session.

If `cwd` is not on disk or points to a file, the call returns `INVALID_TOOL_INPUT` with path and reason. Correct the path and make a new call in the same conversation. If the directory disappeared after the background task received an ID in the queue, the reason will appear in the task status `start_failed`.

[Documentation](en/README.md) · [Interactive mode](interactive.md) · [Commands CLI](cli.md)

A long-running check, build, or server may continue to run between agent responses. Each command has a permanent ID, an owner, a saved output, and a separate stop.

**Availability:** starting from the published [version 0.6.23](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.23). Windows, macOS, and Linux installers are available on the release page. There are no background tasks in 0.6.22.

<a name="запустить-и-перевести-в-фон"></a>

## Launch and put into background

Ask the agent: “Run the check in the background, in a separate copy of the project.” The agent uses the regular `run_shell` with `background: true`; shell permissions remain required. Plan and read-only helper cannot start processes. The standard execution of `run_shell` remains consistent.

For a command that is already running, select **In the background** in its card. The same process will continue to run with the same output and timing: the command is not re-run. If it is completed during confirmation, the total is shown. Moving to background does not by itself free up busy files or Git.

Commands are non-interactive: standard input is closed. The password, REPL, or installer question should be handled in the normal way outside of a background task. Dependencies are not automatically installed.

On Windows, `run_shell` uses **CMD**, even if ChiselCode is opened from PowerShell. Command separators are `&` and `&&`, paths are enclosed in double quotes. `;` does not share commands, and `tail` and other Unix utilities are not included in standard Windows. To read, use file tools; PowerShell is launched explicitly when necessary. CMD and Python are configured to UTF-8; another program with its own encoding must explicitly include UTF-8. The model receives this information and stores the actual command error code.

Run tests as a separate command, for example `python -m unittest discover -s tests -q`, without `| tail` and additional commands after verification. The pipeline code belongs to the last link and can hide test failures. ChiselCode stores diagnostic output along with traceback; the large result is transferred to artifact and read through `read_tool_result` line by line. The startup error `tail` is not a result of checking the project itself.

For a normal command in the current project, the agent must omit `targetWorktreeId` and `retryOf`. The first parameter takes the real ID of its own working copy, the second - the ID of a previously launched background task when repeated. Null or fictitious UUID does not mean "current project" and does not give permission to work in another folder. The tool diagrams directly explain this model; CLI 0.6.40 rejects null UUID before execution with a prompt to omit an optional field.

<a name="причина-завершения-обычной-команды"></a>

## Reason for ending a normal command

Starting with [CLI 0.6.53](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.53), `run_shell` returns a short summary before output. It distinguishes between successful and non-zero exit, signal, timeout, cancellation, capture limit and infrastructure failure. `Exit code: null` means the numeric code was not observed; the signal is indicated separately, without calculating the conditional code `128 + N`.

The measured wait is counted from the start of the managed process to the start of cleanup: a stop request, a shell exit message, or the start of cleanup. The specified limit is a separate value; cleanup involves terminating the tree and closing the capture. The sum of measurements may exceed the limit. It does not include waiting for permission and resource.

In case of timeout and cancellation, the available cleared log remains as a result. The long output is moved to artifact, but the reason remains in the text for the model. "Full captured log" means all saved cleared output; “capture incomplete” means loss of part of the output due to a limit or error. Transfer to artifact does not in itself mean incomplete capture. If the termination of processes is not confirmed, the security lock remains.

On Linux, ChiselCode takes into account individual groups within a command session, including the group created by GNU `timeout`. Once the associated processes have been confirmed to be completed, the next operation on the project can proceed immediately.

<a name="открыть-задачи-и-вывод"></a>

## Open tasks and output

Click **F8** or select **Menu → Background tasks** in the right panel. A separate window will open with a list of owners and teams. The existing sections **Menu / Context / Agents** are retained. `/tasks` opens the same window even while the agent is responding; There is no new model request. General condition available via **F9 → Background**; the buttons at the bottom of the main and chat have been removed. The process assistant has a link **Fond N** to its tasks.

After manually running via `/tasks start`, open **Background Tasks** to monitor the process and read the output. The commands `/tasks status` and `/tasks output` show the result in a separate window.

In the list, use ↑/↓, Home/End, PageUp/PageDown; Enter opens the selected task, Esc returns focus. Via Tab go to actions; use the arrows to select “Stop,” “Filter,” or “Stop All...”. Enter or Space makes a selection; a mass stop requires separate confirmation. `/` or Tab leads to search by name or command. The keys are relative to the open window, not the main chat draft. F7, Ctrl+B and existing sidebar keys are retained.

The task window contains **Output / Details / Total**. Pages, copy and **Follow** are available in the output. Scrolling up disables following; **To the end** Returns to new lines. The search in the saved output is launched explicitly via `/` and Enter, limits the number of results and does not send model logs. **Details** show the command with hidden secrets, owner, folder, copy base, deadline and resources used. **Total** distinguishes the command code from confirmation of the completion of its processes.

Long lines and paths are viewed horizontally using Shift+←/→. Reading and scrolling do not change the main draft.

A server in the “Running” state has not yet been verified to be ready to accept requests. If the expected string is explicitly specified, **Ready signal received** appears. URL in the log does not confirm the readiness of the service.

<a name="выбрать-папку"></a>

## Select folder

**The current project** contains the current uncommitted files. While the team is working, associated file and Git operations may be busy. Card **The resource is busy with a background task** suggests opening the task, stopping it, or waiting. The new operation does not automatically cancel the old one.

If `/` or the root of the drive is selected, the busyness applies to nested projects. Select the project folder you want to work with. `/tasks` and `ext:builtin.background:list` show the tasks of the current conversation. Another conversation's task may be holding a shared resource and not be on this list. To view and manage, open the original conversation.

**Own working copy** is created by the normal action [working copies](worktrees.md) from committed base. Uncommitted, new and ignored origin files are not migrated; dependencies are not supplied from origin. The main agent can work with independent origin files. The shared Git and shell resources of one repository remain occupied: two arbitrary shell commands in its copies are not declared safely parallel. There is no such conflict in different repositories.

An active or unacknowledged process blocks apply/remove copies of it. After confirmed completion, the result can be transferred to explicit `apply`. Files and copies are not deleted after the task is completed.

<a name="остановить-повторить-удалить-логи"></a>

## Stop, retry, delete logs

**Stop** affects only the selected monitored command and its normal children. Closing the output, switching the menu and canceling the wait does not stop the process. Stopping saves available logs. **Stop all...** - a separate confirmable action for the captured task list of the current conversation.

Ctrl+C in the main chat saves group cancel: stops the main work and background commands belonging to the conversation, including assistant commands. In the background tasks window, Ctrl+C does not cancel the main chat. Closing a conversation or application stops its processes; daemon is not supported after release.

Action **Repeat** creates a new task through normal permissions. A command with a deleted secret or expired history cannot be played from `[секрет скрыт]`: specify the command again. **Delete history** is available separately after confirmed completion and requires confirmation of output loss. The task disappears from the list, but a short record of the received call remains so that the old call does not start again.

<a name="пределы-и-настройки"></a>

## Limits and Settings

**Settings → Tools → Background tasks**: enable, number of active processes, batch/service timing, output size and storage. The project can only disable the feature or narrow the global settings. Disabling cancels the queue and stops active commands, saving data. Re-enable background tasks in the **Settings → Extensions → Background tasks** card.

| Limit | Default |
| --- | --- |
| Active processes | 2 per conversation, 4 per application; resource conflicts can reduce the number |
| Queue/accepted tasks | 8 / 256 per call |
| Check/service | 10 minutes / 1 hour from the moment of acceptance, including waiting for permission |
| Maximum term | 2 hours / 8 hours; there is no indefinite period |
| Saved output | 16 MiB per task, 128 MiB per conversation, 512 MiB per application |
| History of completed tasks | Up to 100 results in 7 days within disk budget |
| Reading/waiting | Up to 32 KiB per call / up to 30 seconds |
| Stop | 2 seconds for normal shutdown, up to 10 seconds for cleanup |

The escape sequence output is cleared before being written and displayed; known secrets are hidden even between the pieces of the stream. When the output limit is exceeded, the command stops in a controlled manner. These are application limits, not CPU/RAM quotas and not the new OS sandbox.

<a name="история-и-восстановление"></a>

## History and restoration

Logs and entries are located in `background-tasks` inside [ChiselCode Home](configuration.md#where-are-the-settings-and-data-located). The session stores links and recent cards, not full logs. Opening a story does not run custom commands, the model, or the network. The previous process after crash does not connect automatically and does not start again.

Continuing the conversation uses the same project folder, even if the saved path is different in Windows case or goes through a link/junction. This distinction does not require processes to be terminated: running tasks, their output, and occupied resources are preserved. Simultaneously opening one session in different conversations does not transfer control of other people's processes to them.

**The termination of processes is not confirmed.** means that the copy and resources remain busy. The history can be read, but PID from the old entry is not permission to kill the process. Check the processes using OS tools and the status of the copy; metadata or the absence of one PID does not prove the absence of descendants. Arbitrary daemon escape and OS restrictions do not guarantee a complete tree. There is no automatic restart, reconnect or destructive reset.

After interruption, open the original conversation and select **Restore Cleanup** in the task or execute `/tasks recover ID`. In current sources, confirmed completion is preserved regardless of the application: after a restart, such a command releases the project without restarting. An error in saving the result does not in itself cancel the already confirmed completion of processes.

For old entries without confirmation, ChiselCode retains information about the current OS startup. Then restart your computer and open ChiselCode immediately after logging in. If the OS startup change is confirmed, the occupation is cleared at the next check. Sleeping, hibernating, and changing clocks do not support this. If completion verification fails, the lock remains; Do not delete files and history manually.

Related topics: [Permissions](permissions.md), [Helpers](subagents.md), [Working Copies](worktrees.md), [Sessions](sessions.md). Internal contracts: [architecture of background tasks](architecture/background-tasks.md).

Statuses of code analysis, background tasks and assistants: [Statuses and feature panels](interface-contributions.md).

Connecting prepared packages: [External extensions](extensions.md). For the author: [SDK and examples](extensions/README.md).

In detail, Tab goes through sections, search, output, and actions; ←/→ changes the section on the strip. “Delete history...” prompts for a separate Enter/Esc confirmation and does not run the command again. All operations are available in a compact action bar.
