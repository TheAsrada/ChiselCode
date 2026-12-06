<a name="рабочие-копии"></a>

# Working copies

[Documentation](en/README.md) · [Interactive mode](interactive.md) · [Manager device](architecture/worktree-manager.md)

A separate copy of Git allows you to maintain an independent task in a different folder. The main project will only change after the result has been explicitly migrated. Closing the tab saves the folder and files.

The graphic manager is available in [CLI 0.6.40](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.40). The version of the installed application is shown as `chisel --version`. Text commands are available with [CLI 0.6.20](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.20). To create a copy, you need Git 2.39+ and a repository with at least one commit.

<a name="открыть-менеджер-и-понять-текущую-папку"></a>

## Open manager and understand current folder

Send `/worktree` without arguments or open **Menu → Project → Working Copies**. The name of the copy in the context panel leads to the same manager. These actions do not request a response from the model.

There are three groups on the list:

| Group | What does it mean |
| --- | --- |
| Main project | Repository source folder; For normal work, a separate copy is not needed |
| Copies of ChiselCode | Separate folders created by the service; proven open, move and delete actions available |
| Other copies of Git | Folders created outside of ChiselCode; the manager displays information and does not control its deletion |

Copy control restrictions are not a general prohibition on working with files. In the main project, the usual permissions, Plan/Build, and path checks apply. The former "External (View Only)" label is no longer used to declare the original project prohibited.

On the wide screen, the details of the selected folder are visible on the right. On a narrow Enter opens a card. The full path and ID are available through "Full path and details", the path can be copied. Unknown counters are not reported as clean. After an update error, the old snapshot is marked as out of date; “Refresh List” repeats the reading.

Listing and comparison are available at the time of agent inquiry. If Git is busy, press Esc to close the manager and cancel the checkout. The agent request will continue. Creation, opening, transfer and deletion from the manager are available after completing the current request in this tab.

<a name="создать-и-открыть"></a>

## Create and open

1. Go through Tab to Actions, select **Create a copy** and press Enter.
2. Enter a name for the task. The optional default local reference is the current `HEAD` of the source project.
3. Proceed to check. The form shows the original project and the selected base; the service selects a separate folder in `ChiselCode Home/worktrees`.
4. Click **Make a copy** and go through the usual Git change confirmation.
5. Open the created copy. If a conversation in this folder is already open, the application selects it; otherwise it creates a separate tab and session.

The copy starts from the saved commit. Uncommitted edits, new/ignored files, and installed origin dependencies are not migrated or changed. Creation does not download the latest version of GitHub, does not commit, and does not install packages. Detached HEAD is used, a new branch is not created.

In the open copy, the usual file tools, shell, Git, code analysis, settings and `/btw` are available. Conversations, drafts and LSP are divided into folders. To return, use the main project line or the action **Return to Main Project**. The managed copy is retained.

<a name="посмотреть-и-перенести-результат"></a>

## View and transfer the result

In the copy card, select **View changes**. The result includes new commits relative to the base, staged/unstaged edits, and valid new files. Standard diff cards allow you to expand the text and select portable files.

The source and destination are clearly shown before the transfer. Click **Transfer selected**, check the list and confirm the action. Destination - recorded main project; You cannot substitute an arbitrary folder. The manager transfers fingerprints of the viewed files: if the result has changed after viewing, the transfer stops with `WORKTREE_STALE`. Refresh the comparison and check it again.

The backend additionally checks the entire set, ownership, active writers, path validity, and content freshness before writing and after confirmation. A conflict occurs before any entries if the origin file differs from both the database and the result. Staged/conflicted destination files also block the transfer. HEAD, the origin branch and index do not change, extraneous files are saved.

After success, a copy remains on disk. Applying a result does not automatically make it clean or safe to remove.

<a name="закрыть-вкладку-и-удалить-копию"></a>

## Close the tab and delete the copy

**Close manager** returns to the current chat. **Close tab** saves the folder, files and conversation history. **Delete copy** is a separate action for a managed folder only.

The card **The tabs of this folder** show related conversations. A running request must first be stopped or waited for it to complete. Closing a tab stops the background processes belonging to it according to the current lifecycle. An inactive open tab also holds the folder.

