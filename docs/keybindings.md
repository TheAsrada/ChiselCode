<a name="горячие-клавиши"></a>

# Hotkeys

[Documentation](en/README.md) · [Interactive mode](interactive.md) · [Sessions](sessions.md)

The shortcuts depend on the focus: in the main chat, sidebar and open window, one key can perform different actions. The confirmation or settings window processes the input before the chat. Confirmation keys are indicated in Latin letters; explicitly listed Russian variants are also supported. Local menu actions are selected by name via Tab, arrows and Enter.

Quick jumps: [chat](#chat-and-input) [tabs](#conversation-tabs) [ribbon](#ribbon-actions-and-diff) [panel](#sidebar) [helpers and background](#helpers-and-background-tasks) [services](#service-states) · [windows](#settings-models-skills-and-sessions) · [confirmations](#confirmation-of-actions).

<a name="основные-сочетания"></a>

## Basic combinations

In current sources, the first Enter with a task without a project opens the folder selection and saves the text. In the selection window, Tab/Shift+Tab changes the area, arrows and PgUp/PgDn - the list line. Enter in the path field gives focus to the list; Enter on the line goes to the folder. The “Open Folder” action confirms the selection of the project; Esc/Ctrl+C cancels the operation of this window. Selecting a project does not submit the task. In archive viewing, Esc returns to the list without continuing the session.

These actions are available from the main chat and from the main chat when input is not occupied by another window. The F7/F8/F9 tooltip on the main page is plain text; There are no service buttons under the input.

| Keys | Action |
| --- | --- |
| **Enter** | Send message; while the agent is running - put the next message in the queue |
| **Alt+Q** | Open the queue of the current tab. In the list ↑/↓ select a message, Delete removes it before launching, Esc returns to the chat |
| **Shift+Enter** | Add a line to a message |
| **Shift+Tab** | Toggle **Plan / Build** for next message |
| **F4** | Toggle **Manual / Accept edits / Dont ask / Bypass** for next message; unavailable Bypass is skipped |
| **Ctrl+C** | Stop the main work, queue and tasks belonging to the current conversation; the remaining tabs continue to work |
| **Ctrl+S** | Open the skill library by saving a draft message |
| **Ctrl+,** | Open settings |
| **Ctrl+T** | Open Appearance → Theme in Settings |
| **Ctrl+B** | Show or hide the sidebar on the current screen |
| **F6** | Open a saved or current sub-response if there is one |
| **F7** | Open helper tree |
| **F8** | Open background tasks, including while the agent is running |
| **F9** | Open the status of services and extensions |
| **F10** | Open draft attachments and add photo |

To exit, send `/exit`. `Ctrl+C` in chat stops work, saving the conversation. In the assistant and background task view windows, `Ctrl+C` does not start group stop: select the Stop action.

In current sources, Ctrl+C is also recognized in Russian and other non-Latin keyboards if the terminal transmits the key's base code via the Kitty protocol. The usual terminal Ctrl+C works as before; Ctrl+Shift+C remains the copy shortcut. [If the stop does not work](troubleshooting.md#ctrlc-doesnt-stop-the-request).

<a name="чат-и-ввод"></a>

## Chat and input

| Keys | Action |
| --- | --- |
| **Ctrl+P / Ctrl+N** | Previous/next message sent; return from history restores draft |
| **↑ / ↓** | Message history if the cursor is on the first/last line of input; inside multiline text - cursor movement |
| **Ctrl+V**, **Ctrl+Shift+V**, **Shift+Insert** | Insert text into the selected field. The graphical contents of the system buffer are attached to the main message |
| **Ctrl+Shift+C**, **Ctrl+Insert** | Copy selected chat or input text |
| **↑ / ↓** with open slash tips | Select a team; these keys temporarily control tooltips instead of history |
| **Tab** with open slash tips | Complete the selected command |
| **Enter** with incomplete slash command | Complete the selected command; after entering the arguments, entering again sends it |
| **Esc** with open slash hints | Hide tooltips |

A multi-line insert by itself does not send a message. Selecting tape text with the mouse copies it; right-clicking a selection copies and deselects it, and without selecting it pastes the text. The open window retains its own insertion field. For more information about typing and scrolling, see [interactive mode](interactive.md#keys-and-scrolling).

In the **Photo** Tab window switches the path and attachments, Enter opens the selected photo, Delete removes it from the draft. When viewing photos, use ← / → and Esc. [Attachments](interactive.md#photos-in-messages).

<a name="редактирование-сообщения"></a>

### Editing a message

| Keys | Action in the input field |
| --- | --- |
| **← / →**, **Backspace / Delete** | Moving the cursor and deleting characters |
| **Shift+← / Shift+→** | Select text |
| **Ctrl+← / Ctrl+→** | Go to word back/forward |
| **Ctrl+A / Ctrl+E** | Go to the beginning/end of the current line |
| **Ctrl+Backspace / Ctrl+Delete** | Delete word back/forward |
| **Ctrl+U / Ctrl+K** | Delete text from cursor to start/end of line |
| **Ctrl+- / Ctrl+.** | Undo/redo editing |

Interface shortcuts take precedence over standard editor shortcuts: Ctrl+B controls the panel, Ctrl+D controls the diff, Ctrl+W controls the tab. Terminals that send the **Cmd/Super** modifier also have Cmd+C/V for buffer, Cmd+A for selecting all text, and Cmd+Z / Cmd+Shift+Z for undo/redo.

<a name="вкладки-разговоров"></a>

## Conversation tabs

| Keys | Action |
| --- | --- |
| **Alt+N** or **Ctrl+Shift+N** | Open the start screen for a new task; the tab is created when sending a message |
| **Alt+← / Alt+→** | Previous/next open tab |
| **Ctrl+Shift+Tab / Ctrl+Tab** | Previous/next open tab |
| **Ctrl+G** | Return to start screen |
| **Ctrl+W** | Close the current tab; saved history remains accessible |
| **Esc** in the free chat field | Return to the start screen; if a view is open or the focus is in a panel, exit it first |

Switching tabs is also available when confirmation is pending: the response remains linked to the original tab. A new tab and going to the main page save already submitted tasks. Closing a tab means stopping its operation; individual side operations may require preliminary termination or stopping. [History and continuation of conversations](sessions.md).

<a name="лента-действия-и-diff"></a>

## Ribbon, actions and diff

| Keys | Where and what they do |
| --- | --- |
| **Tab** | From the input, go to the feed, then to the sidebar, if visible, and back; There is no ribbon on the main page |
| **Tab / Shift+Tab**, **↑ / ↓** | When focused in the feed, select a summary, output, result page, or side response entry |
| **Enter / Space** | Expand or collapse the selected summary/output, go to the selected page; open selected side response entry |
| **PgUp / PgDn** | Scroll history; when the window border is reached, show earlier or later entries |
| **End** | Go to latest posts |
| **Ctrl+D** | Expand or collapse the last diff |
| **Esc** | Close diff view or return focus from the feed to the input |

The mouse wheel works in the feed and previews. Details of the reports are revealed within the chat; the full result is read by pages without a new model query. [Agent actions and skills](agent-actions.md).

<a name="боковая-панель"></a>

## Sidebar

The keys in this section operate when the panel is in focus. In the message field and search menu, numbers and brackets continue to enter text.

| Keys | Action |
| --- | --- |
| **Tab / Shift+Tab**, then **← / →** on the section strip | Select “Menu” / “Context” / “Agents” |
| **↑ / ↓**, **Home / End**, **PgUp / PgDn** | Select a menu item or scroll through the contents of the current section |
| **Enter / Space** in “Menu” | Open selected item |
| **/** in “Menu” | Search for an action by name, description, section or command |
| **Tab / Shift+Tab** | Bypass search, content, actions and section bar |
| **Esc** | Return to chat |

Enter opens the selected menu item and saves the draft. In search, Esc completes input and clears a non-empty query; the next Esc returns to the chat. In the design, select the Animations action to toggle the smoothness. [Panel device](interactive.md#sidebar).

<a name="помощники-и-фоновые-задачи"></a>

## Helpers and background tasks

<a name="помощники"></a>

### Assistants

Open the tree via **F7**; details of the selected assistant - via Enter.

| Keys | Where and what they do |
| --- | --- |
| **↑ / ↓**, **Home / End**, **PgUp / PgDn** | Select a helper in the tree; arrow and page keys scroll through open details |
| **← / →** | In a tree, collapse/expand branches; on the detail section strip, toggle work progress, changes, and total; select a button in actions |
| **Tab / Shift+Tab** | Select action or return to content |
| **Enter** | Open the selected assistant or perform the selected action |
| **Tab**, then arrows and **Enter / Space** | Select “Stop”, “Context” or another available action |
| **Esc** | Return from details to tree or from tree to chat |
| **F7** in wood | Return to chat |

[Orders, changes and stop of assistants](subagents.md).

<a name="фоновые-задачи"></a>

### Background tasks

Open the list via **F8**, `/tasks` or “Menu → Background tasks”.

| Keys | Where and what they do |
| --- | --- |
| **↑ / ↓**, **Home / End**, **PgUp / PgDn** | Select a task from the list; in detail, arrows and page keys scroll the output |
| **Enter** | Open a task or perform a selected action |
| **Tab / Shift+Tab** | Select action |
| **Tab**, then arrows and **Enter / Space** | Select Stop, Filter, or another named action |
| **/** | Search the list by name or command; in detail - look in the output |
| **"Stop everything..."**, then **Enter** | Confirm stopping the captured set of active tasks in the current conversation; Esc cancels |
| **← / →** on the detail section strip | Toggle "Output / Details / Total" |
| **Shift+← / Shift+→** in detail | Scroll long lines horizontally |
| **Actions → “Set to background” / “Restore cleaning”** | Send the foreground command to the background or check for clearing if the action is available |
| **Esc** | Exit search or browsing to previous screen |

Search is also available via Tab; letters and spaces remain the text of the field. Deleting and restoring history are selected through the available window actions. [Output, history and process control](background-tasks.md).

<a name="состояния-сервисов"></a>

## Service states

**F9** or **Menu → Service status** opens a list of LSP statuses, background tasks, helpers and extensions. ↑/↓ select a line, Enter or click opens its details, Esc closes the list. Ctrl+C inside the window does not cancel the main work. Open confirmation or other dialogue does not allow F8/F9 to chat.

<a name="настройки-модели-навыки-и-сессии"></a>

## Settings, models, skills and sessions

The command message window on the main page is closed by Enter, Esc, Ctrl+C or the “Close” button. ↑/↓ and PgUp/PgDn scroll through the long result, Home/End go to the beginning/end. Typing and pasting do not go into the message field outside this window.

General window rule: **Esc** returns one level back or closes the window, **Tab / Shift+Tab** switches available areas or actions. Specific exceptions are listed below.

| Window | Management | Action |
| --- | --- | --- |
| All menu | **Tab / Shift+Tab** | Bypass subsections, search, content and actions; empty and unavailable actions are skipped |
| Subsection strip | **← / →** | Change subsection without performing an operation |
| List | **↑ / ↓**, **Home / End**, **PgUp / PgDn** | Select a line or scroll content; in the Home/End field belong to the editor |
| Actions | Arrows, **Enter / Space** | Select and perform a named action. Small screen can display one selected button |
| Settings | **Ctrl+F** | Find a section or field; inside the contents of LSP - find the server |
| Settings | Autosave | The selection is saved immediately; text - after validation, Enter or exit the field. In case of error, the input is saved |
| Connections | **Enter** | Open the selected item, confirm a field or execute the highlighted button. After setting up a new profile, "Use connection" is highlighted |
| Field API key | **Tab** then **Enter / Space** | Select the button with the eye and show or hide the key. Shift+Tab returns focus to the field |
| Code analysis LSP | **Enter**, **Space**, **Esc** | Open card, change switch, return; a valid manual form is saved automatically |
| Extensions | **Enter / Space**, **Esc**, **/** | Open card or action, return, go to catalog search |
| Registration | **/**, actions | Find a topic; Enter or click saves topic, arrows give preview; "Animations" |
| Models | “Models / Profiles” strip, actions | “Select”, “Enter ID”, “Update directory”, “Settings” |
| Folder selection | Path field, list, actions | Automatic path completion; Enter goes to a list or folder, “Open folder” selects a project, “More folders” reads the next portion |
| Skills, separately and in Settings | Library/Pinning bar, actions | “Apply to task” / “Pin”, “Instructions”, “Create”, “Edit”, “Update directory” |
| History | Selected Row Actions | “Continue”, “View”, “Rename”, “Delete...”; Y/H confirm deletion, another key cancels |
| MCP | Named Actions | “Check connection”, “Stop checking”, “Add, trust and connect”; permissions are saved immediately |
| MCP | **Esc / Ctrl+C** | Cancel check; Esc also returns to the previous screen |
| Side answer | **F6 / Esc**, **Tab**, **Enter** | Hide the window or select an action, including Stop Reply |
| Permissions | **↑ / ↓**, **Enter** | Select mode; "Settings" is accessible via Tab and Enter |

F2, F3, local Ctrl+N/O/E/R/P/D, Alt+1/2 and letter menu control commands have been removed. The global chat shortcuts and confirmation keys below are retained. In fields, a cleared combination can perform a standard editor action.

Typing text into the search field filters the list. When searching in history, Esc first clears the line, repeated Esc closes the window. Skill change is available for custom skills; selecting from a library does not itself send a message. More details: [skills](skills.md), [models](providers.md), [sessions](sessions.md), [permissions](permissions.md), [side questions](side-questions.md).

In the window [`/effort`](model-picker.md#depth-of-reasoning) ↑/↓ changes the selection, Enter applies the level, Esc returns to the draft.

<a name="подтверждение-действий"></a>

## Confirmation of actions

| Keys | Action |
| --- | --- |
| **Y** or **Н** | Allow one action |
| **N**, **Т**, or **Esc** | Refuse |
| **A** or **Ф** in a network approval prompt | Allow searches or the specified domain for the current session if this option is offered |
| **S** when confirming the assistant tool | Stop this helper if action is available |
| **↑ / ↓**, **PgUp / PgDn**, **Home / End** | Scroll command, diff or other preview content |

F4 inside confirmation does not toggle permission mode. The selected mode and language of the skill do not cancel confirmations of individual operations. [Permission Rules](permissions.md).

<a name="действия-интерфейса-расширений"></a>

## Extension Interface Actions

Starting from 0.6.33 **Alt+U** opens UI mod buttons in a separate list. Starting with 0.6.38, the list includes fields, selection, clickable areas, and collapsing panels. ↑/↓ and Tab select an element, Enter performs an action or gives focus to a field.

In the form, **Tab / Shift+Tab** moves between elements, **Enter** confirms a field or selection, **Esc** returns to chat. The extension's own combinations operate in its area; regular letters do not intercept typing in another field. Ctrl+C, tab management, settings and confirmations retain priority. [Creating and enabling a UI mod](ui-mods.md).

<a name="если-сочетание-не-срабатывает"></a>

## If the combination doesn't work

The terminal or window manager can intercept **Shift+Enter**, **Ctrl+Tab**, **Ctrl+Shift+Tab**, **Ctrl+Shift+N** or **Ctrl+,**. First check the focus and open windows. Then use the mouse or commands: `/settings`, `/skills`, `/clear`, `/resume`, `/permissions`. Tabs can also be switched via Alt+←/→. For a multi-line message, you can insert already prepared text.

In a split-footer (`CHISEL_NO_ALT_SCREEN=1` or `CHISEL_ALT_SCREEN=0`), the completed story is in the native scrolling terminal. Tab opens the interactive feed in the OpenTUI area; Terminal and Ribbon scrolling controls different areas.

In 0.6.34 the Graphics switch has been removed. Ctrl+G in the design no longer changes the view; in chat, Ctrl+G still opens the main one. [Interface settings](configuration.md#interface-options).
