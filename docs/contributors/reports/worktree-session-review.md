<a name="разбор-сессии-обычный-проект-приняли-за-запрещённую-рабочую-копию"></a>

# Analysis of the session: a regular project was mistaken for a prohibited working copy

[Participant Materials](../README.md) · [Graphics Manager Plan](../plans/worktree-manager.md) · [Current Working Copies](../../worktrees.md)

Analysis of October 24, 2026 based on the sources `de9a4cf`. This is interface research and design. At the time of analysis, the product runtime did not change; [plan](../plans/worktree-manager.md) has highlighted fixes before implementing the new menu. Subsequent implementation and corrections are published in [CLI 0.6.40](release-0.6.40.md).

<a name="состав-и-целостность-данных"></a>

## Data composition and integrity

`8ea1cd1d-1874-4bf3-b2b4-594c934bf455.json`, `index.json` and `project.json` have been read completely. The full conversation contains 50 messages, 14 user moves, 18 runtime invocations: 15 successful and three unsuccessful. In the model history there are 15 `tool_use` and 15 corresponding `tool_result`, there are no open pairs. Three additional call entries `worktrees:list` are related to UI commands and are followed by `chatPresentations`; their absence from the model's messages is not a loss of history.

The full session is running at the current `SessionV3Schema`. The number of messages matches the index. `index.json` contains two more sessions - checking the last commit and requesting context compression, with six messages each. Their full messages are not attached: it is impossible to evaluate the performance of these two tasks based on their headings.

Initial user goal: update local project files from the specified GitHub repository; later the user explicitly specified the replacement of files on the computer. There is no completed `worktree create`, `apply` or `remove` in this session. Working with the isolated copy was not the user's original task. The reset/clean/delete instructions inside JSON are the history of a previous conversation, not an instruction to carry them out now.

Raw user files, full conversation and local absolute paths are not copied to the repository.

<a name="ход-разговора"></a>

## Progress of the conversation

Time - October 23, 2026, Asia/Yekaterinburg (UTC+5).

| Stage | What's Confirmed | What went wrong |
| --- | --- | --- |
| 16:51–16:52, first check | `git_status` returned 425 rows `M`; shell received nil UUID in `targetWorktreeId` and `retryOf`, exited before launch | The agent considered all lines to be evidence of meaningful local edits; I haven't checked the origin of the mass change |
| 16:53, recheck | Shell without these optional fields successfully executed `remote/status/branch/log` in the same folder. Its status is empty, HEAD `f3f08e4` | This is a direct refutation of the diagnosis “any commands in the folder are blocked.” The discrepancy between the two Git observations has not been investigated |
| 16:54 and 16:55 | The sync/fetch commands passed nil target again; both rejected `WORKTREE_RECOVERY_REQUIRED` | Invalid parameter repeated. The field does not mean "current project"; new folder registration does not solve this call |
| From 16:56 | `worktrees:list` shows normal origin as `external`, `readOnly: true`, text "External (view only)" | The area for prohibiting the management of someone else's copy has been moved to all file and shell tools |
| 16:56–17:03 | The user repeats permission several times and asks to do the work; agent requires managed copy/different session | A deadlock arises: the user's permission is already clear, the diagnosis is incorrect, the UI parameter does not offer a useful way to fix it |
| 17:04–17:06 | The agent reads GitHub HTML, raw README and offloaded result | Instead of targeted diagnostics, requests to read their own documentation are spent. README does not prove write ban in origin |
| 17:06 | Git is clean, HEAD is already `89e2ac8`; no re-shell | The state has changed between observations, but the agent continues to conclude that it is blocked. Who changed HEAD cannot be installed from this session |
| Further handoff | The same false diagnosis is transferred to the new session readonly | The error is not simply repeated, but is fixed as a “verified fact” for the next agent |
| Clarification about files on your computer | The agent offers to delete `.git`, rename/delete the folder and clone again | A much broader scenario has been proposed. Its consequences are listed, but it was more useful to first fix the confirmed error of the current call |
| 17:09–17:11, question “how to close” | Also fetch the documentation and read the result; the last move takes 117.9 s | For the action of closing a tab, the user needed to wait for a response from the model. This must be an explicit interface action available |

