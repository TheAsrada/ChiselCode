<a name="предложение-графическое-управление-рабочими-копиями"></a>

# Suggestion: Graphical management of working copies

[Materials for participants](../README.md) · [Review of the initial session](../reports/worktree-session-review.md) · [Current teams](../../worktrees.md)

Status: implemented and published in [CLI 0.6.40](../reports/release-0.6.40.md). Below is the plan and demo footage from October 24, 2026 (`de9a4cf`); actual scenarios are described in the [manual,](../../worktrees.md), implementation and checks in the [report,](../reports/worktree-manager-0.6.40.md). The prototype is not imported into the application. Desktop is not included in the CLI release.

<a name="что-пользователь-должен-понимать"></a>

## What the user needs to understand

The manager answers five questions: where do I work, why do I need a separate copy, what has changed in it, how to return the result and how to finish the work. UUID, internal registry and Git leases should not be required knowledge of the user.

A working copy is a separate folder for an independent task. Creating a copy does not download the latest version of GitHub, does not migrate current uncommitted files, and does not make the normal project "writable". To update the main project, a separate copy is not needed.

The main change in the interface model: **main project, copy ownership and permissions to work with files are different entities**. In the original session, the agent and user lost this distinction due to the shared "External (View Only)" label.

<a name="вход-в-меню"></a>

## Login to menu

- `/worktree` opens the manager interactively without arguments; in the one-time CLI the text/JSON list is stored.
- In the existing right menu, the “Working Copies” item appears in the “Project” group. It is accessible both through the mouse and through the current keyboard focus order.
- The name of the current copy in the context panel opens the same card. For a regular project, it shows "Main Project" rather than "External".
- Existing `/worktree create/list/status/diff/open/apply/remove` are retained for automation and advanced users. UUID can be copied from details; There is no need to manually enter it into the menu.

We do not introduce another mandatory global F-key and do not return `/help`. Hotkeys on the main page are saved. Opening the manager does not send a model request, create a custom message, or clear the chat draft.

<a name="главный-экран"></a>

## Home screen

On a wide terminal, there is a list on the left, information and actions of the selected line on the right. One outer frame, calm surfaces, clear titles, free line between groups. Built-in themes and `themePalette` set colors; There is no need for a separate palette for the manager.

Groups have a fixed meaning:

| Group | What's here | Main action |
| --- | --- | --- |
| Main project | Source folder relative to which managed copies were created | Return to her conversation or open a project conversation |
| Copies of ChiselCode | Copies with verified ownership in the registry | Open, see the result, move, delete if the condition is acceptable |
| Other copies of Git | Copies found by Git that the manager does not own | View details and copy path |

The main project is shown once, separately from other external copies. For each line, a name, an indication of the current folder and a short status are enough: “3 files changed”, “Opened in 2 tabs”, “Used by a task”, “Needs verification”. The text remains clear without color. UUID and full SHA are hidden in the technical disclosure.

The card on the right shows the path, source project, base, current HEAD, changes and folder users. The path can be expanded and copied entirely; shortening the string does not change the actual path of the operation. If there is no data, “Not Verified” is shown, not zeros or “Clean”.

![Prototype list, Obsidian 120×36](../../assets/worktree-manager-proposal/obsidian-list-120x36.png)

![The same manager in Paper](../../assets/worktree-manager-proposal/paper-list-120x36.png)

<a name="карточка-основного-проекта"></a>

## Main project card

Text: “This is the main project. Working with files is subject to normal project permissions." This is an explanation of the scope of permissions, not a promise of permission or successful OS access.

Actions: “Return to chat”, “Close current tab”, “Create a separate copy”. If there is no conversation in the source folder, the application opens it using the verified origin, maintaining the admission lease until the scope binding. During several conversations, you are asked to select the one you need, rather than closing everything.

There is no “Delete main project” button in the copy manager. Deleting/re-cloning a user project is another operation with a separate assignment item. The manager should not force the user to create a worktree for the sake of normal work with files.

![Difference between main project and copy ownership](../../assets/worktree-manager-proposal/obsidian-origin-120x36.png)

<a name="создание-копии"></a>

## Making a copy

1. "New Copy" opens a form with the name of the task and an explicit source project.
2. By default, the current saved commit of this project is taken. Selecting a different local link is in the advanced options. Remote fetch does not happen behind the scenes.
3. If there are changes in origin, the form reports their number and explains: they will remain in origin and will not be included in the copy. Creation from committed base remains available when the current backend allows it.
4. Before confirmation, the name, source folder, selected database, creation location and absence of automatic installation of dependencies are visible. Confirmation goes through the usual ToolExecutor/ApprovalGate.
5. After success, “Open in new tab” and “Stay here” are available. Opening does not change the root of an already running conversation.

If there is no commit in Git yet, this is a separate explainable state: “The lagged copy needs the first commit. You can continue working on the main project." The menu does not offer to automatically commit all files.

![Creation form, demo screen](../../assets/worktree-manager-proposal/paper-create-80x24.png)

