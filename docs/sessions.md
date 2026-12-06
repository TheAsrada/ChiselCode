<a name="сессии-и-история"></a>

# Sessions and history

[Documentation](en/README.md) · [Home](../README.md)

`/resume` opens a general history window from any project and from the main one without a selected folder. The list is sorted by latest activity; the search takes into account the project name and path, conversation title, last message, thread, model, provider and ID. The wide terminal on the right shows information and the latest messages. The “View” action opens the full conversation for reading, without runtime and tools; Esc returns to the list. A space in the search field separates words. Official sources are highlighted with the caption “Archive”. Their history is not deleted and does not gain the rights of the subsequently selected folder. For this kind of work, pick a real project and start a new conversation; If necessary, move the desired text explicitly.

Enter continues the normal session only after verifying its original root and canonical identity. If the folder disappears, the history remains available for viewing; another folder does not replace the previous one. “Rename” changes the name of the regular session, “Delete...” requests deletion, Y or H confirms it. These actions are available regardless of the open project, after checking the source folder. The service archive cannot be changed. Active tasks must be stopped before deletion. Arrows select a session, PgUp/PgDn scroll through the list, Tab/Shift+Tab move between search and buttons. Esc first cancels the action or clears the search, then closes the window; The chat draft is saved.

A master draft without a project receives a separate UUID instance. Its text is stored in the protected `CredentialStore`, and metadata is published atomically. Restoring a closed instance copies the text to a new identity; the live instance's draft is not overwritten. If there is a conflict, both texts are saved and the reason is shown. Selecting a project saves the text already typed; the saved project draft is inserted only into an empty field that the user did not have time to change.

Sessions are stored separately from the project in ChiselCode Home: `%LOCALAPPDATA%\ChiselCode\sessions` on Windows or `$XDG_DATA_HOME/chiselcode/sessions` (usually `~/.local/share/chiselcode/sessions`) on macOS/Linux. `projects.json` associates the project folder with its ID; Inside `projects/<project-id>/` there are `project.json`, fast `index.json` and a separate JSON for each conversation. `/resume <id>` accepts a full ID or a unique prefix among all projects. If the conversation is already open, the application switches its tab, saving its draft and active work. The terminal run flag `chisel --resume <id>` still allows IDs in the `--cwd` folder or current directory.

Old sessions are copied to the new structure when the corresponding project is opened; the original files remain in place. The index can be restored from conversation files. `/clear` and “+” open a new draft on the main page, saving the current conversation. A separate tab is created after sending a message. Closing a tab does not delete the saved session; it can be opened from the main one or through `/resume`. Unsent drafts are saved separately from the model history and are restored after a restart. Normal update and deletion of the application saves `sessions/` and user data; To completely delete data, you need to delete it separately manually.

Temporary files [Scratch Workspace](scratch-workspace.md) are stored separately from history. They can be used after renewal until the expiration date.

The number of sessions is not limited: there is no automatic deletion after 10 conversations. History is deleted manually by selecting a session. When writing, ChiselCode temporarily locks the project index to prevent concurrent processes from losing each other's changes. If a process crashes, the remaining lock is automatically recognized and removed the next time the storage is accessed; the conversations themselves are preserved.

![Window /resume: search all projects and latest messages](assets/menu-keybindings/after-sessions-120x40.png)

Frame of real OpenTUI size 120x40; on a narrow terminal, information is available through the “View” action. Tab moves focus to actions, arrows select an operation, Enter or Space performs it.