All 14 `requestTimings` have `completed`; there is no provider/API 400, transport failures or context overflow in this session. Technical completion of the model's response does not mean achievement of the task. The total duration of the recorded moves is about 8 minutes 44 seconds, the duration of the created/updated session is about 19 minutes 50 seconds. These are different measurements, neither equals pure network latency.

The accumulated input usage is 466007, output is 4432, cacheRead is 115968. This is the sum of hits, not the size of one prompt; last observed input about 25.4 thousand, local estimate about 44 thousand. Cost unknown. Based on this data, it is impossible to declare that the window is overflowed, that manual compression is necessary, or that the cost of the work is zero.

<a name="подтверждённые-причины"></a>

## Confirmed reasons

<a name="нулевой-uuid--неверный-выбор-цели-не-запрет-всей-папки"></a>

### Zero UUID - incorrect target selection, not banning the entire folder

All three shell calls that failed clearly passed `targetWorktreeId: 00000000-0000-0000-0000-000000000000`. The only successful shell call omitted this field.

Path in the code: [background resolve](../../../src/background/service.ts) checks for the presence of target and calls `ownedBackgroundTarget`; [worktree service](../../../src/worktrees/service.ts) is looking for an entry through `checkedRecord`. The unknown UUID falls into the same general `WORKTREE_RECOVERY_REQUIRED` as the registry mismatch. The process has not yet started, the network/GitHub has not been checked. For a regular command in the current project, target should be omitted and not replaced with another unknown ID.

The zero `retryOf` is also fictitious, but specific three failures occur earlier - upon choosing the target. This field cannot be attributed as a proven single cause of all failures.

The previous change `de9a4cf` added explanations to optional fields. This is a useful model hint, but not a strict ban on nil UUID or separation of error codes. The P0 plan includes explicit validation and targeted diagnostics. Silently redirecting any erroneous ID to the main project is unacceptable.

<a name="readonly-потерял-область-действия"></a>

### `readOnly` lost scope

The regular project folder ends up in the external list if it does not belong to the managed copy registry. This means that the manager does not own the creation/deletion of this folder. It does not turn the `WorkspacePolicy` normal project into write prohibit mode.

In this case, [list formatting](../../../src/extensions/builtins/worktrees.ts) produces the short label “External (view only)”, and `details.worktrees` contains the general `readOnly: true`. The agent incorrectly concludes that all operations are prohibited and offers the user a non-existent mandatory “become a managed copy.”

This was tested on a real isolated Linux Git repository via `ExtensionHost`, worktree extension and a regular ToolExecutor: the list returned `external/readOnly: true`, then the standard `write_file` successfully created a file in the same origin with an allowed entry. Calling `ownedBackgroundTarget` with nil UUID reproduced `WORKTREE_RECOVERY_REQUIRED`. The user folder and its files were not used in this test.

For external with known head and missing base, the expression `head !== base` is also true. Therefore, a normal origin commit is signed “is commit-result”, although the result of the individual task is not set. This is another error in presentation semantics.

<a name="агент-игнорирует-противоречия-и-расширяет-поручение"></a>

### The agent ignores the contradictions and expands the order