<a name="просмотр-и-перенос-результата"></a>

## View and transfer results

The Managed Copy card contains “View Changes” and “Move to Main Project”. The real staged/unstaged/untracked/ignored/conflict counts and a separate indicator of new commits relative to the known base are shown.

The preview uses standard diff cards. The header always shows **source and destination**. The user can select supported files; the selected set is checked as a whole. The new commit, working edits, and valid new files are included in the output of the current contract `WorktreeService`, not just `git diff HEAD`.

The continue button opens an existing confirmation. Between viewing and writing, the backend rechecks revision, paths, HEAD/index and content. The conflict is not masked by the green button: the affected files, the reason and the “Update comparison” action are shown. There is no automatic force, stash or overwrite. Unsupported files have a specific reason.

After the transfer: “N files have been transferred to the main project. A copy has been saved." Actions: “Open main project”, “Remain in copy”. We do not promise that the copy has become clean or can now be deleted.

<a name="закрытие-и-удаление"></a>

## Closing and deletion

| Action | Consequence |
| --- | --- |
| Close manager | Return to the current chat with the previous draft |
| Close tab | Closes the selected conversation; copy files are saved |
| Return to main project | Select or open a conversation by origin; a copy is saved |
| Delete copy | Deletes a specific managed folder after verification and permission |

When closing a tab with a running task, the current cancel and cleanup lifecycle is used. The interface directly says “Stop the task and close the tab” if this is the actual effect; does not promise to continue the process after closing. The quiet tab is closed as usual without additional confirmation of deletion.

Deletion is only available for your own copy if the condition is appropriate. If it is blocked, the reason and the useful action remain nearby:

| Reason | What to show |
| --- | --- |
| Open Tabs | List of conversations and access to them |
| Running assistant/process | Link to an active agent or background task window |
| Changed/new/ignored files | Quantity by category and viewing the list; `node_modules` and cache do not disappear from scan |
| Owner or registration verification required | Identity diagnosis and path, without prompting forcible deletion |

The final confirmation shows the name and full path of the folder, the fact that the main project has been saved, and the saved link to the commit-result, if needed. The default is Safe Return. The actual check is repeated before deletion. There is no “clear everything to make the button available” scenario.

<a name="ошибки-и-восстановление-понимания"></a>

## Mistakes and recovery of understanding

A command error must be explained in the area where it occurred. For zero `targetWorktreeId`: “The command was not started: an unknown copy ID was specified. For the current project, this parameter should be omitted." Separately: "This check did not determine the write permissions of the underlying project."

It should not be suggested to create/register a copy or repeat Bypass for an argument error. In case of a real mismatch, the identity remains `WORKTREE_RECOVERY_REQUIRED` with Git/registry check; an unknown ID and a damaged registry should not have one indistinguishable explanation.

![Proposed parameter error card](../../assets/worktree-manager-proposal/obsidian-diagnostic-80x24.png)

Empty state, loading, non-Git folder, no Git, no first commit, partially inaccessible list, and legacy diff are designed separately. If refresh fails, the last snapshot is saved with the label “Data is out of date”, rather than displaying “No copies”. "Repeat" repeats the reading, not the mutation.

<a name="клавиатура-мышь-и-размеры"></a>

## Keyboard, mouse and sizes

Inside the manager, ↑/↓ select a line, Enter opens a card or performs the selected safe action, Tab/Shift+Tab switches zones. N opens create, `/` searches, R updates snapshot. These letters are not captured in the text field. Esc closes the subscreen, then the manager; The draft form is retained upon return.

Production uses the existing `useUiKeyboard`, `useOverlayInputOwner` and mouse/input revision capture. The event that opened the screen should not confirm the action in the new screen. The open resolution window takes precedence; paste, held Enter, drag and text selection do not fire the button. Confirmation is not tied to one random click in the list.

| Size | Layout |
| --- | --- |
| From 100 columns and 28 lines | List and card next to it, footer with current actions |
| 60–99 columns or small height | List → separate card; main buttons are immediately visible |
| 32–59 columns | One screen at a time, short title, details scroll separately from main actions |
| Less than 32 columns or 12 lines | Compact message and guaranteed return action; mutation is not confirmed in the cropped window |

Focus, selected ID, search and form draft survive resize. The selected row automatically remains visible during navigation and filtering; actions are not hidden under a long description. Updating the list holds the selected ID, not the row index. If the entry has disappeared, the card reports this and does not substitute another folder under the previous button.

![Compact card Paper 40×20](../../assets/worktree-manager-proposal/paper-detail-40x20.png)

<a name="данные-и-интеграция"></a>

## Data and Integration

Backend remains the only source of rights to create, move and delete. The UI does not collect shell commands, does not restore paths from UUID, and does not copy the file transfer algorithm.

