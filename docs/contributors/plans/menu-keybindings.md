<a name="упрощение-горячих-клавиш-в-меню-opentui"></a>

# Simplifying hotkeys in the OpenTUI menu

[Materials for participants](../README.md#plans) · [Active keys](../../keybindings.md) · [Check procedure](../testing.md)

Status: implemented for CLI 0.6.49. [Behaviour, personnel and checks](../reports/menu-keybindings.md). Below is the original plan from November 2, 2026; its previous state description refers to the specified underlying source. Menu LSP by the time of implementation had already been released in 0.6.48 and saved.

Examined sources [TheAsrada/ChiselCode, main, f08acd9](https://github.com/TheAsrada/ChiselCode/tree/f08acd9a414c3d9a6f9e301f88af68f82ea1adb0), version 0.6.47, input handlers, window components, user help and existing test scripts. This is a code analysis, without running OpenTUI and without measuring the frequency of use of combinations. “Extra” below means duplicating regular navigation or a separate named action; This is a design decision, not an inference from telemetry.

<a name="цель-и-границы"></a>

## Purpose and boundaries

The menu should explain the available actions by name, state, and visible focus. To work with it, all you need are the arrow keys, Tab/Shift+Tab, Enter/Space and Esc; long lists and text are preserved Home/End and PgUp/PgDn. Special shortcuts should not be the only way to update a catalog, open instructions, change a subsection, or manage a task.

At the time of this plan, [AGENTS.md](../../../AGENTS.md) required keeping the shortcuts on the home screen, leaving `/help` removed, working in `main`, and writing the interface and documentation in Russian. Home and chat retain existing transitions and tooltips: Shift+Tab, F4, Ctrl+S, Ctrl+,, Ctrl+T, Ctrl+B, F6/F7/F8/F9, manage tabs, input history, diff and buffer. Their actual limitations of focus and open window are also preserved. In this task, do not reduce the global set and do not return the removed service ribbon or buttons under the input.

The work area is built-in menus, Settings and CLI windows. Do not change slash commands, public SDK, custom extension combinations, runtime operations, permissions, data formats, or dependency versions. ChiselCodeDesktop is out of task. The new plan [menu LSP](lsp-menu.md) has not yet been implemented: coordinate navigation with it, but do not include its runtime/config rework in this work.

To implement, use skill [opentui](https://github.com/msmps/opentui-skill), references React, keyboard, keymap, layout and testing. To prepare this plan, I read React, keyboard, keymap and testing. The project includes `@opentui/core` / `@opentui/react` 0.5.12. There is no separate `@opentui/keymap` in the dependencies; installing it and rewriting all routing for this task is not required. API from the help check with the installed types.

<a name="что-создаёт-перегрузку-сейчас"></a>

## What is creating the congestion now?

| Plot | Observation in the current code | Consequence for the plan |
| --- | --- | --- |
| [Main processor](../../../src/ui/opentui-spike.tsx), [main](../../../src/ui/opentui-navigation.tsx) | Global transitions are already separated from many dialogues; main prompts show F7/F8/F9. Ctrl+S in chat opens skills | Do not delete global transitions along with local ones; Ctrl+S should save the shape only inside the corresponding window |
| [Settings](../../../src/ui/opentui-settings.tsx) | Ctrl+F, Ctrl+S/F2, Ctrl+T, Ctrl+R and M; different footers for sections and sizes, combinations also appear in placeholder and captions | Leave general search and saving, remove alternatives and special section commands; unify tooltips |
| [Skills](../../../src/ui/opentui-skills.tsx) | Ctrl+O/N/E, embedded Ctrl+R, Alt+1/2; standalone Tab changes the page, embedded Tab belongs to Settings. “Instructions”, “Create”, “Edit” contain combinations in the names and depend on the size | First make actions and both pages accessible via focus in both layouts |
| [Models](../../../src/ui/opentui-models.tsx) | Ctrl+N enters ID, Ctrl+R updates directory; Tab only changes profiles/models. Search always gets native focus; "Enter ID" and "Settings" are shown as buttons | The presence of a button does not yet prove accessibility from the keyboard. Add bypass actions and explicit "Update directory" before removing combinations |
| [History](../../../src/ui/opentui-sessions.tsx) | F3 and Ctrl+P duplicate viewing, Ctrl+R/D - change and delete. Tab and four buttons are only available with `layout.roomy`; in a compact version, the footer offers special keys | You cannot simply remove combinations: at low altitude the user will lose access to operations |
| [MCP](../../../src/ui/opentui-mcp.tsx) and built-in forms Web/LSP/helpers/background | Ctrl+R checks the connection, Ctrl+S/F2 saves the form; shell and nested panel coordinate processing via `active`, `focused`, `controls` | Validation and saving should call up the previous operations, once and in the correct panel |
| [Working copies](../../../src/ui/opentui-worktrees.tsx) | N creates, R updates the list or diff, `/` begins the search. Most operations are already represented by named actions | Add missing actions and enable search to bypass focus, then remove N/R |
| [Helper tree](../../../src/ui/agents-sidebar.tsx), [details](../../../src/ui/opentui-agent-details.tsx) | J/K repeat arrows; S stops, C switches context; there are separate actions | Remove letter commands after checking availability of stop and transition to context |
| [Background list](../../../src/ui/background-task-list.tsx), [details](../../../src/ui/opentui-background-details.tsx) | J/K, S/F/A, in detail D/S/H/B; Tab bypasses a limited set of actions. Filter and stop all have separate processing branches | Add filter, stop all, delete history and restore cleaning to available actions, saving confirmations |
| [Panel Strip](../../../src/ui/sidebar-panel.tsx) | Three ways to change sections: 1/2/3, brackets and Ctrl+←/→; menu search is specially protected from interception of some keys | Replace local alternatives with section bar focus and arrows; do not intercept text editing |
| [General actions](../../../src/ui/opentui-dialog.tsx) and [input mastery](../../../src/ui/overlay-input.ts) | `DialogAction` handles the mouse itself; keyboard bypass is set by the parent. `useUiKeyboard` preserves the order of handlers, input owner is fixed before dispatch | Clearing labels is not a replacement for working with focus; preserve one-time execution and protection from passing the event to a new window |

The main reasons are local conventions of each window, different meanings of Tab and Ctrl+R, duplication of combinations in several lines, hiding actions when the window is reduced. The mere presence of the same combination in different isolated windows does not prove a conflict; real conflicts are checked using an input script rather than a string search.

<a name="целевое-поведение"></a>

## Target behavior

<a name="общая-навигация"></a>

### General navigation

1. Tab/Shift+Tab traverses visible accessible areas in reading order: subsections, search, list/content, actions. Empty and unavailable elements are skipped. Focus and selected row have different visible states.
2. In the subsection strip ←/→ change the selected subsection; select a line in the ↑/↓ list; in actions the arrows select the button. Enter performs the selected action. Space works for buttons and switches, but the field remains a space. Enter in a search may open the selected result, as it does now, if it is explicitly shown.
3. Esc first cancels editing or exits the subview, then returns to the previous level. Closing the form with changes retains the "Remain/Save/Discard" selection. Do not introduce a single forced close on top of the existing cancellation of operations.
4. Leave Ctrl+F to search in Settings; Leave `/` as a regular entry to the search for lists that support it, only outside the editable field. Search is also available via Tab. Ctrl+S is the only special combination for saving forms. Do not add new F-keys and letter mnemonics to replace those removed.
5. The fields retain native editing, selection, undo/redo, entering Russian letters and bracketed paste. The deleted combination should not cause the previous action or fail to the chat; the possible standard editor action is determined by the field itself.
6. F6/F7 in open corresponding views may still hide them as paired to an existing global transition. Ctrl+C preserves the current contextual semantics: stopping the main work from the chat, local cancellation where it is provided, and protection against group stopping in views.

<a name="решение-по-локальным-сочетаниям"></a>

### Solution by local combinations

Remove the handler and its hints in one change, only after implementing and checking the route in the right column. The table is a target solution, not a description of the current version.

| Where | What to remove | What to use after the change |
| --- | --- | --- |
| Settings and built-in forms | F2 as a double Ctrl+S; local Ctrl+T, M; Ctrl+R in connections | “Save” and Ctrl+S of the current form; “Appearance” in the list of sections, switch “Animations”, “Check connection” |
| Model selection | Ctrl+N, Ctrl+R | “Enter ID”, “Update directory”, “Settings” in the bypass actions; "Models / Profiles" in the available strip |
| Skills, standalone and Settings | Ctrl+O/N/E/R, Alt+1/2 | “Instructions”, “Create”, “Change”, “Update catalog”; “Library / Pin” through the subsection strip. Limitations of built-in and agent-only skills remain |
| History | F3, Ctrl+P, Ctrl+R, Ctrl+D | “View”, “Rename”, “Delete...”, “Continue” in the actions of the selected line; all accessible at low altitude |
| MCP | Ctrl+R; F2 in built-in version | “Check connection” and “Stop checking”, saving the checked result through an action or Ctrl + S; normal cancellation is preserved |
| Working copies | N, R | “Create a copy”, “Update list”, “Update diff”; unavailable changes explain the Plan/busy limitation |
| Assistants | J/K, S, C | Arrows; "Stop" and "Context" via normal bypass actions |
| Background tasks | J/K, S/F/A, D/H/B | Arrows; “Filter”, “Stop”, “Stop all...”, “Delete history...”, “Restore clearing”, “Send to background” in the main or additional list of actions |
| Sidebar Sections | 1/2/3, [ / ], Ctrl+←/→ | Tab to the "Menu/Context/Agents" bar, ←/→, then Tab to content. Ctrl+B and F7 are saved |
| Selecting permissions | Local F4 as an alternative to arrows | ↑/↓ and Enter in the selection window; F4 on the main page and in free composer continues to switch mode |

The existing confirmations Y/N, N/T/Esc, network A/F and assistant stop in the permission request remain: this is a separate confirmation scenario. Deleting history and mass stopping retain their own confirmation; Enter, which opened the request, cannot immediately confirm it. A separate combination cannot be replaced by automatic execution by selecting a line.

<a name="подсказки-и-размеры"></a>

### Tips and sizes

The names of the actions are “Instructions”, “Create”, “Rename”, without `Ctrl+O`, `^R` and similar prefixes. At the bottom there is one contextual line, for example “↑↓ selection · Tab actions · Enter open · Esc back.” In the edit field, show its action; if the form is unsaved, it shows available saving; Ctrl+S should be specified once, without F2. Errors and operation status are more important than reference.

For width and height, use existing layout helpers and `terminalLine`, but first select short content by priority, then crop. Don't try to fit the same long line by using unreadable abbreviations. The main page saves its useful tips.

Regular lists and actions are available at 120x40 and 80x24. At 60×15 and 32×10, minor operations can be removed into the named “Actions...” list, accessible from the keyboard; the order of the main actions remains recognizable. With an even smaller viewport, show the available compact screen/list, rather than leaving operations only to special keys. Resize saves the query, stable ID selection, draft, and actual focus. If the focused action disappears, focus goes to the available neighbor and does not trigger anything.

<a name="порядок-реализации"></a>

## Implementation procedure

<a name="1-зафиксировать-доступность-и-общий-контракт-фокуса"></a>

### 1. Record availability and overall focus contract

- Re-check the sources against the table, including signatures/messages, `useUiKeyboard`, native key bindings and forms opened from different points. For each combination to be deleted, record the action, accessibility condition and route without a mouse on a regular and compact screen.
- Clarify the contract between `OpenTuiDialog`, parent handlers and `EmbeddedSettingsPanel`: Settings owns external scopes and persistence; the subpanel reports internal available targets. Tab enters the content, bypasses its internal targets, and exits to the next area; Shift+Tab goes the other way. Do not create two independent handlers for one Tab.
- If necessary, extend the internal contract [settings-panel.ts](../../../src/ui/settings-panel.ts) and make a small general bypass mechanism next to `DialogAction`. Target list, keyboard handling, disabled, and visual highlighting should all use the same action model. Do not implement a new global keymap and do not transfer business operations to UI-helper.
- Fix the criteria: one key - one action of the original owner; changing the selection, hover and focus does not preserve the shape and does not call the model.

<a name="2-модели-навыки-и-история--сначала-устранить-зависимость-от-сочетаний"></a>

### 2. Models, Skills and History - Eliminate Combination Dependency First

- In models, add access to profiles, manual ID, updates and settings through a general bypass. Manual ID works when there is an error or incomplete catalog loading; the update preserves the selected ID and does not accept a late response from another profile.
- In skills, do the same set of actions in a separate window and inside Settings. Instructions are scrolled from the keyboard; creation/editing only prepares a draft, does not submit a request and does not change the assignment. On a narrow screen, actions do not disappear along with the right column.
- In the history, save the continuation, readonly view the full conversation, rename and confirm delete without F3/Ctrl combinations. Do not change the root/archive checks, the selection of the source project and the safety of the draft.
- After checking each window, remove the listed handlers and their signatures; update the corresponding user pages in the same step.

<a name="3-settings-и-остальные-меню"></a>

### 3. Settings and other menus

- Remove F2 in the entire chain of shell and nested forms, saving Ctrl+S only for the current form. Check branches `simpleFooter`, tiny/compact and dirty-close: the save button should work in the same place as the combination. Do not automatically save incomplete neighboring forms.
- Move local updates and checks to named actions; canceling the MCP check remains an available button and the existing cancellation method. Saving does not bypass connection, trust, permissions, or revision checks.
- Organize the actions of working copies, assistants, and background tasks in a table. "Stop all..." captures the previous set of tasks before confirming; changing the list/selection does not redirect the action. Save the difference between hiding a window, stopping a process, and deleting history.
- Add sidebar section strip focus before removing numeric and bracket alternatives. Coordinate transitions with the helper tree, menu, context and your own actions; the arrows in the tree continue to fold the branches.
- Windows of services, projects, extensions, updates, command messages and side responses should be checked for compliance with general rules and short hints. Do not delete their standard Enter/Esc/Tab and do not change the SDK extension handlers. In the permissions window, remove only the local F4 take.

<a name="4-очистка-подсказок-справка-и-проверка-законченного-сценария"></a>

### 4. Clear tooltips, help, and test the completed script

- Remove residual references to removed combinations from the actual UI, errors, placeholder and user instructions. Do not rewrite historical CHANGELOG, reports from previous releases and test results for the new interface.
- Run the general script: home → menu → models → skills → Settings → history → working copies → helpers/background → back to original draft. Perform all transitions without a mouse and deleted combinations; check the mouse and resize separately.
- Save real OpenTUI frames and show the owner a before/after comparison for models, skills, history and Settings. Frames of the generated layout do not replace rendering. If PNG are added, get them from native capture, and do not draw the interface again.

<a name="документация-в-составе-реализации"></a>

## Documentation included in the implementation

Update the help along with the behavior being changed, not in advance. This document and its reference in the table of contents document the plan; The current user help should still describe existing combinations.

| Material | What to change during implementation |
| --- | --- |
| [Hot keys](../../keybindings.md) | Main current table: separate global transitions, standard navigation and remaining Ctrl+F/Ctrl+S; remove local combinations from the table above, keep the confirmation section and terminal restrictions |
| [Interactive mode](../../interactive.md), [model selection](../../model-picker.md), [skills](../../skills.md), [history](../../sessions.md) | Describe the usual path to action, the work of Tab and a compact list of actions; update captions and related images/alts |
| [Topics](../../themes.md), [providers](../../providers.md), [MCP](../../mcp.md), [configuration](../../configuration.md) | Check search, animations, connection checking and saving; remove promises M, Ctrl+R and F2 where they are removed |
| [Working copies](../../worktrees.md), [helpers](../../subagents.md), [background tasks](../../background-tasks.md), [permissions](../../permissions.md) | Provide named actions and confirmations instead of local mnemonics; do not change the meaning of stop, permissions and deletion |
| [Panel](../../design/sidebar.md), [Settings and tools](../../architecture/settings-tools.md), [model selection](../../architecture/model-selection.md) | Record decisions made about focus/actions, inline placement, and input owner; when a separate solution page appears, add it to the [architectural table of contents](../../architecture.md) |
| [Compatibility](../../opentui-compatibility.md), [terminal matrix](../../opentui-terminal-matrix.md),[problem solving](../../troubleshooting.md) | Describe a fallback path through the menu where the terminal intercepts the combination; change inspection marks only based on actual results |
| [Inspection procedure](../testing.md), [participant materials](../README.md), [CHANGELOG / Unreleased](../../../CHANGELOG.md#unreleased) | Indicate a verified source, commands, platform restrictions, a link to real footage; note the intentional removal of local combinations and navigation through the menu |
| [README](../../../README.md), [contents](../../en/README.md) | Check the reader's itinerary and keep it brief; global combinations README are saved, there is no need to rewrite them for local cleaning |

Leave historical reports with their source/version. If the old frame is needed as confirmation of the previous state, do not replace it without explanation: add a new illustration to the current manual or a new report with the exact source. Maintain a general table of combinations in `keybindings.md`, and describe the action and provide a link to it on thematic pages.

<a name="проверки-и-критерии-приёмки"></a>

## Checks and acceptance criteria

For the current editing of only the plan, `bun run docs:check`, checking the text, paths to the sources and the route from README are enough. UI tests, build and native validation have not been validated here and are not needed to publish the plan.

When implementing, run affected files from existing groups first; don't execute the entire table after each step:

| Region | Existing checks for extension |
| --- | --- |
| Models, skills, history | `tests/unit/opentui-models.test.tsx`, `opentui-skills.test.tsx`, `opentui-sessions.test.tsx`; after changing the production history route - `tests/integration/session-resume.test.ts` |
| Settings and built-in panels | `tests/unit/settings-shell.test.tsx`, `opentui-settings.test.tsx`, `opentui-mcp.test.tsx`; `tests/integration/settings-tools-runtime.test.ts` for standalone/embedded, cancel, forms and draft |
| Panel focus, global keys, confirmations | `tests/unit/opentui-sidebar.test.tsx`, `opentui-navigation.test.tsx`, `opentui-permissions.test.tsx`, `opentui-tab-approvals.test.tsx`; `tests/integration/tui-agent-navigation.test.ts` |
| Working copies, assistants, background | `tests/unit/opentui-worktrees.test.tsx`, `opentui-subagents.test.tsx`, `opentui-background.test.tsx`; when affecting the production route - the corresponding existing integration-fixture |
| Extension and Input Boundaries | `tests/unit/opentui-ui-bindings.test.tsx`, `opentui-extension-interaction.test.tsx`, `opentui-clipboard.test.tsx`, `opentui-terminal-compatibility.test.tsx` according to actual influence |

We need behavioral assertions, not just the absence of lines with `Ctrl+…`:

- Each action from the table is performed without a mouse and a special combination; disabled/hidden action does not receive focus. At 120x40, 80x24, 60x15, 32x10 you can open, select an action and return; resize between modes does not lose selection/draft.
- Letters, numbers, brackets, spaces, Russian layout and multi-line insertion fall into the desired field. Cleared shortcuts do not call the old operation or open a global window behind the current one. Shift+Tab inside the window moves focus without changing Plan/Build.
- Enter/Space performs exactly one action; holding a key, late callback, changing tab, new confirmation or resize do not redirect the action to the new row/owner. Check the actual operation and the final state.
- Ctrl+S in chat still unlocks skills; it preserves only it in form. Ctrl+C, F4 on main, F6/F7/F8/F9, tabs, copy and paste preserve previously valid contexts. Network and file permissions remain required.
- Removing combinations does not remove undo checks, atomic storage/revision, archives, root, working copy conflicts, process ownership, and cleanup. The path to action changes, not its guarantees.

Asynchronous UI scripts wait for ready input, a visible element, or a final status with a limited deadline, without a fixed pause as proof of readiness. Reuse the project's native test renderer/fixtures; API new skill examples are not considered available in 0.5.12 without type checking.

After the completed modification of the sources: `bun run test:fast`, `bun run typecheck`, `bun run lint`, `bun run build`, `bun run docs:check` and the corresponding point UI/integration tests according to [, in the order of checks](../testing.md). Do not add expensive TUI-fixtures to the quick profile and do not duplicate the full script in installed/compiled smoke. Native validation is required before release or when changing the native runtime; for a specific OS bug, run the affected files on it and honestly flag untested platforms.

The implementation task is complete when local handlers from the table are removed, every previous action has a validated path through the menu on the regular and compact screen, global keys are preserved, tooltips are consistent with the focus, and help and real frames describe the same source.
