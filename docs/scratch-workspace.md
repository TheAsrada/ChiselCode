# Scratch Workspace

[Documentation](en/README.md) · [Permissions](permissions.md) · [Background tasks](background-tasks.md)

In Build mode, the agent can prepare temporary script or data in Scratch Workspace. The files are stored in the `scratch/` subfolder of the [ChiselCode Home](configuration.md#where-are-the-settings-and-data-located) user directory. Each project and conversation has its own folder. Scratch Workspace is also available in the user's home folder, even if it contains ChiselCode Home. Conventional project file tools exclude this utility storage.

<a name="создание-и-запуск"></a>

## Creation and launch

1. The agent calls `scratch_workspace` with `action: "write"`, name `name: "check.py"` and source text in `content`. A repeated entry with the same name atomically replaces the file.
2. The agent calls `run_shell` with `scratch: true` and `command: "python3 check.py"`. On Windows, `python check.py` or `py -3 check.py` is suitable, if the selected runtime is available. For JavaScript you can use `node check.cjs` or `bun check.cjs`. ChiselCode uses installed commands from the environment.
3. The next time you call, you can use the same name. `list` shows relative names and sizes, `read` reads text by name. To delete a single file, use `remove` with its name. `clear` deletes the entire conversation folder and its contents.

`scratch: true` selects the working folder automatically. Omit `cwd`, `targetWorktreeId` and background parameters. An already running command can be transferred to the background through the standard “Set to background” action, if the policy and settings allow this. For a fresh start, make a fresh call to `run_shell` from `scratch: true`.

The file names for `write`, `read`, and `remove` are up to 80 characters long. Use lowercase Latin letters, numbers, periods, hyphens and underscores. Windows folders and system names are not available in these operations. The text is read and written as UTF-8. One file can be read or written up to 1 MiB in size. Before recording and running, a total of 8 MiB and 64 elements are checked, including files and directories created by previous commands. If you exceed the limit, delete files or empty the folder.

All `scratch_workspace` actions use write permission, including `read` and `list`, because access can update the retention period or remove expired data. Launch requires standard permission `run_shell`. Scratch Workspace isolates temporary tool files. The process itself operates with user rights and can access other folders and the network. Scratch Workspace limits are checked when the folder is accessed, and standard time and output capture limits apply at runtime.

<a name="хранение-и-очистка"></a>

## Storage and cleaning

Session continuation uses previous files while they are being saved. After seven days of inactivity, the data becomes available for cleaning the next time ChiselCode runs. When you delete a conversation, the application tries to immediately remove its folder. If the command is still occupying it or the end of the process is not confirmed, the cleanup is postponed. Canceling a command preserves the published files and the results that have already appeared. `clear` deletes files from the disk, and previously sent text and output remain in the conversation history.