1. `WorktreeDescriptor` receives explicit `kind: origin | managed | external` and control constraint area. The old `readOnly` is retained for compatibility until consumer migration; The new UI and description for the model do not treat it as filesystem permission.
2. The availability of each action is transmitted separately: `available`, `requiresApproval`, or `blocked` with a reason code and data for the transition. This is a UI tooltip, not a grant; the final backend checks everything again.
3. `base/head` and the commit-result flag are displayed only when the source data is confirmed. For external with missing `base`, the condition `head !== base` does not mean a new result.
4. The snapshot is associated with the repository/workspace identity and revision. Capability and internal plans are not serialized in the DTO UI. View/session metadata remains display data.
5. The manager reads the state through the narrow application port to the current workspace service. Mutations are performed by a standard command/tool ​​path with real policy, grants and lifecycle; opening the origin/managed tab uses the verified core admission.
6. The string `/worktree` is intercepted as a UI action only without arguments in the interactive shell. CLI JSON, old subcommands and SDK retain the same contract.

Supporting places: [extension of worktrees](../../../src/extensions/builtins/worktrees.ts), [service](../../../src/worktrees/service.ts), [execution of commands](../../../src/app/run-command.ts), [creation of a tab](../../../src/ui/opentui-agent.tsx), [right menu](../../../src/ui/opentui-spike.tsx), [input ownership](../../../src/ui/overlay-input.ts).

<a name="порядок-внедрения"></a>

## Implementation procedure

| Stage | Result | Termination condition |
| --- | --- | --- |
| P0. Correct meaning and diagnosis | Origin/managed/external and `readOnly` area are separated; nil/unknown ID is different from identity mismatch; no false commit-result | A real ordinary project remains available to standard tools according to its policy; the wrong ID does not start the process and is not routed silently to another root |
| P1. View Manager | Menu item, `/worktree`, list, card, search, go to origin/copy, close tab | Real workspace scopes, stable IDs and draft; no model request and hidden copy creation |
| P1. Full working script | Creation forms, standard diff/apply, reasons for blocking and safe remove | Completed the cycle create → open → edit → preview → apply → close → remove, including failure and stale |
| P2. Polishing and accessibility | Resize, mouse, Paper/dark themes, loading/empty/error, signatures and help | Checked target sizes, focus/input/selection and clarity of actions; no change of destination during refresh |

First P0: a new beautiful window on top of the erroneous meaning of `readOnly` will repeat the same dead end. A separate wizard for cloning/replacing a project from GitHub is not included hidden in the work on the copy manager.

<a name="проверки-перед-внедрением"></a>

## Checks before implementation

- Runtime: nil and arbitrary unknown ID; real identity mismatch; regular origin with shell/file tools; someone else's owner; delete external; live writer/unknown cleanup; ignored files; retention of commits; conflict and change after preview.
- Git: LF/CRLF and `core.autocrlf` under real Windows, discrepancy between Git tool and shell; observations about cleanliness have a source and a time.
- OpenTUI: keyboard/mouse, one activation per event, input/insert, multiple tabs of one root, return to origin after restart, resize during form and resolution check, 120x36/100x30/80x24/40x20/24x8.
- Delivery: existing source runtime/real TUI fixture supplemented with new assertions; the fast profile remains without a renderer and processes. For final product changes - quality checks and suitable installed/compiled smoke, platforms are marked separately.
- UX check: a user without UUID finds the current folder, creates a copy, reverts the changes, closes the tab and explains which files will remain. User observations have not yet been conducted; the current findings are based on one full session and code.

<a name="что-можно-посмотреть-сейчас"></a>

## What can you watch now?

[Interactive prototype](../../../scripts/worktree-menu-prototype.tsx) uses real OpenTUI React renderables and built-in themes. It shows demo data, does not call Git, network or project tools. Create/transfer/delete in it are offer screens, not an implemented backend.

```bash
bun scripts/worktree-menu-prototype.tsx
bun scripts/worktree-menu-prototype.tsx --paper
bun scripts/worktree-menu-prototype.tsx --capture /tmp/chisel-worktree-menu-captures
python scripts/render-terminal-captures.py /tmp/chisel-worktree-menu-captures
```

On Windows, instead of `/tmp/...`, specify a separate temporary directory. The PNG export script uses Pillow and Linux font paths; To play on another OS, you need appropriate local paths. PNG in this offer are exported from real `captureSpans` JSON; the original JSON/TXT are stored next to the selected frames.

Prototype tested on Linux x64/Bun 1.4.4: two themes, 16 frames at 120x36, 80x24, 40x20 and 24x8; keyboard transitions, search without matches, entering and saving a name, return/resize. Separate TypeScript and Biome tests passed. The native renderer validates the layout and these interactions in the test environment; physical terminals, mouse and product backend are not covered by this result.

The [OpenTUI](https://github.com/msmps/opentui-skill) skill installed by the user command via `npx skills add` is applied. Used React, layout, keyboard, input and testing references. API was checked against the installed OpenTUI 0.5.12: for example, to update the field immediately, `onInput` is needed; `onChange` alone is not enough for live search.