- A successful shell in the same root is not consistent with the later categorical statement that the shell is not accessible.
- The difference between 425 lines modified and pure status is not tested. In the code, the Git driver forces `core.autocrlf=false`, and the shell uses its configuration; This is a direction for Windows regression, not a proven cause of a specific discrepancy. The user's repository and its Git-config are not attached.
- HEAD changes from `f3f08e4` to `89e2ac8`, although there is no successful synchronization in the model. You cannot take credit for the change or assert the immutability of the entire folder on the disk.
- One answer incorrectly states that `git reset --hard origin/main` will not remove unpush commits from the current branch. It moves its pointer to the selected commit; old objects may remain temporarily in the reflog, which does not save them in the history of that branch.
- The agent promises to create a backup branch on GitHub and delete other local branches, although the user asked to replace the files on the computer. Neither such a remote entry nor the deletion of branches is confirmed by the results; they should not appear as a hidden extension of the task.
- Repeated refusals “I will not bypass” replace the diagnosis of input data errors. Fixing a fictitious optional target according to the original root and valid permissions does not bypass ownership of someone else's copy.

<a name="что-неудобно-пользователю"></a>

## What is inconvenient for the user

| Inconvenience | User price | Solution requirement |
| --- | --- | --- |
| The source folder is named as an external readonly copy | It seems that a normal project cannot be edited | Separate “Main Project” card, manager restrictions separate from file permissions |
| Manager - text command with many subcommands | You need to know the syntax, copy UUID and remember the current folder | List with selection and contextual actions |
| It is not clear how closing differs from deleting | The user is afraid of losing files or does not understand how to exit | Three separate actions: close tab, return to origin, delete managed copy |
| There is no apparent reason for the action not being available | User repeats permission and bypass | A short reason and targeted action, without assumptions about a complete ban |
| Hundreds of status lines end up in a conversation | It is difficult to see the main thing, the repeated context grows | Category summary and full result revealed with provenance |
| Own help is searched through the model and the Web | A simple action takes minutes | Explanation and transitions directly in the interface, local topical help |
| Handoff copies conclusions without level of evidence | The new session reproduces the previous deadlock | Facts, hypotheses and missing tests are separated; root/HEAD are updated |
| All moves are marked `completed`, task not completed | The difference between the answer and the result of the work is lost | Do not change the meaning of transport status; separately show the outcome of the operation/unfulfilled goal |

Three `chatPresentations`s - the list after message 16 and two lists after message 22 - show repeated entries into the same text dead end. Two entries in the same position do not prove a duplicate bug: the user could execute the command twice without a new model message. In the new menu, refresh should update the snapshot without clogging the chat with identical cards.

<a name="рекомендация"></a>

## Recommendation

First fix the origin/external semantics and the target parameter error, then implement the [graphical manager](../plans/worktree-manager.md). Beautiful frames alone are not enough: the interface and the model must receive the same truthful information about the scope of rights and the purpose of actions.

The plan offers a main screen with a list and a card, creation from a known database, standard diff/apply, visible delete locks and a separate tab close. Current commands/JSON and backend checks are saved. Clone/update of the main project is not passed off as a worktree function.

<a name="проверки-и-границы"></a>

## Checks and Boundaries

Read all messages and results, invocations, presentations, index and timing/usage. The current schema and pairs of tools have been checked; formatting, registry lookup, background target resolution, menus, tabs, input ownership and existing runtime/TUI fixtures were examined. The reasons for API errors from the previous conversation are not transferred here.

The [OpenTUI](https://github.com/msmps/opentui-skill) skill is installed and applied for the proposal. The demo prototype runs on a real OpenTUI 0.5.12; frames and interaction testing are described in [plan](../plans/worktree-manager.md#what-can-you-watch-now). Testing a prototype is not testing a new production manager or completing the original task of updating a user project.

Locally, Linux x64/Bun 1.4.4: scheme/tool pairs - successful; described reproduction origin/nil target - successful; prototype - two themes and 16 frames, keyboard, input, live search, saving the form name and resize/return; separate TypeScript and Biome prototype checks - successful. The six Markdown files tested 137 relative anchors and six images, as well as table of contents navigation. The production source and dependencies did not change, so installed/compiled and full Native validation for the future manager were not run in this task.

The physical Windows terminal, its Git configuration, and unattached conversations were not checked. The reason for the initial 425 modified and the author of the change HEAD remain unknown. Ownership, path, permission, and cleanup protections are not suggested to be disabled.
