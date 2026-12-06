<a name="история-изменений"></a>

# History of changes

Notable changes to ChiselCode are listed here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [semantic versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

- In OpenTUI, standard and UI extension updates apply in the open workspace after exact-digest review. Enabling a standard extension also makes its commands and palettes available in the same process. [Package management](docs/extensions.md#enable-disable-and-delete)

- English is now the default language for the README and documentation. The [documentation index](docs/README.md) links to the English and Russian guides.

- [Configuring the connection](docs/getting-started.md) leads from choosing a service to the required fields and model. The buttons are framed, Enter performs the action with focus, and once configured, focus moves to “Use connection.” The button with an eye temporarily shows the entered API key.

- Removed thin stripes on the Coder Mini logo on the main page. The overflow of letters and thematic background are preserved. [Themes and animations](docs/themes.md#animations-and-smoothness).

- The built-in `extension-creator` comes with examples of single-file and modular extensions, import paths, and file transfers in the `create_extension`. [Package structure](skills/bundled/extension-creator/references/package-layout.md).

- Settings shows the reason for failure to activate the UI extension and the path to update with the new trust. `create_extension` explains what remains to be checked after passive installation, and `extension-creator` contains a working example of a button, event, and cleanup. [Diagnostics of UI packages](docs/extensions/testing.md#activation-error-in-opentui).

- `web_search` filters accept domains in Unicode and Punycode. If there is no saved result for `tool-result://`, `read_tool_result` offers to check the exact URI. [Search and read pages](docs/web.md#what-the-agent-and-chat-see).

- The chat takes up the entire available width on the left. Actions are collapsed, the status is pinned above the input, and the sidebar opens with Ctrl+B. Chat shortcuts are listed in the help. Alt+Q opens the tab queue, Delete clears the selected message before running. [Interactive mode](docs/interactive.md) · [Hot keys](docs/keybindings.md).

- On the main page, there is a glare across the Coder Mini logo, sparks radiate from the letters, and each built-in theme has its own effect in the background. On the main page and in the chat, the input field with a common action panel has been updated. [Themes and animations](docs/themes.md#animations-and-smoothness) · [Interactive mode](docs/interactive.md#home-and-tabs).

- [Scratch Workspace](docs/scratch-workspace.md) saves and runs temporary scripts even when the open project folder contains ChiselCode Home.

- Extension commands and interface buttons show results and errors in their panels or a separate window. `/browser` immediately opens a panel on the right in a wide terminal, and the Chromium installation and opening pages show progress and errors within the panel. [Extension commands](docs/interactive.md#additional-commands) · [Browser](docs/browser.md).

- If there is a temporary failure, ChiselCode repeats the request to the model in the same turn, including through the ChatGPT subscription. Up to two repetitions count `Retry-After`. The results of the tools are saved and the text of the aborted attempt is discarded. [Repeat request to model](docs/providers.md#repeating-a-request-to-the-model).

- In terminal chat you can attach PNG, JPEG and WebP from a file or system buffer. Drafts and History save photos, and Kitty Graphics and Sixel show previews in messages. [Photo in messages](docs/interactive.md#photos-in-messages).

- An explicitly called local skill can read its help files in the current request. YAML header takes into account comments and rejects incorrect call settings. The library shows all the correct skills, and the model gets a compact list and search `search_skills`. [Skills](docs/skills.md).

- The skills of connected MCP servers appear in the shared library and in command tooltips. Calling `/сервер:навык` loads the verified `SKILL.md`, and help files are downloaded upon request. [Skills from MCP](docs/skills.md#skills-from-mcp).

## [0.6.59] - 2026-11-27

- GPT‑6.2 Sol, Astra and known `gpt-latest` aliases automatically receive the [adapted system prompt](docs/architecture/system-prompt.md). The profile clarifies the requirements for completing and checking the task, working with the code, and the final answer. For other models, the same universal text is used.

- Added built-in [Transfer Center](docs/migration.md) on the first launch and through `/import`. From Claude Code, Codex CLI and OpenCode you can transfer history, user instructions, skills, MCP servers and API keys. In Smooth mode, the window shows a five-second wave of particles with a percentage in the center.

- Added built-in [Browser](docs/browser.md) for frontend QA on Linux x64: OpenTUI panel, form steps, viewport, diagnostics and private snapshots of the local application. Chromium is installed by explicit action.

- The [ChatGPT subscription adapter](docs/architecture/chatgpt.md) sends the GPT‑6.2 system prompt as the first `developer` message so the service can cache it between steps.

## [0.6.58] - 2026-11-25

- [Welcome to the first launch](docs/themes.md#animations-and-smoothness) shows a Coder Mini splash screen lasting about 3.2 seconds. When "Press any key" appears, the particles continue to move until a key is pressed. After clicking, “Connections” opens. In reduced motion mode, the greeting immediately shows a static logo and a tooltip.

## [0.6.57] - 2026-11-24

- The first interactive launch shows ['s ChiselCode intro and opens "Connections"](docs/getting-started.md). You can set up your profile now or later. CLI offers ID, saves completed steps and opens the first task entry after activation. The color flows through the strokes of the Coder Mini, and particles radiate from the letters. Esc skips the intro, and `ui.motion = "reduced"` immediately shows the form.
- Added standard black and white theme [Monochrome](docs/themes.md). The explicitly selected theme is retained when updating.

- SDK v1 supports [one-time and interval automation](docs/extensions/automations.md) for built-in extensions and standard packages. The OpenTUI card shows the next run, pause and last result.
- [Extension Manager](docs/extensions.md) confirms the working version after activation and returns it on update failure if compatibility and precise trust are in effect. Shutting down removes activation contributions and cancels its pending and background operations, preserving settings, secrets and history.

- `run_shell` returns `INVALID_TOOL_INPUT` with reason if the directory [`cwd`](docs/background-tasks.md) is not on disk or the path points to a file. After such a refusal, you can run the command with the correct path in the same conversation.

- On Linux, `run_shell` releases the project after the entire command tree has completed, including if `npm test` waited for a child in a separate session. The command exit code is retained regardless of clear confirmation.

- In [session consumption](docs/interactive.md#context-and-expense) the input includes all tokens, including the Anthropic cache. Cache reads and writes are shown separately, and the flow rate is updated after each model call until the tool is run.

- Fixed [chatGPT](docs/architecture/chatgpt.md#model-context-window) subscription context window. Model selection, sidebar and request budget use the work window from the current account's Codex directory. If there is no data, the limit of the OpenAI API model of the same name is not substituted.

## [0.6.56] - 2026-11-23

- The [working copy manager](docs/worktrees.md) loads the list and comparison at agent request time. Esc closes the window and cancels the pending Git checkout. The agent continues to work.

- In OpenTUI, extensions can declare [their Settings](docs/extensions/settings.md#section-in-the-main-opentui-menu) section in manifest. General navigation and search shows sections for available packages, LSP, subagents and background tasks. Shutting down closes the page and blocks new calls to the extension. The settings remain saved and the package can be re-enabled from **Extensions**. The card indicates if the standard package requires a restart.

- On a clean run [code analysis LSP](docs/lsp.md) is disabled. The switch in the settings saves the selection. When Off, servers are stopped and LSP tools are excluded from model queries. Saved Auto and Custom strategies remain in effect.

- Reworked [query string](docs/interactive.md#request-status). Waiting, Reasoning, Call Assembly, Tool Running, and Streaming Response have different animations. For ChatGPT and Anthropic, “I think” appears at the start of reasoning, even when the text has not yet arrived.
- Added [Scratch Workspace](docs/scratch-workspace.md) for temporary files and runs of Python, JavaScript and other available runtimes. The folder belongs to the project and conversation, is retained when resumed, and is purged upon request or when the retention period expires.
- Help for LSP is collected in one manual. In the table of contents there is a link to the documentation of the published CLI, and in the SDK quick start there is a link to an archive with extension types.

## [0.6.55] - 2026-11-22

- Added [`/effort`](docs/model-picker.md#depth-of-reasoning) command to select the reasoning depth of the active model. The level is stored in the conversation by profile and model, is valid for all request rounds, and is fixed for messages in the queue. Auto leaves the choice to API. ChatGPT takes levels from the account directory, and custom gateways declare support in `provider.json`. Without confirmed levels, the window shows the reason, the request is sent without the effort field.
- Fixed live eval: runner explicitly allows shell checks in temporary fixtures; stopping at instrument confirmation is counted as an infrastructure failure. Added regression test via real provider driver and shell executor.
- The general system prompt for all models has been reworked: saving other people's changes, explicit assignment boundaries and instructions priorities, checking the actual result and responding in the user's language have been added. There are no separate model versions.
- Skill and shell instructions are sent only when a tool is available. Assistants receive a catalog and regular reading of skills without installation or write rights. The environment is separated into a screened JSON image; Git state is not considered always up-to-date.
- Added eval scenarios for explaining without edits, requesting implementation in Plan and saving someone else's file with instructions in the source code. The reports record the mode and hash of the common prompt basis for comparing versions.
- Added working Refined Composer example. `extension-creator` shows the exact layout of the border, padding and `native`. If the composition fails, OpenTUI indicates the contribution, section and problem fields of SDK, while maintaining the standard interface.
- The recursive `grep`, `glob` and `list_dir` continue traversal if the detected subdirectory has disappeared. Access errors and the absence of an explicitly requested directory remain visible.
- ChatGPT helpers are launched through the driver of the selected subscription profile. For an individual order, you can specify the exact model ID via `/agent readonly --model ID`, `/agent coding --model ID`, or the `model` parameter of the launch tools. SDK v1 announces the `subagents.modelOverride` feature.
- In `/model` and ChatGPT settings, the selected account directory with the Codex protocol version is loaded. An incorrect entry no longer hides other models, and if the catalog is empty, the reason is shown.

## [0.6.54] - 2026-11-13

- On Linux, the usual `run_shell` releases the project after the confirmed completion of commands with GNU `timeout`. The stop spans groups in a team session. If completion is not confirmed, the tools return `BACKGROUND_RECOVERY_REQUIRED` with the original task ID and the lock is retained.

- The original Coder Mini logo on the main page is drawn using OpenTUI graphics. In Sixel or Kitty terminals, strokes are drawn pixel by pixel, which eliminates stripes and light spots from half-block glyphs.

- The shared `ProcessLog` has been moved from the background service to the process layer. Background tasks and HostSandboxExecutor use the same module for capturing, cleaning and reading output; behavior and public contracts are preserved.

## [0.6.53] - 2026-11-11

- `run_shell` distinguishes between non-zero output, observed signal, timeout, cancel, output limit and capture failure. The unknown exit code remains `null`; the conditional code is not calculated based on the signal number.
- Upon timeout and cancellation, the available cleared output is retained. A short summary of the reason, code, signal, measured wait, specified limit and cleanup remains visible to the model after transferring the log to artifact. Transferring a full captured log is different from an incomplete capture.
- Foreground and standby HostSandboxExecutor use the same ManagedOutcome transformation. A confirmed outcome is not replaced by a late cancellation or formatting hook; cancellation status, permissions, cleanup and security locks are preserved. The result contract and SDK are compatible with legacy sessions.

## [0.6.52] - 2026-11-10

- For Linux x64 with glibc, RPM for Fedora, pacman package for Arch, portable archive and `install.sh` have been added. All four formats, including the former DEB, use the same binary and a set of built-in skills. The script checks the SHA-256 archive and switches the user `chisel` atomically.
- `chisel update` and `/update` use the same plan for the installed copy channel. Added Homebrew and AUR recipes with an attached archive. npm and Bun install CLI from the previous archive with SDK.
- Release approval requires verification of installation, updating and removal of Linux packages on the exact SHA. Release checks the exact names, sizes and SHA-256 files in the draft before publishing.

- Fixed Ctrl+C in terminals with the Kitty protocol for Russian and other non-Latin layouts: stop takes into account the base code of the C key. Cancel the current tab and its queue, owners of open windows and separate copying via Ctrl+Shift+C are preserved.

- Fixed loss of completed results of a parallel batch when waiting for confirmation: all results are saved until the pause by original ID. Resume executes only incomplete calls, does not add duplicates, and returns the results to the provider in the order of the original packet.

- Navigation of projects and history, discovery of models, Settings adapters, subscriptions and terminal composer, connection status, reading the results of working copies, shell-policy and background task log, cache of LSP documents are separated. Owners of permissions, generations, processes, locks and cleanup are preserved; the interface and data formats have not changed.

- Connection help has been verified with `/settings`: logging into ChatGPT and changing your account describes the auto-saving of parameters and a separate selection through “Use connection”. Updated related guides for Settings, Themes, Web, Skills, and Extensions.

- The seams inside the large logo on the main logo in Linux terminals have been removed: solid blocks are filled with the background of the cells, the joints of half-blocks maintain continuity. The shape, colors, centering and compact signature are preserved.

## [0.6.51] - 2026-11-09

- The model request fails with error `timeout` if the content flow has not started or has been interrupted for 60 seconds. In the terminal, waiting for a response, model reasoning, call preparation, and tool execution are shown separately. Completed actions are saved in the conversation.
- Preparation timeout LSP reports loading and allows the analysis to be repeated without a manual restart. If the process did end, the menu shows the reason and action for restarting.
- The command error summary shows the exception string, for example `HTTP Error 403`, even if the long traceback is output as a separate output.

- Settings are saved automatically: the sequential queue completes valid input before moving on and closing, saves new edits on delayed responses, and retains input on errors. Removed separate saving/applying and the need for Ctrl+S; login, checkout, install, trust, and delete remain explicit actions.
- A clean install and deleting the last profile shows "No connections". The provider directory is no longer passed off as user profiles. Viewing a profile does not change the conversation pattern; the connection is selected explicitly. Saved parameters without a key are marked as requiring configuration, baseline is updated after switching the profile.

- Added standard ChatGPT extension: login by code, separate account profiles, automatic token renewal, model catalog and Responses stream with tools. The context panel displays the remaining subscription limits and reset time.
- The “Connections” section combines the profiles of all services: creating an account, name, switching with the end of recording, disabling a subscription and confirmed deletion of a profile. SDK v1 is supplemented with readonly projection of the selected model and visibility of UI contributions.

## [0.6.50] - 2026-11-04

- The last explicitly selected profile and model are saved between runs, including before the first conversation. The CLI parameters and the restored conversation model retain priority; The default connection keys and values ​​are not changed by quick selection.
- The `/cwd` window has been simplified: path field, folder list and separate open and cancel actions. Removed recent projects, re-paths and sidebar explanation. Folders are updated as you type, partial paths show matches; reading occurs in chunks with cancellation of outdated queries and limited cache. Completed `/cwd` no longer remains in draft after restart.

- Fixed restoration of project busyness after an interrupted command: confirmed completion of processes is saved regardless of the application and is used after a restart. Normal and background commands are not re-run; Without confirmation, the security lock remains. The interface and set of commands have not changed.

## [0.6.49] - 2026-11-03

- Built-in menus have moved to Tab/Shift+Tab, arrows and named actions. Models, skills, history, Settings/MCP, working copies, helpers and background are available without local mnemonics; The compact line preserves access to operations on the small screen.
- Removed F2, F3 and local combinations of update, manual ID, instructions, rename, delete and task management. Ctrl+F search Settings and Ctrl+S current form are saved. The sidebar strip is selected via Tab and ←/→. The global chat and confirmation keys have not changed.
- Preserved previous permissions, root/revision checks, atomic write, undo and cleanup. Added native size checks 120×40–32×10 and OpenTUI frames before/after; Help has been updated.

- Each code push in main automatically runs the entire source set on Linux and native checks of the three OSes. JUnit checks all test files; Release requires successful mandatory jobs and steps on the exact source, commits the builds to this SHA and repeats the check before publishing. Native clipboard is additionally tested on Windows/macOS.
- Fixed general processing of tool arguments: optional `null` and single-digit string numbers/booleans are cast by JSON Schema before standard validation and permissions. Commands, paths, file contents and UUID are not replaced; information about the corrected fields is saved in the result.
- Protection against identical failed calls now covers invalid arguments and unknown tools. After a warning, the model can correct the call; repeated looping is stopped and the results are saved. Eight consecutive steps with only errors also stops the request, even if the agent changes tools and arguments.
- A blank response after tools is no longer considered task completion based on the agent's previous comment. The instructions for starting local work and the real names of file tools in shell prompts have been clarified.
- Testing through a real OneKey API revealed an ambiguous Git message: `git_status` and `git_diff` in the non-repository folder now return an explicit no-Git state, preserving normal file handling. Corrupt metadata remains an error; commit without a repository is rejected. In the shell scheme, the working folder has been clarified when selecting worktree.
- In a folder without Git, the model no longer receives local Git/worktree tools and a coding assistant that requires a Git copy. The catalog and instructions are updated before request, including from assistants; after `git init` the possibilities return. Calling a hidden tool from old history is rejected to prepare/approval/execute. File tools and the normal shell are preserved.

## [0.6.48] - 2026-11-03

- A single menu “Code Analysis · LSP” opens from the panel, F9 and Settings. General and individual switches are saved immediately; catalog, search, cards of all roots, diagnostics with freshness, manual form and recovery after an error are available. Settings and trust are saved when Off → On; turning it on leaves startup lazy.
- Added strict global/project `enabled` and `serverOverrides`, narrow atomic patches with revisions and saving foreign sections/drafts. General Off takes precedence. Shutdown blocks all affected instances until cleanup, cancels provisioning/initialize/queries, and discards late results; neighboring servers continue to work.
- Removed custom `/lsp-status` and `/lsp-restart`. Six instruments are retained; the buttons use the same `ui_tool`/ToolExecutor with the same Build/permissions, owner checks and checkpoints, without asking for a model.
- `AGENTS.md` assigns `opentui` from opentui.com, `opentui-design` and `tui-visual-design` with separate roles; React and project dependencies are preserved.

- A separate square icon has been removed from the `/resume` header; The window has become more compact and leaves more space for the list of conversations.

## [0.6.47] - 2026-11-02

- The `/home` and `/sessions` commands have been removed: the main one is available via Ctrl+G, the single history is accessible via `/resume`.
- `/resume` opens a window with a search for all projects from any folder and without a selected project. Added cards, details and latest messages on a wide screen, native search field, list pages, buttons and keyboard navigation. The full history is opened by F3 or Ctrl+P.
- Selecting a session restores the runtime of the original project; the open tab is selected without launching again. Renaming and deleting regular sessions is available between projects. Archive and inaccessible folders are preserved for viewing without execution and root substitution.

## [0.6.46] - 2026-11-02

- Fixed `/compact` after the usual message: compression saves the owner of the conversation, assistant connections and background tasks; re-command and continuation no longer receive the error “Conversation has been replaced; the old port is no longer operational.”
- The catalog of exact IDs DeepSeek V4.1 Flash/1017, Gemini, Grok and GLM for gateways without limit metadata has been added. Data API retains priority. For an unknown window, the panel shows the manual setting field in `.chiselrc`.
- The wide block “Open folder / Change folder” between the logo and the task field on the main page has been removed. The compact `/cwd` button has been moved to the project folder at the bottom of the screen; recent projects are available in the selection window. The “Project not selected” state is shown once, and in a narrow window the version gives way to a folder and a button.

## [0.6.45] - 2026-11-02

- The `/mode`, `/ask` and `/auto` commands have been removed: the agent mode is selected via `/plan`, `/build` or Shift+Tab, permissions – via `/permissions` or F4.
- The duplicate `/new` and command `/sidebar` have been removed. A new conversation is opened via `/clear` or “+”, the sidebar is controlled via Ctrl+B and the `x` button.
- Added `/compact` command to explicitly compress the history of the current conversation. The result is shown by a card with the number of tokens; the command is not sent to the model as a new request and does not run the tools.
- Fixed repeated auto-compression of the restored session when the provider declares a maximum response the size of the entire context window. Compression for a complete response is performed only when the reserve is achievable; If there is not enough space for mandatory input, the final diagnosis is saved.

## [0.6.44] - 2026-11-01

- Home OpenTUI works without a project: `--launcher`, selecting a folder and recent projects, saving text without automatically sending. Global settings, model and library are available before the workspace is opened.
- General project permission protects ChiselCode Home, configuration and installed copy; checks canonical identity and managed worktrees. Structured search and read eliminates overhead within the wider project.
- Added separate identity of the main draft, saving conflicting texts and viewing archived/inaccessible history without execution. Windows shortcuts and updater convey explicit launch intent.
- The request context tells VERSION, the captured model/profile/modes and the temporary state of its OpenTUI without other people's tabs. The exact HTML tokens `<br>`, `<br/>`, `<br />` are displayed by transfers; code and history are not rewritten.
- Fixed early initialization of project selection; a compact stub with a small terminal size is limited to the main one without a project, so as not to hide the working interface and draft.
- Canceling opening a project returns the editor without an error window; expiration of the deadline remains an obvious refusal, and a late result does not change the choice.

- Added a short outline of Agent Context and Markdown: Request Authorities, OpenTUI Time Snapshot, and Handle Transfers in Tables. The contract has been moved out of the general launch plan into a separate document.
- For UI/UX tasks of the terminal client, the `AGENTS.md` uses the OpenTUI skill. Added architectural plan for launching and selecting a project: main without a working folder, separation of service data and workspace, allowing managed copies, saving history/drafts and application context for the agent.

## [0.6.43] - 2026-10-28

- Fixed setting skills for fictitious `revision`: null SHA is rejected to the network with a hint to remove the optional field; no value and `null` allow the client to determine the actual commit. The real version is returned as a separate field, the explicit user SHA is retained, conflicting versions are rejected.
- If the names match, the skill is selected from the standard `skills/<имя>`, and the full path allows you to explicitly select a different package. Unresolved ambiguity returns only matching variants with a commit for the next call. The path in `skill` may qualify the same name from the `npx skills add` command.
- GitHub bugs API retain limited service explanation and `Retry-After`. Reading the JSON error is limited by size and time; HTML and other response fields are not shown. The pass-through CLI script verifies that the null SHA is corrected, the default directory is selected, and the installation continues through the real SDK.

## [0.6.42] - 2026-10-25

- The agent installs external skills via `inspect_skills` and `install_skill`: public GitHub, `owner/repo`, `npx skills add … --skill …` commands and direct HTTPS links to `SKILL.md` are supported. The installation passes standard network permissions and `library_write`, without running an external installer, scripts or dependencies.
- GitHub packages are committed, files are checked against blob SHA and published atomically to the shared library. Existing skills and local edits are preserved. Ambiguous choices, dangerous paths, references, and case conflicts are rejected; When loading in parallel, the original cause of the error is preserved.
- The new skill and its help files are available via `load_skill` in the same task, without restarting. The installation does not change the assignment and settings of manual or automatic calling. Added checks for sources, permissions, conflicts, cancellation and HTTPS-script installed/compiled CLI.
- The documentation is divided by user tasks and development materials: the table of contents has been organized, README has been abbreviated, and model selection help has been added. Fixed requirements for ripgrep, description of new conversations and checking of provider tables. `bun run docs:check` and separate Docs CI check local links, anchors, images and page accessibility.

## [0.6.41] - 2026-10-25

- The active request line received branded brackets with a spark, a soft overflow of the signature and a transition to the icon of a working tool. Signatures are taken from runtime: read, search, edit, code review, Git, Web and model response. Concurrent calls are counted independently; confirmation, error and cancellation stop the movement. The timer is fixed to the right, narrow windows and the “Minimum” mode maintain a readable status. Added [real footage and GIF](https://github.com/TheAsrada/ChiselCode/blob/v0.6.41/docs/contributors/reports/request-activity.md).

- Removed slash commands `/status` and `/doctor` along with the text dashboard. Home no longer shows the service output ribbon below the input: `/worktree` command, path and argument errors are available in a closable scrollable window. `/cwd` prepares path input without arguments; closing the error returns focus without a new tab or model query.

- Updated OpenTUI interface for OpenCode exploration: calm composer, active tab line, larger close areas, limited length of response lines and quick home navigation. General actions received hover and short color transitions, windows - the appearance of darkening at a constant position.
- Added tab indicators, native scroll acceleration, and persisted selection `ui.motion: full/reduced`. Animations use one clock with task release at rest, preserving native input, draft, cursor and finished text.
- The menu searches for actions by name, description and shortcut, opens the selected one by Enter/Space and retains ownership of the input. On narrow screens, the placement of the submit and exit prompt has been corrected. Added [research, real footage and GIF](https://github.com/TheAsrada/ChiselCode/blob/v0.6.41/docs/contributors/reports/interface-design.md).

## [0.6.40] - 2026-10-24

- `/worktree` opens the OpenTUI graphical manager: the main project, copies of ChiselCode and other copies of Git are shown separately. You can create from a local database, open and return to the main project, view and select changes, transfer through standard permissions, close tabs and safely delete a clean copy. Search, keyboard, mouse and narrow screens are supported; The manager's actions do not call the model and do not clutter its history with repeated lists.
- Fixed "External (View Only)" confusion: manager restrictions do not declare the original project prohibited from normal file work. Null shells UUID are rejected with a hint to omit the optional parameter; unknown ID is different from registry corruption. Before transferring, the fingerprints of the selected files from the viewed result are checked. Changing the copy after viewing stops recording; rights, ownership, conflict checking and cleanup are preserved.
- Fixed OpenAI Chat Completions serialization: empty `tools`/`tool_calls` are omitted, tool results are passed before user text in mixed message. For HTTP 400 with body only `data: [DONE]`, an explanation for the missing failure reason has been added; an error is not considered a successful response and does not cause a blind retry. Checked continuation through real SDK without re-writing an already saved file.
- `git_status`, `git_diff` and the Git status of the system context are limited to the open project folder. `git_diff scope=all` works until the first commit; untracked files are not added to the index. Updated [working copies manual](docs/worktrees.md), [session analysis](docs/contributors/reports/worktree-session-review.md) and implementation materials with frames of this interface.

## [0.6.39] - 2026-10-23

- `web_fetch` diagnostics have been clarified: HTTP errors contain a domain and a reason, site failures 401/403/451 differ from internal policies and quotas. Pages with scripts and only headers/links receive a warning about limited static content; it is stored in cache and history. Fixed cropping of UTF-8 in the preview of long tool results: Russian letters and emoji are not replaced with `�`, the full artifact is preserved.

## [0.6.38] - 2026-10-21

- SDK extensions are complemented by input fields, selection, Markdown, code, images and interactive color areas. Standalone panels work with the sidebar closed and float above the input on the narrow screen. Local handlers, focus, hotkeys, element design and standard input properties are available. Fixed edition of stable UI keys; Form drafts are separated by conversation and item instance.
- Standard extensions receive event chains for message, model request and response, tool call and result, and runtime monitoring. Modified calls undergo normal checks; saved calls do not repeat handlers, cancel stops waiting, usage accounting preserves the actual model. Manifest `requires` checks the required capabilities of SDK before import. Updated `extension-creator`, help and ready-made example “Note Studio”.

## [0.6.37] - 2026-10-20

- Fixed bug `undefined is not an object (evaluating 'chunk.choices[0]')`: OpenAI driver accepts usage events without `choices` and termination events without `delta`. Both protocol drivers check the structure of consumed events before assembling the response, store partial usage, and return a typed error if the stream is corrupted. The cancellation at the border EOF is saved as a cancellation; pending tool calls are not executed.

## [0.6.36] - 2026-10-19

- The service buttons “Background”, LSP, “Agents” and “More” under the input on the main page and in the chat have been removed. F7 opens agents, F8 — background tasks, F9 — service states; statuses are also available from the menu. The session panel is automatically shown when you enter a conversation on a wide screen, without intercepting input. The old global `ui.sidebarMode` no longer carries over closing the panel to other conversations.

- Removed internal Web quotas for the move, minute and individual parallelism, including artificial delays and accounting for service MCP requests. Old quota settings migrate automatically. Search Car without a key remembers the working service and switches when it fails; Exa and Parallel connect via supported handshake without any additional request `server/discover`. Network permissions, SSRF, TLS, cancellation and size limits are preserved.

- On behalf of the owner, separate assistant quotas for moves, tools, calls to the model, time, order size, number of tasks and parallelism have been removed. Cost accounting, cancellation, rights and recovery are preserved; old quota fields are read without losing history and are deleted when saving. Settings contains enablement globally and for the project.
- The reason for the unsuccessful request is saved after editing the secrets and is restored in the history outside the model messages. Old posts remain readable for no reason.
- Web Fetch fetches the body of a MediaWiki article to the text limit, without a long menu of languages. The boundaries for downloading and recording created text have been clarified.
- The built-in extension-creator correctly indicates support for UI composition with 0.6.33 and explains the boundaries of standard input design. The failure of LSP when the service data folder is open prompts you to select the project folder, while maintaining the external runtime check.

## [0.6.35] - 2026-10-18

- Fixed restart after `/update` on Windows: data saving and cleanup are completed before exiting without Enter pause; The installer waits for the process to exit, replaces the binary, preserving the old file when blocked, and opens a new console. The installation error is saved in `update.log` and is shown at the next startup.

## [0.6.34] - 2026-10-17

- The OpenTUI extensions section has been redesigned: search and filter in the catalog, a separate card on click, a clear action menu and collapsed technical information. Arrows and Enter select visible actions, Esc returns back; The letter commands for enable, update and delete have been removed. View doesn't run the code; trust and package operations retain the same checks.

- Saving settings and MCP on Windows uses limited retry of atomic replacement when the file is temporarily blocked by the reader or antivirus. The original file remains intact; A persistent error is saved as an error. Generic helper saves session storage owner checks.

- The MCP and Skills sections are built into Settings: Connections, Tools, Permissions, Search and Pin open in the same area. General settings navigation has been saved; `/mcp` and `/skills` still open separate windows. MCP drafts survive transitions between sections; hidden fields do not intercept input. Selecting a skill prepares a message only after closing settings and checking unsaved forms.

- The interactive interface is left only with the graphic design of OpenTUI: Coder Mini, rounded frames, chevrons and a native slider. ASCII option and Graphics switch have been removed. The old field `ui.unicodeDecorations` no longer affects the UI and is removed when saving without losing other settings.

## [0.6.33] - 2026-10-16

- UI composition SDK v1/OpenTUI: 29 named sections, adding, hiding, replacing and wrapping through verifiable trees; semantic colors, Unicode/ASCII, Alt+U for actions, native fallback and saving protected input/errors.
- `kind: "ui"` enables and updates a separate UI mount without restarting the core and neighboring extensions. The native tool buttons retain the usual guards, permissions, Plan, cancel, queue and checkpoints.
- The built-in `/extension-creator` is accessible to the agent and manually; `create_extension` checks and atomically installs the ESM package disabled, without execution and trust. The inclusion remains in Settings review. Added documentation, ready-made example and real OpenTUI frames.

- Added a separate hotkey reference with tables for focus and windows; links are provided in README, table of contents and interactive mode manual.

- The built-in `skill-creator` is translated into English and is available to the agent through the catalog / `load_skill`, as well as manually through `/skill-creator`. New skills are created in the user's language, with priority given to explicitly specifying the language; technical identifiers are retained. The slash command arguments are placed in a separate current request. The JS/npm distribution includes the built-in `SKILL.md` and finds them next to the package.

## [0.6.32] - 2026-10-16

- In OpenTUI, sequential technical calls are collected into expandable “Agent Actions” with categories, counters, states, and full stored output. `load_skill` skills are shown as a separate compact line with description and source; reading is not marked as applied. Errors are visible without expansion, diff/confirmations/helpers/background tasks and content cards remain independent. Added general grouping of live work and history, keyboard/mouse, persistent expansion by conversation, large group pages, and native theme/narrow screen frames.
- Diagnostics `run_shell`: fallback no longer cuts traceback, file, line and tested condition from failed tests. Hint CMD recognizes calls to Unix utilities in the pipeline even with unreadable error text. General instructions recommend running the tests separately and reading large output from the artifact so that the last pipeline command does not replace the test code.
- Fixed the error “The owner of background tasks has changed” when continuing a restored conversation: the paths of one project are brought to a common identity, taking into account Windows case, links and junctions. Simultaneous session connections no longer overwrite the owner, and a canceled restore does not leave it registered; tools and taskbar use one conversation generation. History, running commands and resource locks are saved.
- Regular CI uses quick logic checks. The complete source set is performed separately once on Linux; native smoke remains on three OSes, the full catalog LSP is available for a separate launch. Repeated scripts for processes, assistants, and worktrees have been reduced, and real stale lock expectations in crash tests have been removed. Release requires successful full checks of the exact tag commit and does not iterate the entire set.

## [0.6.31] - 2026-10-15

- Added `web_download` built into the kernel: streaming HTTP(S)-download without shell, progress and cancel, limited retries with Retry-After, size/timeout, atomic saving without overwriting by default, absolute path and SHA-256. Desktop and boot are determined by OS, including redirections and XDG. Plan/readonly do not receive the entry.
- Removed separate subagent token quotas for input, response, one assistant and group. Real model limits and automatic compression are used; old configs and records are migrated while keeping records. Larger results are available through artifacts; wait/status returns compact information. Concurrency, timing, steps, and tooling restrictions are maintained.
- Desktop concept service files have been removed from CLI releases: separate engine binaries, Desktop SDK, skills archive and manifest. The release workflow publishes four installers and an npm package CLI with SDK extensions.

## [0.6.30] - 2026-10-14

- "Settings → Extensions" in OpenTUI and public desktop API: general directory of built-in/installed features, search, filters, details and actual state of the current session. Folder/ZIP, exact review/trust, update, versions/rollback, inclusion and removal use PackageManagementService; cancel and CAS keep the previous version.
- Declarative settings in manifest and SDK API v1: boolean/string/number/enum, defaults/validation, global per-ID values, protected secrets, saving unknown fields. Changes to external parameters are applied after restart.
- Desktop SDK 1.1.0 / protocol 1.1 declares capabilities extension-management/extension-settings and typed operations; existing packages, events and session schema are compatible. Builtin forms use the former core stores and project ceilings.
- Unsent OpenTUI drafts are saved in secure storage separate from model history and are restored when opening a conversation after a restart. Added real source/compiled TUI lifecycle and adapter/SDK regressions without model requests.

## [0.6.29] - 2026-10-14

- Desktop inspector respects the overall background output page limit of 32 KiB. Added compiled/source check for real long-lived process, reading output, busy during update and address stop with confirmed cleanup.
- Added local desktop app-server: standalone kernel and JSON-RPC 2.0 via stdio, typed SDK, handshake version and API projects, history, models, permissions, Git, MCP and commands. The same runtime, tools, checkpoints and session schema are used.
- Execution of CLI and desktop tasks is coordinated between processes at the project root/Git; a busy project returns WORKSPACE_BUSY. Single process tabs retain the existing coordinator.
- Patch settings and credentials entries are consistent with an interprocess storage lock. Added real checks for stream response, diff acknowledge, reject, cancel, save history and second process.
- The release contains four CLI installers and an npm package with SDK extensions.
- The text result of the foreground command is saved as UI presentation outside the provider messages; desktop restores it after completion. Added live viewing and targeted stopping of background processes through the previous controller.

Version 0.6.28 was not published: its changes are included in 0.6.29 after fixing the background output limit. Git tag 0.6.28 saved as intermediate.

## [0.6.27] - 2026-10-13

- Local extensions are installed from a prepared folder or ZIP without executing code. General service and production CLI provide install/update/enable/disable/versions/rollback/remove/recover; The default setting is disabled without trust, the new digest is confirmed separately.
- Immutable managed versions, atomic selection, CAS, reservations and journals preserve the working setting in case of failure/error. Registry schema 1 migrates without a new trust and without manually deleting prepared folders; crash recovery does not re-run the code.
- Application use leases protect downloaded versions and runtime snapshots from remove/GC. Changes take effect after restart; unknown owner saves bytes. Themes, accent, conversations, artifacts, worktrees and tool results are saved.
- Added real standalone author/SDK, folder/streaming ZIP, cross-process/fault, installed/compiled CLI and native TUI checks. Fixed SDK quickstart version and description of chat.register return value. Full Settings → Extensions, marketplace and network installer remain separate steps.

## [0.6.26] - 2026-10-13

- Extension topics are connected through the common declarative contract linked API and public SDK. Core checks a full range of semantic colors, text contrast, highlighting, errors and resolutions; renderer, CSS and layout are not passed to the extension.
- “Settings → Appearance → Theme” combines built-in and external themes: source, search, real preview, apply and undo. The selection is saved, the user accent remains; Switching a project preserves directory, draft, focus, and running tasks.
- If the selected extension is not available after a restart, Obsidian will apply with a notification. Old settings and packages are compatible; browsing the directory does not trigger the model, commands, or reactivation.
- Added a separate external test package with two themes, real native frames of light/dark design and installed/compiled checks. The package is not included in production defaults. Fixed live tail check in Windows promotion fixture without unchecking early saved output.

## [0.6.25] - 2026-10-13

- External self-contained ESM extensions are loaded from ChiselCode Home after checking the manifest, compatibility and explicit trust of the exact SHA-256 of all files. `extensions path/inspect/status/approve` work without executing code; `--no-external-extensions` retains built-in capabilities when restoring startup.
- Published SDK v1 `chiselcode/extension-sdk`: injected factory, JSON Schema tools, prepared read/write/shell operations, commands and side requests of the model, context/guards/chat and three UI slots. Permissions and ownership are checked by the regular runtime; API is not an OS sandbox for trusted JavaScript.
- An optional extension's error rolls back its own registrations, preserving healthy builtins. Code/trust/enabled are applied after restart; installation, update, removal and Settings → Extensions remain the next steps.
- Concurrent readers share one session index recovery, reducing the queue before helpers' checkpoints. Windows sharing errors during atomic replacement of Session/index are repeated to a limited extent, with the lease being checked and the old file being saved until the rename is successful. Fixed checking canonical Home for system aliases of the macOS path; added real external authoring/import, file/checkpoint, child/background/worktree, installed/compiled and native TUI checks.
- POSIX stop waits for the confirmed exit of the process group after SIGKILL in the previous general limit of 10 seconds; An intermediate snapshot of a still-finishing child no longer terminates the check prematurely.
- The Windows shell, after the confirmed exit of the command, EOF and the absence of children, terminates the service transport according to its exit/pipe events; the extra CIM check no longer delays the result of the background helper command.
- The release includes an npm tarball with public declarations SDK and CLI in addition to four installers. The author's example and test extensions are not included in the standard set.

## [0.6.24] - 2026-10-12

- The assistant's summary is published after cleanup; the error of freeing a copy preserves the recovery state and is not masked by cancellation.

- The common interface of internal extensions: status, context section, menu item and native details are registered through a single typed API. Core manages the theme, dimensions, focus, owner binding, and actions.
- Code analysis shows passive cache, known diagnostics and outdated data without running the backend when viewing. Background tasks and helpers use the registered menu/status and retain their own windows, runtimes and restrictions.
- Space opens the selected menu item; Enter remains absorbed. Added bounded details with selection, search and pages, overflow statuses and safe own-tool actions via regular permissions/checkpoints.
- Added structural docs, independent linked consumer to ordinary TUI, real policy/LSP/file fixtures and installed/compiled checks. OpenTUI remains 0.5.12; installation of external extensions and Memory are not added.

## [0.6.23] - 2026-10-12

- Background tasks: Long-running commands continue between agent responses; launch, transfer of an already running process without restarting, saved stream output, waiting and stopping the selected task are available. The “Menu → Background tasks” button and `/tasks` open a native window with a list of owners, details and logs. The original three panel tabs are retained.
- Background commands go through normal shell permissions and keep files/Git busy until processes are confirmed to be cleaned up. Working copies, bounded assistant commands, history without restarting after a failure, time/output restrictions and settings in the “Tools” section are included. Viewing logs does not call the model and does not stop the command when closing the window.
- Fixed shell behavior on Windows: the model gets the actual CMD syntax instead of the PowerShell/Bash assumption. The backend explicitly runs a consistent shell and configures UTF-8 for CMD and Python; Missing commands and invalid separator errors `;` now have clear hints. Commands are not rewritten or re-run; the actual exit code is retained.
- Enter in the Menu section no longer opens the selected item and does not interfere with sending a message. Actions are available by clicking and existing commands/hotkeys; after returning to the editor, Enter sends the draft as before.
- Added real process, Unicode, persistence, CLI/TUI and installed/compiled checks, topical help, architectural document and native window frames in four themes.

## [0.6.22] - 2026-10-11

- The right panel received permanent tabs “Menu”, “Context” and “Agents”, neat blocks of model, expense, project and Git, a tree of assistants and actions on tasks. Switching is available with mouse and keyboard; scroll, selected task and draft are saved. On narrow screens, the panel opens on top of the chat, including compact terminals.
- The creation of a new conversation has been removed from the “Menu” section. The new tab button and existing hotkeys remain available.
- Extensions can customize the appearance of their tools and chat commands through the common API `ctx.chat.register` and `chat`: clear captions, summary results and status cards. The design is checked and saved with the session; a formatting error does not interrupt the executed tool or change the data passed to the model.
- Assistant calls are displayed by cards with the order, mode, model, status and current step. Progress updates an existing card; "Open" shows the details of the task. Running, waiting and getting the result have clear labels; `/resume` restores the last saved design.
- Fixed `resize` subscriptions accumulating during long conversations and switching tabs causing `MaxListenersExceededWarning`. Fixed LSP optional data serialization causing session validation to reject `undefined`; Fixed race in CI check of outdated revision LSP.

## [0.6.21] - 2026-10-11

- Added helpers for reading and implementing in separate Git working copies without new branches. Each assignment uses a chosen model and its own tool cycle, history, permissions and limited budget. Plan is read-only; changes to the original project are transferred separately.
- The “Agents / Context” panel appeared on the right: a tree of tasks, states and current operations. F7 opens controls; Enter - progress of work, changes and result; S stops the selected assistant. Closing the view saves the task, main draft, and neighbors' work.
- `/agent` manages tasks; state, wait, result and stop are available when the primary agent is busy. Settings → Tools → Subagents sets inclusion and limits. Settings is again displayed in a central popup with a chat background and saved grouped navigation.
- Stories and expenses are saved separately, the total conversation expense includes assistants and side issues without re-accounting. Aborted tasks and operations with an unknown outcome do not automatically continue. Copies are not deleted upon cancellation; Until the completion of operations is confirmed, transfer and deletion are blocked.
- Tested true child loops, isolated Git changes, parallel TUI, OpenAI and Anthropic protocols, HTTP hit limits, permissions, persistence, and windows up to 24x8. The user manual, internal API and inspection report are divided into subject documents.

<a name="не-выпущено"></a>

## [Unreleased]

## [0.6.20] - 2026-10-09

- Isolated working copies for independent tasks: `/worktree create/list/status/diff/open/apply/remove`. The copy opens in a separate tab with its files, conversation and code analysis; create does not add a new Git branch.
- The result can be viewed and explicitly transferred to the original project with the usual confirmation. Text files supported UTF-8; a conflict or change in files after viewing stops the transfer. The branch, HEAD, Git index, and extraneous edits to the original project are preserved.
- Closing the tab and restarting the application saves working copies. Deletion is blocked for occupied or modified folders, including new and ignored files. New commits are stored in an internal link until they are safely deleted.
- Added checks on real Git repositories, integration with LSP and OpenTUI frames, including small terminals. Installed packages and compiled assemblies are tested in CI on Windows, macOS and Linux.

## [0.6.19] - 2026-10-09

- `/btw <вопрос>` receives a separate response from the selected model in parallel with the main task. The floating “Side Question” window can be hidden via Esc and opened via F6/chat entry; a single action stops only the secondary response. Copy, new question, standalone draft and compact layout up to 24x8 are available; The primary agent's approval receives input priority.
- Linked extensions received an invocation-bound model port and an explicit execution policy `side_query`. Core fixes context/profile/model when sending, limits budget, deadline and retries; tools are not available in side completion. Threads, cancellation, queue and main model history are isolated.
- Side responses/partial/status/usage are saved along with the Session and opened after resume without automatic repetition. Main checkpoints and side patches are combined under the existing lock; costs are recalculated by operationId without doubling. Unknown usage/cost and unconfirmed saving are marked honestly. The last 50 completed text responses from the old operations spending aggregate are saved.
- Added real TUI/CLI/protocol, concurrency, redaction, persistence and installed/compiled checks; P1.3 LSP and Settings keep the same runtime. `/help` not returned.

## [0.6.18] - 2026-10-08

- Multilingual LSP Auto defines Python, Go, Rust, C/C++, C#, Java, Kotlin, PHP, Ruby, Swift, Lua, Dart, HTML/CSS/SCSS/Less, JSON/YAML, Bash and Dockerfile. Extensible reviewed directory lazily prepares pinned servers/SDK outside the project without manual paths; Ruby and Swift require SDK installed, Kotlin is currently limited to standalone files. There is no hidden installation of project dependencies.
- “Custom setting” connects a compatible stdio LSP via executable/argv, language IDs, extensions and bounded initialization/settings; custom launch files are located outside the repository and require a precise workspace trust. Auto / Custom / Off, project overrides and advanced options are available from Settings.
- LSP for TypeScript/JavaScript runs in Auto by default: compatible language server 6.0.1 and TypeScript 6.0.3 are included in the npm package and compiled binary. Launch is lazy, the project is determined by tsconfig/jsconfig; separate Node, manual paths and permission of each project are not needed.
- Settings → Code Analysis offers Auto/Custom Setting/Disabled, Project Settings and Custom Server Advanced Fields. Custom executables retain the exact workspace trust; shutdown terminates server and tsserver.
- The agent uses LSP to navigate and check for changes along with tests. Diagnostics without a version remain observed and are not presented as confirmation of the absence of errors; permissions, cancellation and shared workspace lifecycle are preserved.
- Tested real multilingual diagnostics/navigation, shared servers, file revisions, cancellation, sanitized artifacts/checkpoints and installed/compiled CLI/TUI. Native server checks added to CI Windows/macOS/Linux; unsupported backends/SDK and unversioned (including OmniSharp version=0) data is designated honestly.
- Removed slash command `/help` and its help block. Hotkeys on the main page and auto-completion of other commands are preserved.

## [0.6.17] - 2026-10-08

- Trusted linked extensions can register slash commands during activation. The commands appear in `/help`, autocomplete, and typo tooltips indicating the owner; conflicts with built-ins, invocable skills and other extensions are explicitly rejected. API internal: installation of external JS plugins is not yet available.
- Asynchronous commands and agent requests use one queue per tab, save the modes at the time of sending and are canceled via Ctrl+C. Switching tabs or workspace does not redirect later results; Canceling one operation preserves the overall workspace service and adjacent tabs.
- Commands call tools through a common executor without a request to the model and without its API key. Plan, permissions, approvals, guards, stale checks, checkpoints and artifacts are saved; output and errors are sanitized. Added checks for real TUI dispatch, saving sessions and installed/compiled runtime.

## [0.6.16] - 2026-10-07

- Trusted linked extensions can register tools during activation: namespaces, atomic provider snapshot, shared executor/permissions/guards, cancellation and saving owner in session. There is no loading of custom JS plugins yet.
- Added built-in `ext:builtin.project:manifest` for reading four root project manifests with path/ignore/size checks and EditingService observations. It is available to the agent in Plan and Build during normal CLI/TUI startup.
- Extension tools show the owner in approvals, CLI/TUI and replay. An empty write plan does not bypass permissions; extension data does not become trusted system guidance. The Ignore policy checks both the requested and resolved path so that the ignored symlink does not reveal the contents of the file.

## [0.6.15] - 2026-10-07

- Added an internal core of extensions: workspace lifecycle, typed services and reuse of the same scope between requests and tabs. Activation errors rollback registered effects; shutdown performs a cleanup of all registered resources. API works with software-transferred trusted code; There is no loading of custom JS plugins yet.
- Extensions can add data to the context of each model request and prohibit prepared actions with two guards. Additional context is taken into account in token budget and compaction, remaining outside of system instructions and saved history. Guards are cancelable, executed without workspace lock, and preserve existing Plan, permissions, approval, revocation, and stale checks. Added 57 lifecycle, security, cancellation, concurrency and runtime tests.
- Native Web search/fetch is allowed by default without approval for all secure public domains, including Plan, headless and Dont Ask. Saved explicit Ask/Deny remain in effect; user/project deny, Web disable and SSRF take precedence over Allow, grants and Bypass. Updated settings, CLI/security documentation and checks of redirects, DNS, cache and confirmations.
- Added Parallel Search through the official MCP without the required API key. By default, the search is set to Auto: Exa → Parallel; if the Brave key is saved, it comes first. In case of unavailability/quota, the next allowed service is used; cancel, deny and general limits stop the search. Explicit service selection and existing credentials are preserved.
- The agent receives instructions for actually available web tools: independently search for current documentation, check important sources through native fetch, cite open URL and continue working on the code. The well-known URL opens directly, regular local edits do not require searching; remote MCP/skill content does not become system instructions.
- Auto approval shows possible services, search capability is limited to their endpoints and re-checks the policy. Added SDK integration tests Parallel/Auto, cancellation/security regressions, compact settings and migration check according to Parallel documentation in evals.

## [0.6.14] - 2026-10-05

- The search works without a separate API key through the official public Exa MCP. Settings suggest Auto / Exa / Brave; existing Brave keys are preserved. Free Exa access has limits, errors and service limitations are displayed as regular tool failures.
- Added corporate network for models, HTTP MCP and native Web: HTTP/HTTPS proxy, NO_PROXY, additional CAs, selection of certificate storage and mTLS for specified addresses. TLS proxy and server are separated; Web connects via CONNECT to a verified public IP, maintaining Host/SNI and SSRF protection.
- Fixed termination of network streams on Windows, cancellation of requests via proxy and loss of MCP progress when notification and response arrive together.
- Added native `web_search` and `web_fetch`: Brave Search, extracting HTML into Markdown with code examples, plain text/Markdown/JSON, links to sources and session cache. Large documents are stored in artifacts; resume saves sources and compact Web cards.
- Web is accessible in Plan through individual network permissions: once, search per session, or specific domain per session. Added Web section to Settings, encrypted credential references and CLI `chisel web status/configure/test` with JSON and headless approval_required.
- Web Fetch checks the public addresses and DNS of each redirect, connects to the verified IP with the original TLS identity and blocks the private network even in Bypass. Timeouts, redirects, wire/decompressed bytes, extraction, concurrency and turn quota are limited. External text remains untrusted reference data, including artifacts ranges.
- Added HTTP fixture integration tests and Web evals: documentation migration, prompt injection, SSRF and offloading of large documents.

## [0.6.13] - 2026-10-03

- Fixed pasting and copying in the interactive interface. Ctrl+V, Ctrl+Shift+V, Shift+Insert and the right button insert text into the current field, including hidden key fields. Paste preserves Unicode, cursor and selection, normalizes Windows line breaks, and does not automatically send a message.
- The chat text selected with the mouse is copied to the system buffer; Ctrl+Shift+C and Ctrl+Insert copy the selected fragment. The input does not overwrite the buffer when allocated for replacement. Ctrl+C still stops prompting for the current tab. Right-clicking no longer sends a message, changes settings, or confirms actions.
- The buffer works through native API OpenTUI on Windows/macOS/Linux; for a remote terminal, copying uses OSC52, and pasting uses terminal facilities. A delayed insert is canceled when you change focus or tab; errors do not reveal the contents of the buffer and are not included in the history.
- Added MCP: `/mcp` opens the connection center with server statuses, adding URL or local command, checking tools, permissions and diagnostics. Supports stdio and Streamable HTTP, CLI control commands, JSON output, progress, cancel and directory update.
- MCP tools separate external read, write and destructive actions; Plan is read-only. Project commands require explicit trust via fingerprint, secrets are stored by links, “Always Allow” applies only to the selected tool. Large answers use artifacts, the number of schemas in the context is limited, server failures are isolated. Fixed hidden replay of SDK calls and process startup after connection cancellation.

## [0.6.12] - 2026-10-03

- Diffs in the chat are formatted with file cards: path, change type, counters, line numbers, context and soft colors of the current theme. A quick look shows both sides of the big change; Clicking opens any file, and Ctrl+D opens the last diff. Opened cards are saved separately for each tab.
- The full diff shows the entire patch with syntax highlighting and line breaks. On a wide screen, the old and new code are located side by side, on a narrow screen - sequentially. Fixed cropping of large patches, extra empty area when moving and going beyond the frame after resizing the window. Confirmation of changes uses the same design; classic terminal history keeps compact browsing.
- Ctrl+D no longer closes the application when typing empty. Ctrl+C stops only the request and queue of the current tab; `/exit` is used for output. While viewing an expanded diff, new messages do not scroll down.
- Different tabs execute agent requests in parallel, and subsequent requests from the same tab remain sequential. Queues, cancellations, and permission requests are independent; Pending confirmation persists when switching tabs.
- Modifying tools coordinate access to a shared workspace. Reading can be done in parallel; Conflicting entries, shell and Git operations are executed in turn, re-checking the relevance of the prepared changes. Waiting for confirmation does not block other tabs from working.
- `/update` opens a separate window with verification steps, actual download progress, file size and SHA-256 verification. After preparing the Windows update, you can choose to restart or continue working; the active request and queue are protected from restart. A notification about an available or prepared update appears on the main page.
- Cancel interrupts the download and deletes the incomplete file; Network, disk, and checksum errors allow a retry. After a silent update, Windows returns to the selected project and saved session. macOS/Linux manual installation commands use the actual path of the downloaded package.

## [0.6.11] - 2026-10-02

- Auto-compression now creates a summary of the selected model without tools, saves the current request verbatim, recent history and pending calls. The new summary is only applied after the context reduction has been checked; failures use observable facts, cancellation keeps the same checkpoint. A compact “Context is automatically compressed” card with before/after tokens and time appeared in the chat; it recovers with the session. The auxiliary request is counted separately as an expense.
- Removed the overall response limit of 4096 tokens and the quarter window limit. The size of the response is determined by the limits of the chosen model and the free context; API parameters take precedence over the built-in exact ID catalog. The application does not impose a response limit on unknown OpenAI models.
- The Context panel shows the model window, currently occupied tokens, percentage, and color bar. Instructions, tools and the response saved in the request are taken into account; after compaction, the filling decreases, the session consumption remains separate. Estimates are marked `~`, unknown sizes are not replaced with fictitious values. Late results from an old connection do not overwrite the current model.
- Compatible OpenAI gateways request usage in a safe retry flow when the parameter is unsupported; failure API metadata or counter does not block a normal request. Added checks for large HTML calls, real limits, cache, compression and model changes.
- The token consumption already reported by API is saved when the response is cut off or rejected. Anthropic's auxiliary summary has additional reasoning disabled to leave room for the summary itself.

## [0.6.10] - 2026-10-01

- Answers are displayed more densely: there are no more empty rows between regular paragraphs and Markdown blocks. The original text and empty lines within the code are preserved.
- Instead of the “Thinking” fragments and the “plans/answers” captions, “Thinking · N s” is shown. After the answer, “Completed in N s” appears; errors, stop and wait for confirmation have their own signatures. The timer counts the entire running request, excludes the queue, and is saved when changing tabs; the resulting time is restored from the session and not sent to the model.
- Fixed processing of OpenAI and Anthropic tool arguments: JSON is collected from the full stream, the token limit is recognized before parsing, duplicate metadata of compatible gateways does not duplicate the tool name, empty tool arguments without parameters are allowed. Incorrect or truncated answers are requested again no more than twice with instructions to divide large edits into parts; incomplete calls and duplicate IDs are not executed. Added checks for all registered tools, HTML, escaping, thread interruption and cancellation.

## [0.6.9] - 2026-10-01

- In the appearance settings, color swatches are again shown as filled squares instead of `#`. Squares are drawn with the background color and do not require special font characters.
- Answer items are marked with circles and collected in compact blocks with aligned hyphens. Numbered and nested lists, tasks with checkboxes and Markdown tables are displayed according to their structure; in the narrow terminal, tables turn into cards.
- The captions “Helper” and “Build |” have been removed from the feed. answers..."; the request status remains in the input field. Removed extra empty lines when parsing and wrapping Markdown, real paragraph breaks and empty lines of code are preserved.

## [0.6.8] - 2026-10-01

- Icons, frames, logo, and scroll elements use the ASCII compatible skin by default. The “Graphics” switch in Settings → Appearance returns the Coder Mini logo, rounded frames and a graphic slider; Ctrl+G inside a section switches the design and immediately saves the setting.
- Fixed Unicode trimming in signatures, diff, search and session names: emoji and compound characters are saved entirely, the width of the signatures takes into account the terminal cells. Terminal escape sequences are cleared for display purposes only.
- Permissions have been redesigned in Manual, Accept edits, Dont ask and Bypass: one label with popup and descriptions, `/permissions` opens a selection, F4 switches available modes separately from Plan/Build. Old Auto and `--yes` now only allow project edits.
- A “Permissions” section has been added to Settings with Bypass access disabled by default. Turning it on only opens the mode selection; shutdown returns Bypass tabs and queue to Manual and revokes access for the next actions of the active request. Runtime checks the setting at resume and before execution; the project and skills do not include Bypass.
- Sessions convert old `ask/auto` to `default/acceptEdits` without losing history.
- One-time reports and their previews have been removed from the documentation; Instructions for design, settings and permission modes have been updated.

## [0.6.7] - 2026-10-01

- Fixed extra empty lines in chat replies when moving long fragments. The indentation is separated from the text, the thread updates existing lines without re-creating them, CRLF is normalized for display only. The actual paragraphs and the original answer in the session are retained; added flow, completion and resize checks.
- `/model` opens a separate popup: search by name and ID, current model, select a saved profile, information from API and manual ID. Enter or click selects the model immediately; the name below the input also opens a menu. Compact terminals, mouse, Tab, Ctrl+N and directory update via Ctrl+R are supported.
- The selected model and profile belong to the session, are saved without overwriting history, and are transferred to a new conversation. The active request and queue capture the connection when sent; a late answer does not replace the next choice. An inaccessible directory does not block manual input.
- Added independent "With confirmation / Auto" next to Plan/Build: two buttons with mouse support, F4, commands `/permissions ask|auto`, `/ask`, `/auto` and CLI `--approval`. The model is shown as a separate line; hints are placed in a compact terminal.
- Runtime captures the request and queue permission policy, saves the tab selection and restores with the session. `--yes` and `autoApprove` are compatible; explicit Ask replaces wide automatic resolution. Auto saves deny rules, path checks and revisions; Plan remains the reading mode.
- Confirmation of the action opens in a general popup with a diff or command, scrolling, allow once and deny buttons. Esc and pressing outside the window means failure; permission does not grant access to the entire session. Added runtime, resume, queue and native OpenTUI checks, permission architecture report.

## [0.6.6] - 2026-10-01

- In the input field, a pending request shows "queued" and an active request shows "scheduling" or "responding". The queue message displays the Plan/Build committed when sent, even if the next request mode has already been switched. Added a check in the queue integration script.

## [0.6.5] - 2026-10-01

- Added separate Plan and Build. Plan studies the project and draws up a plan; modifying tools, shell, Git writing and skill creation are blocked in the executor until preparation and confirmation, regardless of `--yes` and skill permissions. Build retains the usual permissions and confirmations.
- Instead of the label `Chisel`, the input field displays a colored mode mark next to the selected model. Shift+Tab and clicking on the label switches the mode; the hint is visible on the compact screen. Added `/plan`, `/build`, `/mode plan|build` and CLI flag `--mode`.
- The mode is stored separately for each tab and is restored with the session. Requests and queue capture the mode when sent; switching during operation refers to the following message. The context and plan are preserved when going to Build; compaction stores mode instructions.
- Git read, including the context bar, disables optional index locks, fsmonitor hooks, external diff and textconv. Added constraint, resume, queue and interface checks, architecture documentation and comparison with OpenCode, Codex and Claude Code.

## [0.6.4] - 2026-09-30

- On the main page, the input field displays the selected model before the first request. The name is taken from the selected profile, service settings or `--model` parameter and is updated after saving the connection; the new conversation also shows the current model. Existing sessions retain their own model signature.
- On a narrow terminal, the model name gets more available space in the input field label.

## [0.6.3] - 2026-09-30

- The settings have been redesigned in the popup in a general style with a library of skills: dimming, rounded frame, “Connection” and “Design” sections, search and buttons with mouse and keyboard support. The conversation remains on the screen; the draft, focus, and cursor are retained.
- Themes have been moved to Appearance: Live Preview, Color Swatches, Sample Conversation, and Explicit Application. Esc cancels the preview, saving errors are visible in the window. The separate command `/theme` has been removed; Ctrl+T opens the design, Ctrl+ opens the settings in supporting terminals.
- The connection supports searching for services, models and profiles, individual field editing, checking and saving. Manual model entry is available even with slow loading; canceled operations ignore late responses. The key is hidden in the native input buffer, supports cursor, selection, insertion and undo/redo; the entered key is removed from error messages.
- Compact layout tested from 40×12. The first launch uses the same window; saving the theme does not bypass the connection setup. Updated help and interface checks.

## [0.6.2] - 2026-09-30

- The start screen has been redesigned: the `<i>ChiselCode` logo in Coder Mini, the input field immediately below it, without quick actions and recent sessions. Tabs with an outline and their own closure appear after the first request; “+” immediately after them opens a new start screen. Input supports multi-line draft, mouse and Ctrl+S for skill library.

- `/skills` opens a popup on top of the dialog with search, details, instructions view and mouse support. The main action selects a skill for one message and saves the draft; pinning is placed in a separate tab. Creation and modification via `/skill-creator` are available from the library.

- The transition from the first request to the session has been fixed: the input history and assigned skills are saved, including when queuing a task. A new start resets the pinning of the previous draft; background replies remain in their own tab.

## [0.6.1] - 2026-09-30

### Provider Architecture

- Provider Definitions, ProviderRegistry and DriverRegistry are separate from user profiles; SDK are only found in openai-chat/anthropic-messages drivers. AgentRouter uses generic OpenAI driver.
- Config v2 with several profiles, --profile and compatibility --provider; safe lazy migration v1, backup config.v1.backup.json, saving apiKeyRef and unknown fields without credentials.enc migration.
- Declarative custom providers in empty Home/providers, offline discovery and providers path/list/validate. Namespace/size/schema/driver/options/secrets/symlink/collision diagnostics; the code is not executed, credentials/network are not used during discovery.
- Setup/settings with search, windowing and several profiles. Default model is selected only by the selected profile/definition.
- Session v3 providerId/profileId, lazy v2 migration, history unknown provider and rebuildable index v2; project registry does not change.
- Optional capabilities/health methods, normalized SDK errors/cache usage and unknown pricing without false $0.
- Updated providers/configuration/CLI/sessions/architecture/security/setup docs; added custom-provider guide and migration notes. Migration, security, scale, driver and UI regression tests.
- Doctor retains the title on a clean installation; architecture checks work with Windows separators.

## [0.6.0] - 2026-09-30

<a name="добавлено"></a>

### Added

- Core Runtime v2: AgentRuntime, TurnRunner, RuntimeEventBus and explicit turn/tool invocation states; The UI and eval recorder share a common event stream.
- ContextManager with token budget, output reserve, protocol-safe partitioning, structured rolling summary and context checkpoints. Compaction saves the full transcript; provider context overflow allows one recovery/retry.
- ToolCatalog, two-phase handlers, ToolExecutor and scheduler: four parallel read workers, sequential mixed batches, idempotency call IDs, cancellation, timeout and guard repeated failures.
- EditingService: persistent SHA-256 revisions, stale-write protection and apply_patch with multi-hunk/multi-file create/update/delete/move, full preflight and rollback with structured failure details.
- Artifact store and read_tool_result for large outputs, built-in grep fallback in the absence of rg, root AGENTS.md/CLAUDE.md with native priority CHISEL.md.
- Isolated eval harness, command/filesystem/trajectory graders, JSON/Markdown reports, baseline comparisons, fixtures and CI smoke without live API. A separate manual workflow launches live coding trials if credentials are available.

<a name="исправлено"></a>

### Corrected

- Approval no longer rolls back the assistant message: completed calls remain in history, pending invocation survives resume, denial becomes a valid tool result.
- Canceling the shell terminates the process tree and blocks new calls. Complex shell expressions no longer receive approval based on the naive prefix rule.
- Provider adapters check termination markers, malformed streamed tool arguments, refusal and usage tails; errors are normalized into typed categories.
- Multi-file patches show all structured diffs, including replay of the saved session.

<a name="изменено"></a>

### Changed

- RunPrompt uses Runtime v2. Old AgentLoop/ToolRegistry API left as compatibility adapters without monolithic business logic; message-count compaction and persistent project file tree have been removed.
- Old sessions are updated with runtime/context without deleting history. Settings Core Runtime is accessible through optional .chiselrc fields.
- Secure approval defaults and existing home/tabs are preserved. Host execution explicitly reports sandboxed=false; MCP, LSP, subagents and OS sandbox remain future extensions.


## [0.5.43] - 2026-09-30

<a name="добавлено-1"></a>

### Added

- Home with the ChiselCode logo, selected project, recent sessions, list of previously opened projects and navigation to history, settings, topics and skills.
- A row of tabs above a conversation: “+” creates a session, titles switch conversations, “×” closes a tab, and “⌂ Home” returns to home.
- `/home`, `/new`, Alt+N, Alt+←/→, Ctrl+G and Ctrl+W; in supporting terminals also Ctrl+Shift+N and Ctrl+Tab / Ctrl+Shift+Tab.

<a name="изменено-1"></a>

### Changed

- The large header has been moved from the conversation screen to the main one, freeing up space for messages.
- Drafts, input history, scrolling, project context and replies are isolated by tabs. Requests from different tabs are executed in turn; the answer remains in the original tab when switching.
- `/clear` opens a separate tab. Closing a tab saves the history; active requests and pending tabs cannot be closed until completed.
- Reopening a saved session selects an existing tab, preserving its unsubmitted input. Changing the project on the main page keeps conversations open.

## [0.5.42] - 2026-09-29

<a name="изменено-2"></a>

### Changed

- New proprietary OpenTUI interface: compact ASCII header, highlighted messages, Markdown formatting and updated input field.
- The Obsidian black theme is the default. In the menu `/theme`, by `Ctrl+T` or the button in the header, Graphite, Ember and Paper are also available; the selection is saved. The accent color can be set via `ui.accent`.
- The context panel, settings, sessions, skills and confirmations use the selected palette.

## [0.5.41] - 2026-09-29

<a name="изменено-3"></a>

### Changed

- OpenTUI became the only interactive interface of `chisel` and `chisel setup`: ribbon, input, context panel, confirmations, settings, skills, sessions and diff work in one renderer.
- Completed records in split-footer mode are transferred to the native history of the terminal; When changing sessions, the visible ribbon window is reset.
- Ink, its postinstall patch, old terminal handlers and tests of the previous renderer have been removed. General settings models, diff and tape contract are placed in independent modules.
- CI checks the installed npm package and compiled binaries on Windows, macOS and Linux. The release is published only after all four installers have been successfully built and downloaded.

## [0.5.40] - 2026-09-27

<a name="исправлено-1"></a>

### Corrected

- Fixed rare duplication of empty tooltip and input line immediately after launch in Windows conhost. After entering the spare screen, the first frame is synchronized once with the real console buffer before input begins.
- Added check for frame restoration after console buffer shift. Scrolling with the wheel, normal text selection and hiding the system cursor are preserved.

## [0.5.39] - 2026-09-27

<a name="исправлено-2"></a>

### Corrected

- On Windows, full-screen mode is again scrolled by the wheel without capturing clicks: a separate console scrolling mode retains normal mouse selection and right-click functionality.
- The wheel no longer changes the draft in the input line. In this mode, ↑/↓ scrolls the feed, Ctrl+P/N switches the query history; When the command list is open, arrows still select a command.
- Scroll mode is disabled on exit and startup error; The state of the system cursor and the docked input field is preserved.

## [0.5.38] - 2026-09-27

<a name="исправлено-3"></a>

### Corrected

- The Windows input line is no longer duplicated on top of the frame when launching or resizing the window. Incremental rendering now updates changed lines at screen coordinates, even if the console has moved the cursor between frames.
- When resizing, the deferred frame of the old size is canceled so that it does not write on top of the already updated screen.

## [0.5.37] - 2026-09-27

<a name="исправлено-4"></a>

### Corrected

- On Windows, normal mouse selection works again without Shift: the app doesn't capture clicks by default. The scroll wheel grip can be enabled explicitly via `CHISEL_MOUSE_CAPTURE=1`; Keyboard scrolling is available in both modes.
- The system blinking cursor is hidden after refreshing console mode and on the current screen buffer so that it does not appear before the hint line at the bottom of the window.

## [0.5.36] - 2026-09-27

<a name="исправлено-5"></a>

### Corrected

- `/update` immediately shows the progress of the test. The installer launch error remains in the chat; The application closes only after the installer has successfully launched.
- The update uses a file published in GitHub Release. The downloaded installer is checked for size and SHA-256 from the release metadata; While the file is being built, the command explicitly reports this.
- A session storage lock stuck after an abnormal termination is automatically restored. Concurrent saves and deletes are serialized to avoid losing index entries.

## [0.5.35] - 2026-09-27

<a name="исправлено-6"></a>

### Corrected

- Wheel scrolling in Windows has been restored: mouse capture is enabled by default, the console receives events in VT mode. QuickEdit no longer grabs the wheel and pauses rendering.
- Right-clicking on Windows pastes text into a draft without submitting. To select text natively when capturing is enabled, you need to hold Shift. Non-capture mode is available via `CHISEL_MOUSE_CAPTURE=0`.
- After changing the terminal width or height, the outdated cursor position is reset and a complete redraw is performed. The following frames are again updated line by line. The header divider adapts to the new width; The too small window shows a short hint and saves the draft.
- When you resize the window, the message you are viewing is saved; by following the answer, the end of the story remains visible. Scrolling is limited to actual content.

<a name="производительность"></a>

### Productivity

- In a long story, only messages near the visible area remain in the markup. Expanded diffs are virtualized line by line, including review before confirmation.
- Streaming response fragments are aggregated into updates at 50 ms intervals. When completed, the full text is captured, and a deferred update does not return the old response after cleanup.
- The skills directory is no longer re-read with each token and keystroke; updated when opening commands, the skills panel and changing the task state. The rules for calling skills have not been changed.
- Hiding the system cursor no longer sends an escape sequence or opens a console handle every 250ms.

<a name="изменено-4"></a>

### Changed

- Diffs in the chat are presented in compact cards: the file name, colored counters of additions and deletions, up to five changed lines and the number of hidden changes.
- Ctrl+O reveals diff lines in the history view. Removed the 200 line limit for detailed viewing and confirmation of changes; q or Ctrl+O return to input.

## [0.5.34] - 2026-09-26

<a name="исправлено-7"></a>

### Corrected

- The input line and hints are lowered to the last line of the window: there is no longer an empty row underneath them.
- The full-screen frame on Windows is updated line by line without flickering the entire window; the rightmost column remains free so that the `conhost` does not scroll the screen when writing to the lower right corner.

## [0.5.33] - 2026-09-26

<a name="исправлено-8"></a>

### Corrected

- On Windows, normal mouse selection and right-click copy/paste are no longer blocked by the application's mouse capture. To scroll the tape using the wheel with mouse capture, you can set `CHISEL_MOUSE_CAPTURE=1`.
- Multiline text from the clipboard is pasted into the draft as a whole and is not sent until Enter.
- After copying text, the number of characters copied is shown briefly.

## [0.5.32] - 2026-09-26

<a name="исправлено-9"></a>

### Corrected

- The Windows system cursor is re-hidden in the active console buffer after interface redraws, so that the white square under the tooltips does not blink. When exiting, the cursor is restored to its original state.

## [0.5.31] - 2026-09-25

<a name="изменено-5"></a>

### Changed

- `/clear` saves the current conversation, immediately creates a new session and clears the screen, leaving the header and input field. The separate command `/new` has been removed from the menu and help.

## [0.5.30] - 2026-09-25

<a name="добавлено-2"></a>

### Added

- Conversations are now stored centrally by project: a project registry, a separate file per session and a quick recoverable index. Old files are safely copied when you open a project.
- `/resume` and `/sessions` open interactive selection with search, view, rename and delete after confirmation. The continuation restores the model's history and chat feed.
- The agent saves checkpoints after a user message, a completed response, and a complete tool cycle.
- Built-in and custom skills are separated into `skills/bundled` and `skills/user`. The new `create_skill` tool creates custom skills only in the central directory.

<a name="исправлено-10"></a>

### Corrected

- `/clear` clears only the visible tape, and `/new` starts a separate session. `chisel --resume <id>` searches only the current project and reports an ambiguous prefix.
- Updating and normally deleting the application preserves your conversation history and user skills.

## [0.5.29] - 2026-09-25

<a name="добавлено-3"></a>

### Added

- New built-in skill `code-review` for checking specific changes: considers staged, unstaged and new files, checks the context and reports only confirmed problems with priority P0-P3.
- The secure `load_skill` tool loads skill instructions by the exact registered name. `git_status` and extended `git_diff` show Git status and changes by areas `unstaged`, `staged` and `all`.

<a name="изменено-6"></a>

### Changed

- The agent sees in the system prompt only the names and descriptions of the skills available to him; Full instructions are downloaded as needed. Manual calling and automatic downloading can be configured independently.
- `/skill-creator` is now called manually and is not automatically offered to the model. Removed obsolete built-in `/review` and `/commit`; The Windows installer removes them when updating.
- The basic rules of the agent, the skills menu and documentation have been clarified. Notes for previous releases have been translated into Russian.

## [0.5.28] - 2026-09-24

<a name="исправлено-11"></a>

### Corrected

- Paths in file diffs remain relative to the project root when using a macOS symlink or Windows shortname. The release also includes all diff viewing capabilities from version 0.5.27.

## [0.5.27] - 2026-09-24

<a name="добавлено-4"></a>

### Added

- Structured diffs for `edit_file`, `write_file` and `delete_file`: path, change type, full patch and exact number of lines added and removed.
- General view of diff in confirmations and transcript: numbers of old and new lines, colors of additions and deletions, fragment headings and readable output at `NO_COLOR`.
- Scrollable confirmation preview with sticky buttons. Display is limited to 200 diff lines, indicating the number of hidden lines; long lines are limited without trimming the saved patch.
- In-session diff metadata restores file changes since `/resume` without adding interface data to model queries. Old sessions are compatible.

<a name="исправлено-12"></a>

### Corrected

- Successful file changes replace the temporary activity string with a viewable diff instead of disappearing from the transcript.
- Changes and rewrites with the same content do not create a bogus diff or undo record.
- With literal replacement, strings with `$&`, `$$`, and similar sequences are written exactly as specified.

## [0.5.26] - 2026-09-23

<a name="изменено-7"></a>

### Changed

- `/model` applies and saves the model immediately by Enter, closes the selection and updates the name in the header without going to the settings menu.
- The design of the Windows installer has been updated: a generated image of a metal cutter instead of programmatically drawn diamonds on the welcome and exit pages.
- The decorative asset generator and the old title bar have been removed; The picture is supplied as a ready-made file in 4× resolution for screens with scaling.
- Segoe UI font, proprietary installer and uninstaller icon, shorter texts and clear instructions for the first launch.


## [0.5.25] - 2026-09-23

<a name="исправлено-13"></a>

### Corrected

- In Windows full screen mode, the system blinking cursor is hidden under the tooltip bar, including on consoles where the Ink sequence to hide the cursor has no effect. When you exit, the original cursor visibility is restored.


## [0.5.24] - 2026-09-23

<a name="изменено-8"></a>

### Changed

- Removed duplicate line with model and path under input prompts. They remain in the starting block, and tooltips now occupy the bottom line of the interface.


## [0.5.23] - 2026-09-23

<a name="исправлено-14"></a>

### Corrected

- The input field is fixed to the bottom and when launched from a Windows shortcut/cmd: the absence of WT_SESSION no longer switches the application to classic mode. Fullscreen is enabled by default on all platforms; classic remains the clear setting.
- Scrolling is limited by the actual height of the posts: as long as the story fits in the window, the wheel and PageDown do not move the content; There is no scrolling below the last message.
- Trying to scroll up a short story no longer disables autofollowing future replies.
- Added checking for unchanged input position when starting, streaming, viewing history and clearing, as well as scrolling boundaries before and after messages appear.


## [0.5.22] - 2026-09-23

<a name="исправлено-15"></a>

### Corrected

- Scrolling now follows real terminal lines, rather than entire messages. Long answers and code blocks are available in their entirety, including the end of the threaded answer.
- Ribbon size is determined by the actual Ink layout: hyphens, borders, Unicode, and input height are no longer affected by estimates.
- Viewing history remains on the selected line during new messages and streaming; End returns tracking of the last response.
- Shift+wheel preserves scroll direction; viewing Ctrl+O supports line-by-line scrolling within long messages and opens in classic mode.
- Long input is limited in height and scrolls toward the cursor without pushing the status bar off the screen. The list of commands is adapted to the height of the window.
- On Windows, the window size is synchronized even when the resize event is missed; mouse capture is disabled before switching to the backup interface.

<a name="изменено-9"></a>

### Changed

- The starting cap is at the beginning of the story without a fixed take. The input field and status bar are docked at the bottom of the full screen mode.


<a name="добавлено-5"></a>

### Added

- Scroll with the mouse wheel (SGR 1006, only press+wheel without motion spam): speed `CHISEL_SCROLL_SPEED` 1..20 (default 3, like Claude's vim step), Shift+wheel - jerk half the screen; native selection when capturing - via Shift. Rollback: `CHISEL_NO_MOUSE=1` / `CHISEL_DISABLE_MOUSE=1`.
- Transcript pager Ctrl+O like Claude: full-screen feed view (`j/k`, arrows, PgUp/PgDn, `g/G`, Home/End, Ctrl+U/D, `{`/`}` by prompts, `/` + `n`/`N` search, `q`/Esc/Ctrl+O - back); The person who receives approval closes the pager himself.
- Legacy conhost without `WT_SESSION` (old Windows consoles): automatic classic instead of alt-screen - history in scrollback with native scrolling; boost `CHISEL_FORCE_ALT=1`.

## [0.5.21] - 2026-09-20

<a name="добавлено-6"></a>

### Added

- Full alt-screen like the new Claude Code (`/tui fullscreen`): separate buffer DEC 1049, fixed header `</> ChiselCode · модель · путь · версия` always on top, dialog ribbon with internal scrolling, input fixed at the bottom.
- Internal scrolling of the tape: PgUp/PgDn - half screen, Ctrl+U/D - ±10 lines, Home - top, End - return to input. Scrolling up pauses follow: new messages are accumulated in the `↑ N новых · End — вниз` pill, the viewport does not twitch.
- Rollback to scrollback: `CHISEL_ALT_SCREEN=0` or `CHISEL_NO_ALT_SCREEN=1`.
- Pure scroll helpers (`clampHideNewest`, `scrollPageStep`, `applyHideDelta`, `sliceTranscript`) are covered with tests, the scroll pill is covered with render tests.

<a name="изменено-10"></a>

### Changed

- The `модель · путь` status line has moved under the input (like the Claude dim footer), the scroll tooltip is in the pinned header; `/help` and README describe the internal scroll keys.
- `<Static>` was removed from the chat: in the alt-screen he pushed the live zone and provoked a complete clear every frame.

<a name="исправлено-16"></a>

### Corrected

- Ghosts of input boxes from the screenshot: width/height are taken only from Ink `useWindowSize` (Yoga and erasing dynamics are calculated using the same numbers), live syscall is only pushed into stdout up to `render()`.
- The hat no longer floats away: it is fixed on top, and is not printed into the ribbon.
- Hint and spinner - strictly one line `truncate-end`, the height of the dynamics is stable.

## [0.5.20-hotfix.2] - 2026-09-20

<a name="исправлено-17"></a>

### Corrected

- The starting block is again visible immediately at the entrance: the filler-indent calculated the height according to `stdout.rows`, and on conhost it is the height of the BUFFER (300+), and not the window - hundreds of empty lines were printed and the header flew far up from view. Now the height is taken only from the live syscall `getWindowSize()` (`liveWindowRows`), without it the filler is turned off. Tested with a frame dump in a buffer of 300 with a window of 30 and covered with tests.

## [0.5.20-hotfix.1] - 2026-09-20

<a name="исправлено-18"></a>

### Corrected

- The Windows installer is built again for versions with the suffix (`-hotfix`): NSIS `VIProductVersion` only accepts the numbers `X.X.X.X`, so the workflow now transmits `VERSION_NUMERIC` separately (the suffix is cut off, parts are padded with zeros); display names and versions remain complete.

## [0.5.20-hotfix] - 2026-09-20

<a name="добавлено-7"></a>

### Added

- The input is fixed at the bottom as in Claude Code: with a short dialogue, the filler-indentation (measuring zones via `useBoxMetrics`) adds empty space to the bottom edge of the window, with a long one, native scrolling works. The input field no longer disappears while the agent is running - the “I Think...” spinner is placed on a separate line above, so you can always type.
- The queue of follow-up requests as in Claude Code: Enter enters the queue during operation (visible by the line “In Queue (N)”) and leaves next in order, including skill calls. Pure helpers `computeFillRows`/`QueuedPrompt` are covered with tests.

<a name="исправлено-19"></a>

### Corrected

- Skill hints are also visible while the agent is working (needed to queue skills).
- README and comments are synchronized with scrollback mode (native scrolling/copying, Enter queue).

## [0.5.20] - 2026-09-20

<a name="изменено-11"></a>

### Changed

- TUI switched to classic Claude Code mode: regular terminal scrollback buffer instead of alternate screen. The starting block (art logo, model/path/version, tooltips) is printed once and floats up along with the dialogue - there is no longer a pinned header. Completed messages go to Ink `<Static>`: scrolling with the wheel and selecting/copying text - native terminal ones. The `/settings`, `/skills` panels and the setup wizard are drawn in the dynamic zone under the history without unmounting it.
- Custom scrolling has been completely removed: mouse wheel, Shift+↑/↓, Home/End, Esc-down, mouse-tracking (`src/ui/mouse.ts`), height estimate and transcript window mathematics. Along with them, the polling of the window size and frame clamps went away - Ink itself handles line wrapping. A dim status line `модель · ~/путь` has been added above the input (the context is always visible, like the Claude Code footer).
- `/help` and the hint under the input have been updated: the magazine is leafed through the terminal itself.

<a name="удалено"></a>

### Deleted

- Pinned header, alternate screen, internal scrollback and related tests: removed `Header`, line measurement (`expandLineRows`, `wrap*`, `estimate*`), `visibleTranscriptWindow`, `useLiveViewport`, `clampViewportToTerminal`, custom scroll tests. Net size helpers for `chisel doctor` (`resolveTerminalSize`, `syncTerminalSizeToStdout`, `describeTerminalSize`) are saved.

## [0.5.19] - 2026-09-20

<a name="изменено-12"></a>

### Changed

- Header logo - ASCII-art `<i>ChiselCode` in Coder Mini font with TAAG (patorjk): literally built into `src/ui/logo.ts` (only spaces and half-blocks `█▀▄`, monochrome). Art mode threshold: ≥76 columns and ≥20 lines.

<a name="исправлено-20"></a>

### Corrected

- Top padding in the header: the zero line is always empty (like `paddingTop` in OpenCode), block art no longer rests on the top edge of the window. Slim - 3 lines, art - 8 lines; The layout estimate considers the actual height.

## [0.5.18] - 2026-09-20

<a name="добавлено-8"></a>

### Added

- Pixel art ASCII logo `</> ChiselCode` in the header TUI: custom font 5x7, packaged in half-blocks (`█▀▄`, 7px → 4 terminal lines) - strictly monochrome, without animation or colors. New module `src/ui/logo.ts` with clean helpers (`logoPixelGrid`, `packPixelPair`, `renderLogoRows`, `LOGO_WIDTH`), covered with tests.

<a name="изменено-13"></a>

### Changed

- The header has become responsive like the multi-size logos of the Gemini CLI: on wide and tall windows (≥75 columns, ≥16 lines) - art logo + dim line `модель · ~/путь · vверсия` + separator (6 lines), on narrow/low windows - the previous slim line `</> ChiselCode · модель · путь · версия` (2 lines). The history estimate and scroll are calculated from the actual height of the header, there is no desynchronization. The brand mark everywhere in the header has been replaced from `◈` to `</>`.

## [0.5.17] - 2026-09-20

<a name="изменено-14"></a>

### Changed

- The TUI header has been redesigned in the style of the top CLI (OpenCode/Codex/Claude Code): the neuroslope animation (running impulse `●`, flashing spark-chisel with cyan/yellow/magenta tint) and multi-colors have been removed. Now a static monochrome: the `◈ ChiselCode` brand is bold in the default color of the terminal, the model is in a regular style, the path and version are dim, the separator is thin dim in full width. Without the `useAnimation` tick, the full-screen frame on Windows/conhost does not redraw or flicker. The provider has been removed from the header (visible in `/status`), format: `◈ ChiselCode · <model> · <~/cwd> · v<version>`. Pure helpers `formatHeaderTitle`/`headerSeparator` are covered with tests.

## [0.5.16] - 2026-09-20

<a name="исправлено-21"></a>

### Corrected

- The label icon is larger: the transparent fields of the photo are cut off, the brand fills the entire tile. The installer resets the Explorer icon cache (SHChangeNotify) after creating the shortcuts, otherwise Windows would show the old diamond from the cache.

## [0.5.15] - 2026-09-19

<a name="исправлено-22"></a>

### Corrected

- Tofu squares instead of symbols: spark tools and caps `⟡` (a rare math block, not in conhost fonts) were replaced by `◆`, braille spinner `⠋…⠏` - by circles `◐◑◒◓`. All interface glyphs are now from Geometric Shapes - they are in any console font.

## [0.5.14] - 2026-09-19

<a name="изменено-15"></a>

### Changed

- Redesign of the magazine on Codex/OpenCode/Claude Code techniques: the user’s message is a filled block with the prefix ❯, the assistant’s response is with a left accent line, the tool call is gutter “⟡ detail verb” with a bold verb in the color of the operation. There is now a project folder in the header (~/…), hotkeys under the input are with bold keys, a blank screen prompts Shift+Enter/Tab/wheel. The height estimate mirrors the new render one to one (the bubble is already 2 cells, the line is already a cell).

## [0.5.13] - 2026-09-19

<a name="исправлено-23"></a>

### Corrected

- Labels icon: all sizes icon.ico (16/32/48/256) - from the photo of the logo (small - slight unsharp against soap, no hand-drawn graphics). The installer resets the Explorer icon cache (SHChangeNotify) after creating the shortcuts, otherwise Windows would show the old diamond from the cache.

## [0.5.12] - 2026-09-19

<a name="добавлено-9"></a>

### Added

- The official ChiselCode logo is a chisel between the code brackets (`installer/assets/logo.png` with a transparent background, source - `logo-source.png`). The icon for shortcuts, installer and “Add and remove programs” (`icon.ico` 16/32/48/256) is assembled from it by the `installer/assets/make-logo.ps1` script. The logo is also in the header README.

## [0.5.11] - 2026-09-19

<a name="исправлено-24"></a>

### Corrected

- The journal scrolling is line-by-line, like in a browser: offset is now in terminal lines, not in entries. Wheel - a quarter of the visible height, Shift+↑/↓ - exactly the line, Home/End - edges. Responses above the screen are read in parts (the window borders are cut with a slice with the same id), previously high entries were skipped entirely and their middle was invisible.
- The wheel no longer flickers: SGR flick events accumulate for 40 ms and are reset in one frame (change of direction is instantaneous, jump is no further than the screen).
- Sticky-bottom: a new message and streaming chunks do not pull the reader up and down - the window stands, nailed to the bottom, following the new one as before.
- The height estimate has been rewritten into an exact scan (expandLineRows = render length): wrapping by words and cells (CJK - 2), prefixes only in the first line, markdown on visible text without markup, tooltips - exactly a line per point, the cursor “█” and the stopwatch “I Think...” are taken into account with an upward margin. The hint is reserved for the worst case scenario - the scroll does not move the footer.
- Double prefixes “✗ ✗ …” and “⚠ ⚠ …” in the magazine (cli sent the text with a prefix, view added its own).

## [0.5.10] - 2026-09-19

<a name="добавлено-10"></a>

### Added

- Living hat: a spark chisel produces sparks (◈↔⟡ with a shimmer of color), and a light pulse runs along the separator. Everything is on one tick of the standard `useAnimation` Ink (180 ms) - there are no unnecessary redraws. The height of the header is the same (2 lines), the width of the lines is exactly the width of the window, so the history estimate and the Ink line counter on Windows do not suffer. Clean helpers (`headerMarkFrame`, `pulseSeparatorParts`, `animatedSeparator`) are covered with tests.

## [0.5.9] - 2026-09-19

<a name="исправлено-25"></a>

### Corrected

- The input is again pinned to the bottom as in Claude Code: the main view is back to a full-screen frame (`height={rows}` + nailed header + magazine + footer). Every frame is full screen - Ink on Windows does a full clear instead of line-by-line erasing, ghost input frames from v0.5.8 no longer move out.
- Removed Ink `<Static>` from the main view (remained the worst of both worlds in `alternateScreen`: no scrollback, no full-clear) along with manual clearing of `\x1b[2J\x1b[3J\x1b[H`, which threw off the line counter.
- Returned journal scrolling with the mouse wheel (SGR filter `mouse.ts`), line by line Shift+↑/↓, Home/End - beginning/end, Esc - back to input. Scroll and Ctrl+C work even while the assistant is busy.
- Fixes v0.5.8 saved: guard repeated `/update`, check for installer presence in release, pause rendering before exit, Russian keyboard `y/н`, `n/т`.

## [0.5.8] - 2026-09-18

<a name="изменено-16"></a>

### Changed

- The journal is like in Claude Code: instead of manual windowed scrolling, the history goes to the native scrollback of the terminal via Ink `<Static>` - the wheel/trackpad scrolls proportionally, the text is selected with the mouse. Custom SGR mouse mode and `mouse.ts` have been removed. There is no longer a nailed header: the brand is printed into history at start, after `/clear` and when changing service/model; `/clear` really cleans the screen. The PageUp/PageDown/Home/End/Esc keys for scrolling have been removed (scrolling through the terminal itself).

<a name="исправлено-26"></a>

### Corrected

- The list of services in `/settings` no longer merges into a mess: the tooltip is shown only for the service highlighted in cyan with the `└─` marker (like the descriptions of command tooltips), the height of the list is stable.
- `/update` is repaired in batches: before downloading, the presence of the installer in the release is checked (instead of a bare 404 - “it’s being built, try again later”); downloading is streamed onto the disk rather than stored in memory; repeated `/update` during active politely refuses instead of freezing; the final lines have time to be drawn before exiting.
- Confirmation `y/n` understands the Russian layout (`н`/`т`), in simple mode the typo `д` → `н` has been corrected.
- Journal scrolling and Ctrl+C work while the assistant is busy (the behavior is the same on modal screens).
- Version comparison understands prereleases (`0.5.8` is newer than `0.5.8-beta`), the version with the `v` prefix no longer gives `vv…`/404, the GitHub limit API is explained in the error text.
- Launching the installer reports a clear error if the file does not start (antivirus, no rights), and does not crash silently.
- `/update` in simple text mode now also installs the update (check → confirmation → download → silent installation), and not just checks.
- The silent installer does not restart the old binary if the `chisel.exe` replacement fails (the file is busy for more than 10 seconds).

## [0.5.7] - 2026-09-18

<a name="исправлено-27"></a>

### Corrected

- Garbage in the input field when scrolling with the wheel: SGR mouse sequences are now cleared by a filter between stdin and Ink (the wheel is in scroll mode, clicks are swallowed), only the keyboard gets into the input.
- The counters “… ↑ N more records above” / “… ↓ N more records below” have been removed: the entire viewport is given over to the content, with a slight overflow you can see everything at once. Back down - Esc (the footer tooltip changes to "Esc - down" while the magazine is scrolled).
- The freezing `gh release upload` no longer hangs the release: loading occurs with a timeout of 300s and up to 3 attempts on all platforms.

## [0.5.6] - 2026-09-18

<a name="изменено-17"></a>

### Changed

- `skill-creator` has been completed to the full cycle: clarification of intent, interview, draft SKILL.md with a “persistent” description, anatomy of a skill and progressive disclosure, safety, style of instructions, testing on 2–3 prompts with a baseline comparison, iterations based on feedback and manual optimization of the description. Everything is adapted for ChiselCode: without subagents and external scripts, new skills - only in your personal folder.

<a name="исправлено-28"></a>

### Corrected

- Loading assets into a release with `--clobber`: rerunning the build does not crash if the file is already partially loaded (Windows build v0.5.5 stuck on upload and was repaired by rerun).

## [0.5.5] - 2026-09-18

<a name="добавлено-11"></a>

### Added

- Scrolling through the log with the mouse wheel (SGR terminal mode is turned on for the duration of the session and turns off when exiting).

<a name="удалено-1"></a>

### Deleted

- Flipping through the magazine via PgUp/PgDn (replaced by a wheel; line by line - Shift+↑/↓, start/end - Home/End).

<a name="изменено-18"></a>

### Changed

- `skill-creator` is called again as command `/skill-creator`.

## [0.5.4] - 2026-09-18

<a name="добавлено-12"></a>

### Added

- Using skills through the mini-menu `/skills`: Enter enables the skill for the entire session (instructions are attached to each request as a marked block, `●` is active), repeated Enter disables it. The log contains only short requests; with `/resume` the instructions are hidden.
- The `user-invocable: false` flag in frontmatter hides the skill from slash commands: `skill-creator` is now only in the directory and `/skills` is not called as a command.

<a name="изменено-19"></a>

### Changed

- Personal skills folder for all projects: `%LOCALAPPDATA%\ChiselCode\skills\<имя>\` (Windows) - ALL new skills are saved only there; reading - from there plus project and general sources.

## [0.5.3] - 2026-09-18

<a name="добавлено-13"></a>

### Added

- The /model command now selects a model interactively from those available by API: the list is adjusted to the current service, address and entered key, the current model is the first with the mark ✓, the rest are in alphabetical order. Arrows - navigation, print - search in the list, Enter - select; an empty search enters what was typed as its model, the line “Enter manually” is a free input. If the list is not available (no key, no network) - immediately manual input with the reason, without a dead end.
- The skill system is like in Claude Code (open standard Agent Skills) instead of its own markdown commands: skill - a folder with `SKILL.md` (frontmatter `name`/`description` + instructions) and optional `scripts/`, `references/`, `assets/`. The agent sees the catalog of skills in the system prompt and opens the required `SKILL.md` when the task matches the description; manually - call `/имя args` and browser `/skills` (list, arrows, Enter - details). Sources: `.chisel/skills/` project → `.agents/skills/` (general standard) → `skills/` next to the config → built-in (`/review`, `/commit`, `/skill-creator`).

<a name="удалено-2"></a>

### Deleted

- Custom slash commands from `.chisel/commands/*.md` (replaced with skills; the installer cleans the legacy folder `commands/`).

## [0.5.2] - 2026-09-17

<a name="исправлено-29"></a>

### Corrected

- Selecting a command using arrows as in Claude Code: ↑/↓ moves the highlight in the list of hints, Tab accepts the highlighted one, Enter on a prefix accepts a command and sends it on an exact match, Esc closes the list. Commands with arguments (/cwd, /resume, your own) are preceded by a trailing space. Removed the old Tab loop via completeRef.
- The text of the neuron’s response moves out: the entire onText stream goes into one unfinished line via appendToLast - the first chunk is no longer recorded as a separate entry (single “I”/“The” on the screen). The result.text fallback is now only when there was no text at all, without duplicates after the instruments.
- Hints in /settings: the "Enter - open" double in the header has been removed, there is a different footer for each screen (input - without the false "↑/↓ - select", busy - "Wait..."), the provider's hint is also visible for the selected one (the height of the list is stable), the █ cursor is visible in the input fields, the error is cleared when navigating and printing, the menu index is clamped when changing provider.

## [0.5.1] - 2026-09-17

<a name="изменено-20"></a>

### Changed

- Entering commands has become predictable and unloaded: Enter always sends what you typed (there is no longer a hidden “add instead of send” - only Tab complements), Tab follows the prompts in a circle, substituting the highlighted one. A maximum of 6 hints are visible (the rest are marked with a counter “...and N more”), the description is only for the highlighted line. A typo in the command answers "Perhaps you meant /name?" instead of the dead-end “Unknown command”.

## [0.5.0] - 2026-09-17

<a name="добавлено-14"></a>

### Added

- Your own slash commands from markdown files: the file name gives the name (`review.md` → `/review`), the body is the prompt template, `$ARGUMENTS` substitutes the arguments, the header `description:` is the description. Sources by priority: `.chisel/commands/` of the project → `commands/` next to the config → built-in from the installer (`/review`, `/commit` out of the box). Built-in commands cannot be overridden; a short `/имя args` is visible in the log; tooltips and `/help` (the “Custom commands” section) pick up new files immediately.
- The installed client has been expanded: `commands/` with examples, `LICENSE.txt`, `README.txt` with a folder map. The uninstaller deletes exactly the installed files - the user’s commands survive the deletion.

## [0.4.0] - 2026-09-17

<a name="изменено-21"></a>

### Changed

- The `/update` command updates in one step: check → confirm y/n → download → silent installation without windows (`/S`) → the application itself restarts with the new version. You no longer need to download anything manually and click on the wizard (the `/S` flag is fixed by the constant `NSIS_SILENT_ARGS` and is covered by the test).
- The Windows installer is dressed up: a proprietary dark theme with a cyan diamond (header, welcome screen, application/installer/shortcuts icon - assets are generated by `installer/assets/generate-assets.ps1`), a Russian wizard with clear texts, the “Run ChiselCode” option at the end, HiDPI support. During a silent update, the installer waits for the file to be released (up to 10 seconds - the application is just closing), in extreme cases, it postpones the replacement until the reboot; After the replacement, it opens the updated application itself.

## [0.3.2] - 2026-09-16

<a name="изменено-22"></a>

### Changed

- The settings (`/settings`) have become clearer: the item **“🔑 API-key”** has been added - the key is now entered directly in the settings using a mask (previously it could only be entered through a complete restart of the wizard, which is why the connection check dropped from 401 on someone else’s key); the line shows the status - “saved ✓” / “not entered”. Each service in the list has a one-line description (what you need: key/address/model), the items are renamed according to their meaning (“Save and apply”, “Close without saving”), the test button honestly says that it tests the values ​​​​from the screen. An entered but not yet saved key is involved in both verification and saving (only the link is written to the config, the key itself is written to the encrypted storage); when changing the service, the unentered key is reset so that someone else’s key does not go in the wrong place.

## [0.3.1] - 2026-09-16

<a name="добавлено-15"></a>

### Added

- New service in the settings - **AgentRouter** (single gateway to Claude, GPT, DeepSeek, GLM with one key): item `5` in `chisel setup`, item in `/settings`, flag `--provider agentrouter`, line in `chisel doctor`. The address `https://agentrouter.org/v1` is substituted itself (`/v1` is added to the bare host - without it the gateway gives HTML to the main one), the default model is `claude-opus-5` (free line: the gateway identifiers change, the source of truth is the account console), the key `sk-...` from agentrouter.org/console/token - plus support `AGENTROUTER_API_KEY` from the environment. Repeat with `max_tokens` at 400 is enabled and for AgentRouter (Claude models behind the gateway understand only this parameter name), the “Check connection” button honestly reports if the model is not in the gateway list.

## [0.3.0] - 2026-09-16

<a name="исправлено-30"></a>

### Corrected

- The interface moves out at fullscreen/resize without subsequent input - the real reason was found and eliminated: the installers assembled on Bun 1.2.22, which on Windows conhost is completely blind to changing the window size (measured: 30 seconds after resize - not a single event `resize`, `getWindowSize()`/`columns`/`rows` are forever stuck on old size; it was fixed only by reading stdin when a key is pressed - conhost adds `WINDOW_BUFFER_SIZE_EVENT` to the input queue). The assembly has been transferred to Bun 1.4.2, where resize delivery is instantaneous (event in the same millisecond) - the frame is rebuilt itself, without input.
- Insurance on the application side: Ink's resize notification is tied to the ref flag of the last notified size (`isViewportSizeChanged` + `lastNotifiedRef`), and not to comparison with the `stdout` fields - the silent synchronization of the render path can no longer “eat” the notification, polling once every 500 ms finishes off the lost OS event.

## [0.2.33] - 2026-09-16

<a name="исправлено-31"></a>

### Corrected

- Interface shrinks at fullscreen/resize without subsequent input: Ink's resize notification is now tied to the ref flag of the last notified size (`isViewportSizeChanged` + `lastNotifiedRef`), and not to comparing the live size with the fields of `stdout.columns/rows`. The quiet synchronous render path (`emitResize=false`) wrote a fresh size there without an emitter - and the old comparison saw `changed=false` and swallowed the notification: the Yoga Ink root and line counters remained stale until the first input. Now Ink receives the standard path `resized()` (clear when narrowing + layout recalculation + redrawing) with each real size change, polling once every 500 ms insures a lost OS event.

## [0.2.32] - 2026-09-16

<a name="исправлено-32"></a>

### Corrected

- The header is visible immediately upon launch through the shortcut: the frame takes the minimum of the live TTY and the Ink size (previously, the live priority when “setting” the console size after synchronous pre-rendering gave a frame wider than the stale root of Ink - the header went beyond the top edge before the first input). The lagging root Ink is caught up with the forced `resize` from the effect (outside the render path, re-entrant is safe) - the full screen opens itself in a couple of frames, without entering text.

## [0.2.31] - 2026-09-14

<a name="добавлено-16"></a>

### Added

- Diagnostics of the terminal size in `chisel doctor`: the “Terminal” line shows the live size, raw `stdout.columns/rows`, syscall `getWindowSize()` and the presence of TTY - it shows whether the runtime is lying (for example, the conhost buffer height is 3000 instead of the window height). Needed to catch residual synchronization when starting through a shortcut.

## [0.2.30] - 2026-09-14

<a name="исправлено-33"></a>

### Corrected

- Removed the re-entrant renderer, which itself caused an eternal out-of-sync: `syncTerminalSizeToStdout()` no longer emits `resize` in the React render path (TuiApp calls it from `emitResize=false`) - the Ink subscriber worked synchronously in the middle of the render and spoiled the line counter of `log-update` on each resize. The emitter remained only outside the rendering (poll `useLiveViewport`, synchronized to `render()`), where it is safe and gives a regular clear when narrowed.
- The `chisel setup` master also warms up the size to `render()` - on full screen it no longer starts narrow from cached 80x24.

## [0.2.29] - 2026-09-14

<a name="исправлено-34"></a>

### Corrected

- The full screen is finally full width from the first frame: the live syscall `getWindowSize()` has become the primary source of size (previously the cached `stdout.columns` won, stuck at 80x24), and the new `syncTerminalSizeToStdout()` pushes the live size back to `process.stdout` before creating the Yoga root Ink - the root layout has been moved from `width="100%"` to explicit `width={columns}`, so the header, separator and input field immediately occupy the entire window, and not half on the left.
- Distortion before the first text input has been removed: the size is polled synchronously during each render (entering a character immediately recalculates the frame, does not wait 500 ms for polling), and after synchronization `resize` is emitted so that Ink performs a regular clear when narrowing even when Bun did not send the event itself - the transition frame is never wider than the live window.
- The header is visible immediately upon entry: `startTui()` synchronizes the size to `render()`, the history/footer estimate is calculated from full-screen columns from the first frame - nothing is overwritten or “aligned” only after input.

## [0.2.28] - 2026-09-14

<a name="исправлено-35"></a>

### Corrected

- Fixed distortion of the entire interface when resizing the window: the frame is no longer wider or taller than the live terminal window. The new pure function `clampViewportToTerminal()` takes the minimum viewport and synchronous size from the same stdout that Ink sees - the resize transition frame can only be narrower (a safe empty edge for one frame), but not wider: before, narrowing the window (120 → 80) drew a frame 120 wide, the terminal transferred long lines itself, Ink's line counter was out of sync - and then every frame erased the wrong number of lines, the interface “floated” forever.
- Root layout moved to `width="100%"` instead of fixed width from state: frame width is always equal to the width of Ink's Yoga root, legacy state can't push output off window edge.
- Window size polling has been accelerated from 2000 ms to 500 ms (cheap field reads TTY only, no child processes): the missed resize event in Bun/Windows is picked up almost immediately, and the clamp makes intermediate frames safe.

## [0.2.27] - 2026-09-14

<a name="изменено-23"></a>

### Changed

- Redesign of TUI in the spirit of Claude Code / OpenCode: proprietary prompt `❯` instead of `›` everywhere (input, history, tips, settings, setup wizard, text fallback).
- Tool calls in the log are highlighted by category: reading/searching - cyan, file changes - yellow, shell - magenta, git - blue.
- The selected command prompt item and settings menu is highlighted in inversion, like the top CLI.
- `/help` regrouped into sections (Session / Project / Application) with aligned columns; `/status` - neat dashboard with aligned values ​​and session name in quotes.
- Single brand sign `◈` in TUI and setup wizard; the empty state shows a two-line tooltip.

## [0.2.26] - 2026-09-14

<a name="исправлено-36"></a>

### Corrected

- The header is again always visible and occupies exactly two lines: the first line is assembled as a single inline text with trimming, so a long service/model on a narrow or full-screen window does not bloat the header and does not shift the story estimate.
- Full screen no longer breaks the layout: polling the window size via spawn `powershell` ([Console]::WindowWidth/Height) was killed - it blocked the interface, slowed down each poll and increased the frame size, which is why the header went beyond the top edge. The size is read only by cheap sources (stdout, `getWindowSize`, env) with a fallback option Ink; the Console source is left only as an extreme fallback and never overlaps the live size.
- The blank Start screen no longer looks broken, with a prompt below the header showing "Type a task and press Enter - or /help for a list of commands."

## [0.2.25] - 2026-09-14

<a name="изменено-24"></a>

### Changed

- Bun runtime-specific code has been removed (`Bun.Glob`, `Bun.write`): a new module `src/utils/fs-scan.ts` on pure `node:fs`/`node:path` with the same semantics - under Bun it works as before, under Node 22+ it will also work.
- The window size TUI is reduced to a pure function `resolveTerminalSize()` with priority of the visible Windows console window and covered with tests; the first frame will no longer spawn processes.

## [0.2.24] - 2026-09-14

<a name="изменено-25"></a>

### Changed

- Starting hints when starting TUI have been removed: the story starts empty, the service and model are already visible in the pinned header, the hints remain in `/help` and the hotkey line.

<a name="исправлено-37"></a>

### Corrected

- Full screen mode on Windows/conhost: window size is read directly via `stdout.getWindowSize()` with a subscription to `resize` instead of one `useWindowSize()` Ink, which gave 80x24 - the frame is no longer drawn on top with a black void at the bottom, the input is pushed to the bottom at any size and maximizing the window.

## [0.2.23] - 2026-09-14

<a name="добавлено-17"></a>

### Added

- Live chat sessions: the agent remembers previous messages - each response continues the same session with a full history. New commands `/new` (new session), `/sessions` (list of project sessions), `/resume <номер>` (return with history replay in view); `/clear` now also starts a new session. `/status` shows the session name, short id and context tokens. The names of the sessions are from the first message. It also works in plain text mode.

## [0.2.22] - 2026-09-14

<a name="добавлено-18"></a>

### Added

- The `/update` command now updates the application: check release → confirm y/n → download installer → run installation and exit. On Windows with the binary installed - fully automatically; on macOS/Linux - downloads the file and displays the installation command; when launched from source, it prompts `git pull` and a link to the release.

## [0.2.21] - 2026-09-14

<a name="добавлено-19"></a>

### Added

- Button “⇄ Check connection” in `/settings`: checks the key, address and list of models from the provider and shows the exact reason instead of “does not work” (401 - key, 404 - address with a hint about `/v1`, no model in the gateway list).

<a name="исправлено-38"></a>

### Corrected

- New parameters `thinking: adaptive` and `output_config` are no longer sent to compatible Anthropic gateways (including AgentRouter): only the official API knows them, and the gateways responded with 400 to the entire request.

## [0.2.2] - 2026-09-13

<a name="исправлено-39"></a>

### Corrected

- Fixed work through the AgentRouter gateway (`https://agentrouter.org`): `/v1` is automatically added to the OpenAI-compatible address with a bare host (without it, `/chat/completions` returned HTML as the main one instead of API), explicit paths are not affected; for an Anthropic-compatible address, on the contrary, the tail `/v1` is removed (otherwise SDK would go to `/v1/v1/messages` → 404). Normalization is applied both when saving settings and at the adapter level - it covers the CLI, config and TUI flags.
- Compatible OpenAI gateways: with 400 for the token limit parameter, the request is repeated once with a different parameter name (`max_completion_tokens` ↔ `max_tokens`) - some gateways accept only one option.

## [0.2.1] - 2026-09-13

<a name="исправлено-40"></a>

### Corrected

- Fixed a crash when selecting “↺ Go through setup again” in `/settings`: the setup wizard now opens inside the same TUI screen, without unmounting the interface and re-`render()` Ink in the same process. After configuration is completed, the service, model and address API are applied to the current session, the result is visible as a line in the log; canceling with Ctrl+C returns to the chat.
- The list of settings has been hardened: the selection index is clamped when changing a service (the “Address API” item is only available on compatible providers), the service selection starts correctly from the first option.

## [0.2.0] - 2026-09-13

<a name="добавлено-20"></a>

### Added

- Command `chisel update`: checking the new version via GitHub Releases (`--json` for scripts) with a hint of the installer file for the current OS; `/update` and `/doctor` are available in TUI.
- The summary line after each response in TUI: time, tokens, cost and short session (`✓ Готово за 12с · 1 234 токенов · $0.012 · сессия abc12345`).
- Human-readable log summaries of tool calls (`read_file src/cli.ts (строки 11–60)`, `$ bun test (в tests)`) instead of raw JSON.
- Panel `/status` in the form of a dashboard with a header, session context and hints for the following commands.
- Premium details of TUI: version in a fixed header, color headers by level, diff highlighting in code blocks (`+`/`-`/`@@`), bold inline code, icons of settings items, progress steps (`●●○○`) and provider hints in the setup wizard, tone type `success`.
- Premium one-shot mode: named tool cards (`⟡ [+] Запись файла …`), color `✓/✗/⚠` (respects `NO_COLOR` and pipe, `--json` unchanged).
- Premium `chisel doctor`: header with version and `✓/✗` statuses for each line.

<a name="изменено-26"></a>

### Changed

- Help `/help` has been rewritten as a panel with sections and all commands.
- The CLI version is included in a single module `src/version.ts`.

## [0.1.21] - 2026-09-13

<a name="исправлено-41"></a>

### Corrected

- Fixed TUI "sliding" and log hole: footer height estimates now take into account hotkey, tooltip, and spinner line wraps, and error/warning prefixes are included in line estimates - Yoga no longer collapses random history lines to zero on overflow.
- History lines and scroll indicators are secured from collapsing (`flexShrink={0}`): in case of inaccurate estimates, the overflow is cut from the bottom, not in the middle of the log.
- Scroll as in Claude Code with the input pinned to the bottom: PgUp/PgDn - page by page, Shift+↑/↓ - line by line, Home/End - start/end, Esc - return down to the input.

## [0.1.20] - 2026-09-13

<a name="исправлено-42"></a>

### Corrected

- Full adaptation of TUI to the width of the window and full screen as in Claude Code: a fixed full-width header with a dynamic separator, the input field and confirmation are pressed to the bottom at the full width and grow upward, the text is flipped when resizing without “sliding out” the input line.
- Accurate height estimates taking into account borders, padding and prefixes (input, confirmation, markdown with code/lists/headings), viewport normalization and full-width separators in history and markdown.

## [0.1.19] - 2026-09-12

<a name="исправлено-43"></a>

### Corrected

- Fixed frame deformation and incomplete redrawing of TUI after maximizing the window: the screen uses native `useWindowSize()` Ink instead of the competing resize handler and is not forced to remount each time the size is changed.
- Nested percentage frame widths have been removed: the bottom panel, tooltips, input and settings are now stretched with a single flex-layout without going beyond the borders of the terminal.

## [0.1.18] - 2026-09-12

<a name="исправлено-44"></a>

### Corrected

- The bottom input panel, command prompts, and confirmation prompt now span the entire width of the terminal.
- The size of TUI is reliably synchronized after maximizing, restoring and changing the Windows Terminal window; the frame is remounted with the current dimensions.
- The history in the alternate screen can be viewed without the terminal scrollback: PageUp/PageDown scrolls through the magazine, Home/End goes to the beginning and end; new messages return viewing to the last entry.

## [0.1.17] - 2026-09-12

<a name="исправлено-45"></a>

### Corrected

- Interactive TUI now uses native alternate screen Ink 7: while ChiselCode is running, the terminal scrollback is unavailable, and after `/exit` or Ctrl+C the original screen is restored.
- The TUI frame is limited by the physical size of the terminal: the history is clipped in a separate area, and multi-line input, command prompts and confirmation prompts are anchored at the bottom and are correctly recalculated when the height or width of the window is changed.

## [0.1.16] - 2026-09-12

<a name="изменено-27"></a>

### Changed

- Full-screen mode is like in Claude Code: the application owns only the current screen and does not write anything to the terminal scrollback - there is nothing to scroll through and there is no need to scroll, the picture is stable and does not “move out”. The tail of the story is shown, fitting into the screen; above it is an indicator “... ↑ N more entries above (screen full).” The input field is always at the bottom edge of the window; The frame height is recalculated during resizing.
- Estimate the height of markdown responses (headings, lists, code in boxes, line breaks) for accurate clipping.

## [0.1.15] - 2026-09-12

<a name="исправлено-46"></a>

### Corrected

- Reversal of “pressing” the input through a fixed viewport height from v0.1.14: the combination of `<Static>` with a dynamic frame on the entire screen broke the cursor positioning in Ink - the text was duplicated and “moved”. The reliable Claude Code scheme has been returned: a small dynamic zone (streaming tail + input) is always at the bottom of the output, the history goes into the scrollback; as soon as there is more content than the screen, the input ends up at the bottom edge of the window.
- The preview in the confirmation panel is limited to 12 lines to prevent the dynamic area from becoming bloated.

## [0.1.14] - 2026-09-12

<a name="исправлено-47"></a>

### Corrected

- The input field is anchored to the physical bottom edge of the terminal window, just like in Claude Code: the root layout occupies the entire height of the viewport, and the stretch gap pushes the input and confirmation panel to the bottom at any history size. A long streaming response when the screen overflows spills the finished part into the scrollback, leaving a tail above the input; the height is tracked when the window is resized.

## [0.1.13] - 2026-09-12

<a name="исправлено-48"></a>

### Corrected

- Crazy bugs in the Windows installer: the assembly has been translated to Unicode (`Unicode true`, script in UTF-8 with BOM) - Russian text on the components page and in the descriptions is displayed correctly.

## [0.1.12] - 2026-09-12

<a name="добавлено-21"></a>

### Added

- “Desktop shortcut” option in the Windows installer (components page, disabled by default).
- Installers for macOS (`.pkg`, arm64/x64 - install `chisel` in `/usr/local/bin`) and Linux (`.deb`, amd64).
- Input is like in Claude Code: the history goes to `<Static>` and scrolls up, the input field is always at the bottom; the streaming response lives separately and is transferred to the story upon completion; command hints appear above the input field; brand header is the first line of the story.

<a name="изменено-28"></a>

### Changed

- Releases contain installers only (Windows `.exe`, macOS `.pkg`, Linux `.deb`); individual binaries are no longer published.

## [0.1.11] - 2026-09-12

<a name="добавлено-22"></a>

### Added

- Beautiful TUI: markdown rendering of responses (headings, lists, quotes, framed code, links), branded header with provider and model, animated “I think...” indicator with stopwatch, framed confirmation panel, framed input field with placeholder and visible cursor, colored tone bars (user/tools/errors).
- Setup wizard in a frame with step indicator and highlighted options.

## [0.1.10] - 2026-09-12

<a name="исправлено-49"></a>

### Corrected

- Installer build: paths to LICENSE and EXE in `installer/chiselcode.nsi` are set via `${__FILEDIR__}`, since makensis resolves relative paths from the script folder. Release v0.1.9 was released without `ChiselCode-Setup-*.exe`; The installer is published starting from v0.1.10.
- Tests `resolveProjectDir`: comparison with `realpath`, since tmpdir can contain symlinks (`/var` → `/private/var` on macOS, short names 8.3 on Windows).

## [0.1.9] - 2026-09-12

<a name="добавлено-23"></a>

### Added

- The Windows installer `ChiselCode-Setup-<версия>.exe` in each release: installs without administrator rights in `%LOCALAPPDATA%\ChiselCode`, adds `chisel` to the custom PATH, creates shortcuts in the Start menu and an uninstaller.
- Chat command `/cwd <путь>`: change project folder without restarting - you can run `chisel` from anywhere and simply specify the path to the project or file in the chat. Without arguments, shows the current folder; the new folder starts a new session.

## [0.1.8] - 2026-09-12

<a name="исправлено-50"></a>

### Corrected

- Fixed `chisel-windows-x64.exe` instantly closing on startup: the root command now declares an argument of `[prompt...]`, so `chisel "задача"` no longer crashes with `too many arguments`, and launching with no arguments opens TUI instead of crashing with an options object instead of a prompt.
- The window no longer disappears without a message: on Windows, when launched by double-clicking (parent - Explorer), the program waits for Enter before exiting, and fatal errors always show a hint about launching from PowerShell. The `--pause` / `--no-pause` flags control the pause manually.
- Added text fallback mode: if Ink cannot enable raw mode in a stripped-down console, a simple line-by-line interface is enabled (input, `/help`, `/status`, `/exit`, confirmation `y/N`), and the setup wizard works through regular questions.

## [0.1.7] - 2026-09-12

<a name="добавлено-24"></a>

### Added

- `anthropic-compatible` mode for proxies that implement Anthropic Messages API: `POST /v1/messages` with Bearer token, separate base URL and model.
- Fourth variant `chisel setup` and configuration `/settings` for Anthropic-compatible API.

## [0.1.6] - 2026-09-12

<a name="добавлено-25"></a>

### Added

- Claude Code-like shortcut commands in interactive mode: `/help`, `/clear`, `/settings`, `/model`, `/status`, `/exit` with hints and auto-completion according to `/`.
- Compact safe menu `/settings` for changing the service, model and address of a compatible API without displaying the key.
- Multi-line input editor: Enter - send, Shift+Enter - new line, ↑/↓ - query history, Tab - add command.

<a name="изменено-29"></a>

### Changed

- Changes to the model, service and API address from the settings are applied to the next requests of the current session.

## [0.1.5] - 2026-09-12

<a name="исправлено-51"></a>

### Corrected

- Retry the request once if the OpenAI-compatible server successfully completed a response without text, instead of showing the internal status `completed`.
- Recognize common thread reasoning fields without showing private reasoning as the final answer.
- Show clear diagnostics if the service still does not return the resulting text.

## [0.1.4] - 2026-09-12

<a name="добавлено-26"></a>

### Added

- Step-by-step initial setup, command `chisel setup` and diagnostics `chisel doctor` without revealing secrets.
- Automatically starts configuration in interactive mode if the API key is not specified.
- A guide to getting started and solving problems in Windows for beginners.

<a name="изменено-30"></a>

### Changed

- The greeting and confirmation requests are translated into Russian online.
- If there is no API key, the configuration command is shown.

## [0.1.3] - 2026-09-11

<a name="исправлено-52"></a>

### Corrected

- An optional Ink development tools dependency is included in the standalone build dependency graph.

## [0.1.2] - 2026-09-11

<a name="исправлено-53"></a>

### Corrected

- The package scripts run the version of Biome pinned in the repository instead of dynamically loading the formatter.

## [0.1.1] - 2026-09-11

<a name="исправлено-54"></a>

### Corrected

- Asynchronous tool errors are converted to structured results and do not interrupt the agent loop when constraints are violated.

## [0.1.0] - 2026-09-11

<a name="добавлено-27"></a>

### Added

- CLI agent for working with Bun/TypeScript code with the Ink terminal interface and single request mode.
- Connecting Anthropic, OpenAI and OpenAI-compatible services.
- Tools for files, search, command line and Git, limited to the project and equipped with commit previews.
- Persistent sessions, context assembly, credential backup, and JSON output.
- Unit and integration tests, formatting checks and release automation.
