<a name="интерактивный-режим"></a>

# Interactive mode

[Documentation](en/README.md) · [Home](../README.md)

The interactive mode works like in regular agents: plain text is sent to the assistant, and short commands begin with `/`. Start typing `/` - a list with hints will appear; Tab or Enter complements the selected command.

| Team | What does |
| --- | --- |
| `/clear` | open the draft on the main page; the tab is created after sending, the current conversation is saved |
| `/compact` | compress the old history of the current conversation without a new agent response; the current request and pending tool calls are saved |
| `/import` | open [Transfer Center](migration.md) from main or conversation |
| `/resume` | find and continue a conversation from any project; works without a selected folder |
| `/cwd <путь>` | select the project on the main page (you can use the path to the file); without arguments - open a folder selection window |
| `/settings` | grouped settings with search: connection, design, permissions, LSP, MCP, Web, skills |
| `/model` | quickly change the model for the current session |
| `/effort` | select [depth of reasoning](model-picker.md#depth-of-reasoning) for active model |
| `/effort <уровень>`, `/effort auto` | apply the level immediately or return Auto |
| `/plan` | go to Plan to study the project and prepare a plan |
| `/build` | go to Build to make changes |
| `/permissions` | open the selection Manual / Accept edits / Dont ask / Bypass; `/permissions <ID>` selects mode |
| `/skills` | popup libraries: search, task selection, instructions and separate pinning |
| `/btw <вопрос>` | get a separate side answer |
| `/worktree` | open graphical working copy manager |
| `/mcp` | external tools center: servers, connection, permissions, trust and diagnostics |
| `/update` | check update and show action for [installation channel](installation.md#update) |
| `/exit` | close ChiselCode |

Commands `/home` and `/sessions` have been removed. Return to the main page via Ctrl+G, open the story via `/resume`.

<a name="главная-и-вкладки"></a>

## Home and tabs

In current sources, the main one can work without a project. `chisel --launcher` opens it explicitly; launching from a service folder without a task also does not select this folder as a project. From a regular terminal, `chisel` saves the current directory selection. At the bottom of the main page next to the project folder there is a compact button `/cwd`: it opens the same window with the path and folders as the `/cwd` command. The list is updated as you type, and the partial path shows matches. Recent projects are not displayed in the window; conversations are available via `/resume`. Enter in the list or click goes to the folder, the Open Folder action confirms the project. There is no separate folder selection block between the logo and the task field. The first Enter without a project opens the selection; after selecting, send the saved text with a separate Enter. [Staffs of the real OpenTUI](assets/folder-picker/README.md).

Without a project, the model, modes, global settings, skill library, updates and history viewing are available. Design commands, configuration, instructions, extensions, and model request are waiting for a valid folder to be selected. The “Project not selected” line at the bottom of the main page is different from the state of the selected folder without Git. In a narrow window, the version is hidden to leave room for the folder and `/cwd`.

Commands `/status` and `/doctor` have been removed from version 0.6.41. The model and connection are available in `/settings`, the project folder is at the bottom of the screen, service statuses are via F9. Successful service notifications are not shown on the main page. Command errors open in a separate scrollable window. Enter, Esc or Ctrl+C closes it and returns the input; after closing, the text under the field does not remain and the conversation tab is not created.

In `/mcp`, arrows and Enter select the server and actions, PgUp/PgDn scroll through long lists, Esc returns back. The addition offers URL, local command or advanced settings; the test and detected tools are shown before saving. The “Check connection” action checks the completed form. Permission categories are saved immediately; “Add, Trust and Connect” explicitly adds a verified server. Ctrl+C stops the current scan. For the server, status, protocol, tools, their individual rules, diagnostics, secure logging, and enable/disable are available. Project teams require separate trust with the exact command shown. [Manual MCP](mcp.md).

The `chisel` opens a start screen with a graphical Coder Mini logo and an input field immediately below it. The project folder and version are shown below. A small terminal uses a text signature. History is available through `/resume`, settings - through `/settings`, themes - in the “Appearance” → “Theme” section of the settings; from version 0.6.41 on a wide and high screen, transitions to the model, history and settings are available.

The first task sent creates a conversation tab; Until then, the tab row is hidden. The session is maintained during execution and after the request is completed. The “+” immediately after the tabs opens the start screen for the next task and does not create an empty tab. The start screen does not have its own tab. Ctrl+G returns to it. In the current sources, the active tab is highlighted with the bottom line; Each tab has its own closing "x". If there is not enough space, the active tab and neighboring ones are visible, and the < / > arrows allow you to get to the rest. In a conversation, the input field remains at the bottom.

On the home page and in chat, the field frame highlights the focus. After you enter text or add a photo, the “Message” heading changes to “Draft.” In the chat, the messages “You” and ChiselCode appear in one column. The wide panel puts Plan/Build mode, permissions, model and submission on one line. The model is shown separately in a narrow window. Clicking on its name opens the model selection. [Animations main](themes.md#animations-and-smoothness).

During operation, the button **Queue** and Enter add the following message. Click the line **Queue** above the field or Alt+Q to see the messages and options selected when sending. Arrows or click select an entry, Delete or **Clear** removes it before execution begins. Esc returns to draft.

The draft, input history, ribbon position and answers belong to their own tab. You can switch tabs while working. Deferred messages are completed in order in their conversation, and the active request must be completed before closing the tab. Ctrl+C from chat stops the request, queue, and related tasks of the current conversation.

“x” closes its tab, Ctrl+W closes the selected one. The saved session remains in history; opening it via `/resume` selects an already open tab or creates a new one. After closing the last tab, the start screen opens. Open tabs last until you exit the application. Unsent drafts are saved separately and restored after restart; saved conversations are available in history.

`/cwd <путь>` selects the project on the main page. Already open tabs save their folders and conversations.

Esc in folder selection cancels only the current opening and returns the editor without an error window. If the opening time has expired, the application reports this separately; a late response does not change the selected project.

<a name="фото-в-сообщениях"></a>

## Photos in messages

In chat, press **F10**. The button **Photo** is also available on the main page. Enter the file path and press Enter or select **From Buffer**. The relative path is calculated from the selected project. On the main page without a project, the current process folder is used. You can insert a screenshot directly into the message field via **Ctrl+V**, if the combination is passed ChiselCode and the system buffer is available. In SSH, attach the file along the path on the remote machine.

One message can contain up to four PNG, JPEG or WebP. The limits are 10 MiB and 20 megapixels per file, 20 MiB per message. The name and permission are visible above the input field. In the **Photo** window, press Tab to go to the list, Enter to view, Delete to delete. Enter in the message field sends a draft, including a photo without a signature. If your model does not support images, please select another model or remove the attachment. The draft is saved. [Configuring the gateway](custom-providers.md#photo-on-a-compatible-gateway).

In the message, Tab puts focus on the card, Enter opens the view. You can also click the name with your mouse. Arrows scroll through photos, Esc returns focus to the chat. Kitty Graphics and Sixel show pixel previews with available geometry. Text cards remain in other terminals. In a split-footer, the native story shows the first preview when placed above the editor, and the captions of all attachments. The full selection is available via Focus Feed. [Sessions and photo storage](sessions.md#attachments).

<a name="состояние-запроса"></a>

## Request Status

Above the input field “Requesting a model” shows the wait for the flow to start. After submitting the tool results, “Waiting to continue” appears. “I think” appears when API announces the beginning of a reasoning or sends a fragment of it. If API does not transmit these events, a pending status is visible before the first part of the response or call.

“Collecting a call” means that the provider has started to assemble a call to the tool. To execute, you need a fully valid call and the necessary permissions. “Writing a response” appears with the first fragment of the response. In the pinned line above the input, you can see the stage, the available purpose of the operation, and the time of the request. To confirm, open diff or read the command in a separate block. On a spacious screen it is located above the input field. After the decision, the previous focus and draft are returned. [Animations and frames](themes.md#animations-and-smoothness).

If the model does not transmit meaningful events for 60 seconds in a row, the current sources abort the attempt and can retry the request using the [retry policy](providers.md#repeating-a-request-to-the-model). Completed actions remain in history. Ctrl+C stops waiting early. [Solving problems with waiting](troubleshooting.md#long-wait-for-model-response).

<a name="дополнительные-команды"></a>

## Additional commands

Commands for built-in extensions are visible in regular tooltips already on the main page. Tab or Enter inserts the selected command; execution starts only when sending. An unknown command is not sent to the model. Names are case sensitive and arguments are passed literally, without executing shellcode.

Regular commands are executed in turn with the tasks of their tab, using the folder, mode, and permissions at the time of sending. Local operations do not need the API model key. Changes require the same permissions as agent actions. `/btw` receives a separate text response in parallel with the main work; its behavior is described below.

In the current source code, the entered expansion command, its progress and result remain outside the conversation feed. For commands without their own panel, the result or error opens in a separate window. Close it via **Enter** or **Esc**. Actions within a panel show the total in that panel. `/browser` switches the visibility of the [browser panel](browser.md) immediately, including during a request to the model.

<a name="боковая-панель"></a>

## Sidebar

In the current source code, there are no service buttons “Background”, “Agents”, LSP and “More” under the input. F7 opens agents, F8 — background tasks, F9 — service states; the same list is available through **Menu → Service status**. All combinations are collected in [hot keys](keybindings.md).

The ribbon starts immediately below the tabs and takes up the entire available width. The project name and path are available in the **Context** section. Open the sidebar using Ctrl+B. With a wide terminal, chat takes up the remaining space to the left of the panel. The selection is retained when switching open tabs. When restoring a session in a new tab, the panel is hidden by default. The main panel also opens upon request.

On the right there are three permanent tabs: **Menu**, **Context**, **Agents**. The selected section is highlighted in color and the `>` marks the keyboard focus. Tab reaches the "Menu/Context/Agents" bar, ←/→ select a section, the next Tab brings focus to the content. These keys continue to enter text in the message editor. `F7` opens agents. `Esc` returns focus to the chat, `Ctrl+B` toggles visibility, button `x` hides the panel.

**The** menu opens the existing History, Model, Appearance, Permissions, Connection, Skills, and MCP windows. Availability of items depends on connected capabilities. ↑/↓, Home/End and PgUp/PgDn select an item; the action is triggered by a click or corresponding command/hotkey. From version 0.6.41 Enter or Space opens the selected item. `/` or the search field filters actions by title, description, section and command. Numbers and brackets enter text in the search. Enter from the menu saves the draft; after Esc Enter again sends the text from the editor. Settings actions save the draft and return it to the panel after closing the window.

**Context** is divided into model, context window, session flow, project, Git changes and activity. The bar shows the filling of the current window; The assessment is marked `~`. The limit is taken from API or the exact ID catalog; the catalog is marked with a signature. With an unknown limit, there is no percentage, and the panel shows the field `context.contextWindow` for [manual setting](configuration.md#core-runtime-v2-options) in `.chiselrc`. ↑/↓, Home/End, PgUp/PgDn and the wheel scroll the contents. The position is maintained when switching panel tabs.

For a ChatGPT subscription, the window is calculated according to the [Codex catalog of the current account](architecture/chatgpt.md#model-context-window). In a restored conversation, the saved indicator is recalculated at the next request.

**Agents** show task tree, status and current step; the selected assistant has a separate action block at the bottom. Enter or “Open” shows the result, `S` or “Stop” stops the selected running assistant. Ctrl+C in the panel does not cancel the main task. More details: [assistants](subagents.md).

From 120 columns the panel is located next to the chat. With a width of 80–119 by Ctrl+B or F7 it opens on top of it on the right; in a narrower window it occupies the entire width. Tabs and actions are available even 24x8. The design uses the current OpenTUI theme and graphics.

<a name="контекст-и-расход"></a>

### Context and expense

The Context panel shows the selected model's window size, currently occupied tokens, percentage, and color fill bar. The calculation includes instructions, tool diagrams, and history that is actually sent to the model; After history compression, the padding decreases. `~` means estimate, and the "catalog" or "settings" of the window indicates the backup source of its size. If the size is unknown, the percentage is not shown.

“Session consumption” summarizes the input and output of all conversation requests taken into account. This amount may exceed the model window. "Input" enables cache reading and writing. The line "Cache · read... · write..." shows the known counters inside the input. `—` means no data, `0` means known zero.

The main agent's expense is updated after each model call that is accounted for, even before the tools are executed or a new call is made. The total includes accounted assistant tokens and [side issues](side-questions.md).

<a name="окно-настроек"></a>

## Settings window

`/model` and clicking on the model name under the input field opens a separate popup. The search works by name and exact ID; + marks the current model. ↑/↓, PgUp/PgDn and the wheel move the selection; Enter, Select, or click on a line to immediately apply the model and close the window. The wide terminal on the right shows IDs and context/response limits if the provider reports them.

Tab/Shift+Tab bypass subsections, search, list and actions. On the “Models / Profiles” ←/→ strip, change the subsection. Selecting a profile for now only changes the list: the connection is applied after selecting the model. “Enter ID” opens manual entry; “Update Catalog” rereads the models. Both actions are available via Tab, Arrows and Enter. Manual ID and already known model are available during loading and with error API. Esc from manual input returns a list; Esc in the list or clicking outside cancels the selection. “Settings” opens the connection to add a profile or key.

A quick selection refers to the next message in the current session. It persists with conversation; "+" and `/clear` inherit the active tab selection. In the current sources, the last explicitly selected profile and model are also restored to the new main after a restart, even if the conversation was not created. The reconstructed conversation uses its own model; opening the story does not change the remembered choice. An already sent request, including the queue, retains its model, profile and address API. The model name in the composer shows the next selection, even if the old query is still running. The draft and cursor position are saved. Explicit parameters CLI take precedence at startup. Connection settings are changed in `/settings`.

`/settings` opens a window with the groups “Connections”, “Appearance”, “Permissions”, “Extensions”, “Tools”. In the terminal from 100×26, the navigation is in a separate left panel with a divider; the selected section remains highlighted when working with the fields on the right. The smaller window first shows the directory, Enter opens the section, Esc returns to the directory. Settings save the current tab, message draft, and cursor. The actions are specific to the project selected when the window was opened.

Ctrl+F opens a local search by section and field names: “key/api”, “theme”, “lsp”, “code analysis”, “typescript”, “mcp”, “web”. Enter opens the found section or field. The search does not use model, network, keys or config values. Esc first clears the query, then returns from the field/section and closes the clear window. Tab / Shift+Tab switch focus areas; arrows and PgUp/PgDn select lines. In an open field, arrows belong to the native input, including cursor, selection, paste and undo. The selected item itself does not save or launch anything.

The “Connections” section opens a list of saved profiles. During a clean installation, it is empty: select “Add connection”, then service and new profile ID. The built-in service catalog does not create profiles itself. In the wide editor the list of profiles is always visible, in the narrow editor there is a switch. The Connections action on the bottom line opens the list from the keyboard and from the input field. Viewing does not change the conversation pattern; The "Use connection" action explicitly selects it for future messages.

Switches and value selections are saved immediately. The text is validated after a short delay; Enter, field exit, jump and close terminate the pending entry. API key is hidden by default. The eye button temporarily shows the input. The key is stored in the CredentialStore. There are no separate “Save”, “Apply” or mandatory Ctrl+S. “Saved · configuration required” means that additional settings or authorization are required. The network check is launched separately via “Check connection”.

If there is a write error, the window saves your entry and shows the reason. Correct the value or access to the file and repeat the exit from the field or the "Retry" action. The transition will not complete until the actual changes are written. Normal closing does not show the unsaved changes dialog. The arrows in the list of topics give a preview without recording; Enter or click on a topic to save it.

MCP and skills work inside Settings. MCP permission categories are saved immediately; adding a trusted server remains an explicit Add, Trust and Connect action because it issues trust and starts the connection. The incomplete addition form remains in memory until closed. Skill consolidation is effective immediately for the initial conversation; selecting for a task, creating and changing first completes the entries and closes Settings, then prepares a draft without submitting. The commands `/mcp` and `/skills` open separate windows. A connected server with skill support adds commands of the form `/github:review` to the general list. [Skills from MCP](skills.md#skills-from-mcp).

The interactive interface uses the same OpenTUI graphic design: the Coder Mini logo, rounded frames and a scroll slider. The Graphics switch has been removed in 0.6.34. The old value `ui.unicodeDecorations: false` is ignored; There is no separate ASCII design. You need a monospace font that supports Unicode.

In “Permissions”, the “Allow Bypass” switch immediately preserves the mode’s availability. After turning on, Bypass must be selected separately via `/permissions` or F4. More details: [permission modes](permissions.md).

The first run of `chisel` and the command `chisel setup` use the same window. After selecting a model for the new profile, the focus switches to “Use connection”. Enter confirms the use of the profile. [First setup steps](getting-started.md).

<a name="расширения-в-настройках"></a>

## Extensions in settings

Select "Extensions" in `/settings`. Search and filter help you find a package; pressing or Enter opens a card with description, status and named actions. Arrows and Enter select an action, Esc returns back. Technical information is disclosed separately. [Installation, trust and management of extensions](extensions.md#settings--extensions).

<a name="анализ-кода-lsp"></a>

## Code Analysis (LSP)

How to enable analysis, open the server card and read the results - in the [manual for LSP](lsp.md).

<a name="клавиши-и-прокрутка"></a>

## Keys and scrolling

Open **[Hotkeys](keybindings.md)**: tables for chat, tabs, ribbon, sidebar, assistants, background tasks and windows. The help takes into account the focus and individual combination values ​​in each window.

Regular tool calls are collected into expandable **“Agent Actions”**, `load_skill` loads are collected into separate **“Skills”**. States, commands, paths and saved results are available inside. Errors are visible in a closed block; diff, confirmations, helpers and background tasks remain separate. [Summaries and long output](agent-actions.md).

`CHISEL_ALT_SCREEN=0` or `CHISEL_NO_ALT_SCREEN=1` enables split-footer mode with native scrolling of completed posts above the editor. The default is alternate screen.

Different tabs work in parallel. Subsequent messages from the same tab are executed sequentially with the model, mode, and resolutions selected when sending. Confirmation awaits in its own tab, even if another one is open; the tab is marked `?`. Ctrl+Tab or Alt+←/→ allows you to switch directly from confirmation. Changing operations in a common workspace are synchronized; legacy edits require a new read of the file.

Settings are saved locally. The wizard hides the key input; the readiness of the key is visible in the connection settings without displaying the value. Do not publish raw messages from third party API without checking for secrets.

See also: [sessions](sessions.md), [skills](skills.md), [CLI](cli.md).

<a name="поиск-в-интернете-в-настройках"></a>

## Internet search in settings

Searching and opening public pages is set to “Allowed” by default and does not trigger an approval popup. “Ask” enables confirmation separately for the operation, “Deny” disables it. Saved explicit Ask/Deny are preserved; user/project deny and SSRF have priority in all modes, including Allow and Bypass.

In `/settings` → Web, you can enable/disable native Web, select Ask/Allow/Deny separately to search and open pages, and switch the Auto / Exa / Parallel / Brave mode. The default is **Auto**: Exa → Parallel, the saved Brave key adds it first. If the service is unavailable, it is replaced by the next allowed one, without manual selection. Exa and Parallel work without a separate API key; the key field appears when Brave is selected. Web settings are saved automatically; a write error leaves the input in the form. The status of the corporate network is shown: proxy, CA and mTLS without secrets. Safe browsing is always enabled, local addresses are blocked. [Configuring a corporate network](network.md).

In the first approval URL or the search query is shown in its entirety; for Auto, possible services and their endpoints are listed: **Y** allows once, **A** - search or exact domain for the current session, **N / Esc** rejects. The search grant does not allow opening of all found pages. During parallel readings, popups appear sequentially. The chat shows the service used, the number of results, title and final URL, large documents are available through artifact. Ctrl+C cancels the current request. [More](web.md).

<a name="профили-подключения"></a>

## Connection profiles

In `/settings` → “Connections” the saved profiles of all services are shown. “Add connection” opens a search for the service, including user manifests, then entering the ID of the new profile. The settings are saved automatically. Opening a profile only shows its settings; “Use connection” selects it for the initial conversation and makes it the default connection. The rest of the conversations keep their profiles. [Login, change account and manage connections](providers.md#manage-connections). The history with an unavailable provider is read, but a new request requires an available profile.

<a name="побочный-вопрос-btw"></a>

## Side question: /btw

`/btw <вопрос>` receives a separate response from the selected model while the main task continues to run. The Side Question window opens after submission. Esc or “Hide” hides the window without canceling; F6 or "Open" on a chat entry returns a response. "Stop Reply" only cancels the side request. Ctrl+C still stops the main task and its queue.

Tab and Shift+Tab move focus between text and window actions. “New question” opens a separate draft, “Copy” copies the received text. Confirmation of the main operation is temporarily given priority; the answer keeps coming. Changing tabs hides the window without redirecting the request.

Limited history at the time of submission is used. A side response does not execute the tools and is not automatically included in the main task's history. Saved replies are opened when you return to the conversation without asking again. There is one active side question per conversation; errors, cancellations and trimming are clearly marked. [Complete Guide: Window, Keyboard, Saving and Limitations](side-questions.md).

<a name="изолированные-рабочие-копии"></a>

## Isolated working copies

`/worktree` and the “Working Copies” item in the project menu open the manager. The main project is separate from the ChiselCode copies and other Git copies. You can create a copy of a saved commit, open it, select and move the result through normal permissions, close the tab, or safely delete the clean copy. UUID does not need to be entered manually.

Text `/worktree create/list/open/status/diff/apply/remove` are saved for automation; `/worktree origin` returns to the main project. Conflicts and changes in the result after viewing stop the transfer; Closing the tab saves the files. Full procedures and restrictions are in the [manual](worktrees.md).

Ctrl+W closes the tab, saving the folder. Ctrl+C stops the current operation and queue, saving the files. On a narrow terminal, the sidebar is hidden by default; the input field and confirmation remain available, the preview is scrolled with arrows and PgUp/PgDn. [Complete Guide: Creation, Transfer, Deletion and Limitations](worktrees.md).

<a name="помощники"></a>

## Assistants

In the chat, assistants are displayed with cards with the order, model, status and current step. **Open** shows task details; progress updates the same card. F7 opens the **Agents** section of the side panel; Enter shows progress, changes and results; The Stop action cancels the selected assistant. See [Assistant and task delegation](subagents.md).

<a name="фоновые-задачи"></a>

## Background tasks

**F8**, **Menu → Background Tasks** or `/tasks` opens a separate window of processes and saved output, including busy main. In it, Enter opens the details, the “Stop” action cancels the selected command; closing the window doesn't stop it. See [Background tasks](background-tasks.md).

Statuses of code analysis, background tasks and assistants: [Statuses and feature panels](interface-contributions.md).

Connecting prepared packages: [External extensions](extensions.md). For the author: [SDK and examples](extensions/README.md).

Themes of the built-in interface and extensions are selected in **Settings → Appearance → Theme**; Ctrl+T from chat opens the directory; Inside Settings, select Appearance. [Search, preview and cancel](themes.md).

Settings → Extensions combine built-in capabilities and local packages: [directory, installation, trust and parameters](extensions.md#settings--extensions).