The choice of [depth of reasoning](model-picker.md#depth-of-reasoning) is saved within the conversation by profile and model. In sessions without a saved selection, Auto is in effect.

<a name="вложения"></a>

## Attachments

ChiselCode copies the selected file or screenshot to the `attachments/` directory in user data. The original file can be moved or deleted after attachment. When the conversation is resumed, the card is loaded using the saved link. If a copy is missing, her name remains on the card. Photo-enabled models receive images from recent history within a total limit of 20 MiB. Condensed parts of the story and models without photo support receive captions.

When you delete a new attachment from a draft that has not yet been saved, the temporary copy is deleted. Published copies are saved in user data and can be shared between history and drafts. Their retention period is the same as the ChiselCode data retention period. [Custom paths](configuration.md) · [Photos in posts](interactive.md#photos-in-messages).

<a name="повторный-запуск-из-терминала"></a>

## Restart from terminal

`/compact` compresses old history inside the current conversation and saves a summary for future messages. The full saved text is not deleted, the last request and unfinished tool calls remain in the context. The command works both after a normal response and after the session is restored; it doesn't create a new conversation or cancel assistants or background tasks. If there is no new history to compress, the repeated command reports this without a new query to the model. Flow accounting involves requesting a summary when it is received from the model.

When changing providers, new requests add a full input according to the rules of their protocol. Amounts saved in old sessions are read as before. It is impossible to reconstruct the input of each request based on the historical amount of the mixed session. [Context panel readings](interactive.md#context-and-expense).

```bash
chisel --cwd ./my-project --resume <session-id>
chisel --cwd ./my-project --resume <session-id> "Продолжи разбор тестов"
```

For the `--resume` flag, specify the same project folder. To select between projects, open the interactive `/resume`: the source folder is determined from the saved history. `/clear` does not delete saved history; deletion is performed in the session selection and requires confirmation.

<a name="проверить-исход-запроса"></a>

## Check the outcome of the request

Open a conversation through `/resume` and find the desired request. "Completed" (`completed`) means the turn has ended. To test a MCP command, file entry, or action, open the result of the corresponding call in [Agent Actions](agent-actions.md#details-and-controls). The move may end after a tool error, and the text response itself only confirms receipt of the text.

"Stopped" (`cancelled`) means the move is interrupted. This mark cannot be used to determine who initiated the cancellation. Calls that ended before cancellation retain their results.

For a move with the status `failed`, the reason is again visible in the chat if it is saved. Known secrets are withheld until recording. If only the status remains in the old record, the reason is unknown. The time under the answer refers to the entire move, without breaking it down into stages. [How to clarify the reason for waiting](troubleshooting.md#long-wait-for-model-response).

<a name="резервная-копия-и-приватность"></a>

## Backup and privacy

Before migrating or making manual changes, stop ChiselCode and copy the entire `sessions/` directory, including the project index. Sessions contain messages and can contain code, tool results, and full diffs. They are saved as JSON, not as an encrypted archive: do not add them to the public repository.

Data location - in [configuration](configuration.md); technical details of the diff are in [file-edit-ux.md](file-edit-ux.md).

<a name="побочные-ответы-и-рабочие-копии"></a>

## Side answers and working copies

Saved side responses appear as separate entries. They can be opened after returning to the conversation; they are not added to the main story for the model and are not resubmitted. A request that is not completed during an emergency exit is marked as aborted. [Text storage period and restrictions](side-questions.md#saved-answers).

The conversation in the working copy belongs to its folder and is stored separately from the original project. Closing a tab does not delete the folder or changes. To return, use `/worktree list` and `/worktree open <ID>`. [Copy management](worktrees.md).

Old conversation formats are read automatically. The history can be opened even if the previous provider is no longer available; For a new request, select an available profile and model. [Technical format and compatibility](architecture.md#session-format-and-compatibility).

<a name="помощники"></a>

## Assistants

The assistants' stories are separate from the main conversation; viewing does not run the model or repeat incomplete tools. See [Assistants and task delegation](subagents.md).

<a name="фоновые-задачи"></a>

## Background tasks

Background commands belong to the conversation and continue between its responses. Closing a conversation stops its processes, and the saved history does not repeat the shell. Session stores refs and latest cards; full logs are read in pages separately. See [Background tasks](background-tasks.md#history-and-restoration).