Removal is blocked by changes, staged, conflicts, new and ignored files, including `node_modules` and cache. The reason is shown on the card. First, complete the tabs/tasks using the folder and sort out unnecessary files separately. There is no automatic clearing, discard or force. A true ownership or registration error requires verification rather than bypassing restrictions.

The final confirmation shows the folder to be deleted; The default is cancel. Before deleting, the service checks the status again. The manager does not delete the main project.

If the clean copy contains a new commit, it is stored in the internal link `refs/chiselcode/worktrees/<ID>/<OID>` before deleting. This is not a new thread. The recovery link and details are shown in the result; they persist across Git restarts and garbage collections. `git show <ссылка>` reads the result and `git worktree add --detach <новый-путь> <ссылка>` restores the folder. A commit save error blocks deletion.

<a name="клавиатура-и-узкое-окно"></a>

## Keyboard and narrow window

- ↑/↓ select a copy or action, Enter opens the card/performs the selected action; Tab switches zones and fields.
- `/` opens a search by name and path. "Update List" repeats the Git check.
- In comparison ↑/↓ select a file, Space changes the selection, Enter opens diff. PgUp/PgDn scrolls through information.
- Esc returns from the nested screen, then closes the manager. During Git checkout, Esc immediately closes the window. Ctrl+C stops the current request.
- On a screen that is too small, mutation is not confirmed: enlarge the window or return via Esc.

The chat draft is not replaced by menu actions. The shape and selection are preserved during resize. Refresh does not add identical lists to the model's history or chat feed.

<a name="текстовые-команды-и-cli"></a>

## Text commands and CLI

In the one-time CLI, `/worktree` remains a text/JSON list. Explicit subcommands are also available interactively:

```text
/worktree list
/worktree create Название задачи
/worktree create --ref <локальная-ссылка> Название задачи
/worktree open <ID>
/worktree origin
/worktree status <ID>
/worktree diff <ID>
/worktree apply <ID>
/worktree remove <ID>
```

For one file: `/worktree diff <ID> <путь>` and `/worktree apply <ID> <путь>`. The path after the ID is passed literally; quotes are not shell escaping. CLI `open`/`origin` returns the verified path for a normal run of `chisel --cwd <путь>`.

For a new shell command in the current folder, the model must omit `targetWorktreeId` and `retryOf`. Null UUID - argument error; it does not mean the current project. An unknown ID is different from a true registry mismatch and does not prove a general write denial.

<a name="ограничения-и-восстановление"></a>

## Restrictions and recovery

The transfer supports regular text files UTF-8 with preservation of bytes and line feeds. Binaries, symlink, executable/mode changes, submodules, and unsupported encoding are rejected. Renaming - deleting and adding. Unsafe or case-conflicting paths are not migrated; ignored/forbidden files are not read for the sake of preview.

The entire selected set is checked; an unsupported file blocks it entirely. Limits: 512000 bytes per file, 8 MiB of total source and result data, up to 200 selected files. You can explicitly select a supported file individually.

Bare repositories, creating a copy without the first commit, submodules, sparse checkout and external checkout filters, including Git LFS, are not supported. There are no automatic merge, stash, reset, commit, dependency installation or migration. Plan is viewable, changes require Build and valid permissions.

After a crash, the application checks Git and the saved data, but does not automatically repeat the mutation. “Inspection needed” requires an examination of the condition. In a normal migration error, an attempt is made to rollback its records; other people's subsequent changes are not overwritten for the sake of rolling back. Abrupt shutdown between writes does not guarantee atomicity of all files.

The copy isolates the files, not the system. Git metadata general; shell runs with user rights. External processes are not subject to ChiselCode locks. The shell of one repository is executed sequentially, independent file tools of different copies can run in parallel.

Assistants and background tasks can use separate copies. An active writer or unconfirmed cleanup blocks apply/remove. See [helpers](subagents.md), [background tasks](background-tasks.md#select-folder), [permissions](permissions.md), [data location](configuration.md).

Search is available via Tab or `/` outside the field. In a compact window, the line “Actions: …” retains access to creation, updating, card and confirmations; arrows select an operation, Enter executes it. In view, use "Update diff" / "Update diff".
