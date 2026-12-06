<a name="план-запуск-выбор-проекта-и-контекст-приложения"></a>

# Plan: Startup, Project Selection, and Application Context

[Materials for participants](../README.md) · [Architecture](../../architecture.md) · [First launch](../../getting-started.md) · [Working copies](../../worktrees.md)

Status: original plan as of October 28, 2026. The basis is the sources of `a870a4a674f24c75374b1c22cd9f2d95cab9cfaa` and testing the behavior of CLI 0.6.43. The implementation was first released in CLI 0.6.44: [accepted solution](../../architecture/project-startup.md), [checks and release restrictions](../reports/release-0.6.44.md). The original observations, target architecture, and acceptance criteria are stored below; The boundaries of actual inspections are indicated in the report.

<a name="1-проблема-и-границы-задачи"></a>

## 1. Problem and problem boundaries

The Windows shortcut launches EXE without an explicit project once installed in ChiselCode Home. CLI substitutes `process.cwd()` into the value of `--cwd`; TUI immediately considers this folder a project. As a result, the agent receives application service data as a working environment. In the user test, a help question about version, model, and UI resulted in nine file reads and a response in 58.4 seconds; The sources turned out to be the update log and the session index.

It is necessary to separate three concepts: the location of the program, user data of the application and the working folder of the task. The main page should open without a project. All ways to open a project must undergo a single access, and the agent must receive reliable information about his request and the visibility of the interface.

The work relates to CLI/OpenTUI and the common ChiselCode core. A new Desktop client, changing the UI framework, transferring a custom Home and a separate storage manager are not included in the task. The release requires a separate order; published 0.6.43 is saved.

<a name="что-подтверждено-исходниками"></a>

### What is confirmed by the sources

| Plot | Current behavior and consequence |
| --- | --- |
| [CLI](../../../src/cli.ts) | `--cwd` has default `process.cwd()`; The origin of the folder is lost until the launch decision is made. `startTui` can open the session store even before selecting a project. |
| [Windows installer](../../../installer/chiselcode.nsi) | The shortcuts run EXE without arguments; the last `SetOutPath` indicates installation. |
| [Home and tabs](../../../src/ui/tui-workspace.ts) | The main one is created as `TuiController` with the mandatory `projectPath` and execution. |
| [Application assembly](../../../src/ui/opentui-agent.tsx) | At startup, the project configuration, commands and workspace scope are loaded. Settings, history and updater receive the folder through the current controller. |
| [Drafts](../../../src/ui/terminal-drafts.ts) | The key is tied to root/session, the text is saved via `CredentialStore`, metadata is saved atomically under lock. |
| [Project Register](../../../src/sessions/project-store.ts) | Already stores canonical identity, name and opening time; a new parallel registry is not needed. |
| [Worktrees](../../../src/worktrees/service.ts) | Managed copies are located in `ChiselHome/worktrees`; ownership and use leases check already exists. |
| [WorkspacePolicy](../../../src/security/workspace-policy.ts) | Checks project boundaries and ignore patterns; the choice of a service folder by the project does not classify separately. |
| [Model context](../../../src/core/prompt.ts) | OS, cwd, shell, date and Git are transferred. The application version and identity of the model serving the request are not represented as separate fields. |
| [Restarting update](../../../installer/update.nsh) | A valid `RestartCwd` is saved through `--cwd`, otherwise EXE is launched without a project. |

<a name="2-обязательные-инварианты"></a>

## 2. Mandatory invariants

1. ChiselCode Home and service folders do not become a normal project when starting, selecting a folder, `/cwd`, restoring or directly calling runtime.
2. The "project not selected" state does not actually contain a workspace. An empty string, Home, the user's home folder, and the temporary folder are not used as a dummy root.
3. Project configuration, `AGENTS.md`, workspace extensions, MCP/LSP, project locks and conversation storage are opened after project approval. Global application data has its own life cycle.
4. A folder without Git is a complete project. Development of the ChiselCode itself in a regular checkout is allowed.
5. A verified managed worktree has narrow access to its tree, without access to the rest of the Home service data.
6. The running request, queue, helper and process retain the captured root, modes and model regardless of the selection in the other tab.
7. Selecting a folder does not submit the task, change permissions, or run the restored tools.
8. Existing sessions and protected drafts are preserved. Relinking an old story to another folder is not automatically done.
9. Without a selected project, application settings, model selection, viewing the skill library and the history of available projects work; The model and design tools do not run.
10. Opening errors have an owner and a visible place in the UI; the service ribbon does not appear under the input.

<a name="3-компоненты-и-зависимости"></a>

## 3. Components and Dependencies

```mermaid
flowchart TD
    Entry["CLI / ярлык / обновление"] --> Intent["LaunchIntent: источник и явные аргументы"]
    Intent --> App["ApplicationScope: настройки, каталог, главная"]
    Intent --> Admission["WorkspaceAdmission: путь и допуск"]
    App --> Picker["Выбор папки / недавний проект / история"]
    Picker --> Admission
    Admission --> Worktrees["Существующий WorktreeService: проверка и ownership"]
    Admission --> Open["ProjectOpenService: отмена и передача ресурсов"]
    Open --> Scope["Workspace scope: config, расширения, сессии"]
    Scope --> Conversation["Беседа с неизменяемым root"]
    Conversation --> Runtime["Общий AgentRuntime / инструменты"]
    Runtime --> Identity["Identity запроса + снимок своего UI"]
```

`ApplicationScope` is created once per application instance. It owns global configuration, provider directory, update, theme/motion, access to user library, project registry and master draft. It does not require a dummy `WorkspaceExtensionScope`.

The absence of a project prohibits inference and execution of agent tools. Reading the model catalog and explicitly requested connectivity checks remain application operations under normal network policy; they do not activate the project.

`WorkspaceAdmission` - general internal access service. It takes an intent and ApplicationPaths, and issues a validated workspace descriptor or a typed failure. The UI string saved by JSON and the `kind: managed` field are not proof of admission. Verified descriptors are not tampered with through the model tool input.

`ProjectOpenService` associates the tolerance with the scope opening. It does not contain a renderer, a custom executor, a Git implementation, or a new session store. The UI calls this service; CLI and direct runtime-entrypoints use the same tolerance for design side effects.

`HomeDraftController` has text, cursor, model, modes, skill selection and home notifications. His project selection is a separate association `none | ready(WorkspaceRef)`. The current opening operation and its error are stored separately: an unsuccessful change does not destroy the already selected project.

`TuiController` conversation continues to require a specific project. `Session.projectPath` remains mandatory: null is not extended to existing sessions, checkpoints, executor, LSP and public SDK. Navigating from main to conversation creates or opens a project-bound controller upon successful admission.

<a name="4-правила-запуска"></a>

## 4. Launch rules

The origin of the path is stored separately from its value: explicit `--cwd`, current terminal folder, shortcut, update restore, UI selection, verified worktree. Invocation cwd is captured once before changing directories. Commander default should not turn an implicit folder into a supposedly explicit user choice.

| Intent | Result |
| --- | --- |
| Explicit `--cwd <папка>` | Check and open this folder. The error is not replaced by another project. |
| `chisel` from a valid terminal folder | Open exactly invocation cwd. Git is optional. |
| Shortcut / Start menu / launch after installation | Open home without a project and show recent projects. |
| Old shortcut without new argument, cwd service | Recognize the service folder and open the project selection. |
| `chisel "задача"` from the service folder | Refuse before requesting a model, specify `--cwd`. Do not automatically select another directory. |
| Headless or JSON without valid project | Non-zero exit code and structured error with correction action; Folder selection does not start interactively. |
| `--resume` to CLI | Allow ID only in an approved project; in the absence of a project, demand `--cwd`, without searching for other people's conversations. |
| Conversation selection in UI | Check the source folder of this conversation, then open; an inaccessible folder leaves browsing history. |
| Refund after update | Restore the previous root and ID after verification; no root means main without a project. |

The new shortcuts pass the service argument `--launcher` to run interactively. It denotes the launch source and does not provide permissions. Explicitly valid `--cwd` takes precedence over this attribute; the combination of `--launcher` with a one-time task without an explicit cwd is rejected. The argument is processed by the application, without trying to guess the parent process, PowerShell, Explorer, or the terminal name.

Direct launch of portable EXE without a launcher argument follows the rules of invocation cwd. It is impossible to reliably distinguish any double click from a launch from the terminal without an obvious sign. For a portable scenario, project selection is called via `--launcher`; the confirmed installation folder does not become a regular project in any case.

`setup`, `--version`, provider list, update check and other application operations work without a project. For MCP, Web and extensions, the purpose of the operation differs: global settings are available in ApplicationScope, project settings require WorkspaceRef. This is determined by the team's contract, not a random cwd.

The existing `/cwd <путь>` retains file support with selection of its parent folder and relative paths. When a project is selected, the relative path is calculated from it; on the main page without a project - from the clearly shown picker navigation folder. CLI `--cwd` still means directory and resolves relative to invocation cwd. `/cwd` without arguments opens the same picker as the project selection button.

<a name="5-applicationpaths-и-допуск-папки"></a>

## 5. ApplicationPaths and folder permission

Paths are collected from existing data location functions: ChiselCode Home, configuration/credentials and package directories belonging to the application cache/downloads/logs and a verified installed copy of the program. The entire `%LOCALAPPDATA%`, `$HOME`, `/usr/local/bin`, or general purpose parent folders are not blocked.

The location of the installed program is determined taking into account the existing packaged binary check. `dirname(process.execPath)` when run via Bun/Node does not mean the ChiselCode directory. The folder name or `package.json.name == chiselcode` also does not make checkout service.

The permission does the following:

1. Resolve the path according to the rules of its source, check its type and existence.
2. Get canonical path and file identity using existing means. Consider Windows case, junctions, symlinks, UNC and separators; compare path components so that `App` and `App2` do not mix.
3. Check the intersection with service areas. The normal project within them is rejected. For managed worktree, pass the check to an existing service.
4. After admission, return an immutable WorkspaceRef with canonical root, view, and selection source. The recent project and session metadata alone do not grant this permission.
5. If you change identity/symlink before opening scope, cancel opening. Checks for actual files and freshness remain in WorkspacePolicy/EditingService.

If a broader project is selected that contains application service data in a subdirectory, native file tools, search, instructions, and project crawl exclude these areas. The application accesses its library and settings through separate standard services. This is a limitation of structured tools and root's choice; host shell, external MCP/LSP processes and trusted native JS work with process rights. File isolation of such processes does not appear from the WorkspacePolicy filter; valid permissions and trust boundaries are maintained.

For managed worktree, registry, canonical Git identity, record ownership and ownership marker are checked. Direct `--cwd` to a registered copy is also verified. A folder with a similar name, a missing entry, a substitution of a path, or a damaged ownership does not receive an exception. Admission is held until scope is passed; The existing use lease scheme is used, without a second independent registry lock and a repeated nested acquire. Closing the scope releases the lease after its services have stopped.

Worktree preflight does not create a new project or execute Git hooks. The necessary service locks/leases remain narrow application operations. A failed admission does not load the design configuration and instructions, create a design session, or access the model.

Errors include no selection, directory unavailable, service path, and uncommitted working copy. In CLI they give explicit action with `--cwd`; in picker there is an explanation next to the path. The error does not become a regular model message.

<a name="6-открытие-проекта-и-жизненный-цикл"></a>

## 6. Project discovery and life cycle

Opening is a cancelable operation with a unique request ID and captured owner, rather than a set of unrelated button handlers:

1. Save previous committed selection and draft; show verification status.
2. Allow a path. Do not change the global cwd of the process for the sake of the UI.
3. Prepare the project configuration, the required workspace scope and existing storage. LSP saves lazy-start, MCP saves normal trust/network permissions.
4. Check that the request ID and owner are still valid.
5. With one state commit, transfer the WorkspaceRef to the main one or open an existing conversation. Once successful, update `lastOpenedAt` to the existing registry.
6. On cancellation or error, release only the resources of this operation and return the previous selection. Do not close the general scope of another tab.

Quick selecting A → B cancels A; late response A does not change project, focus, notice, or draft B. The UNC/slow disk check timeout ends the UI wait, but does not declare system I/O to actually stop: late results are ignored, acquired resources are freed.

The roots set for the `releaseUnusedScopes` consists of the actual bindings of the main, conversations and running discoveries. Home without a project does not hold the last scope. Closing the tab preserves the existing order of stopping LSP/MCP/processes and releasing worktree admission.

Changing the project to the main one refers to a future task. Already running tabs, queue, approvals, side queries and helpers retain the original owners and root. Selecting a project does not apply new rights to the running operation. Returning to the main page does not create the project again.

<a name="7-контракты-uiux"></a>

## 7. UI/UX contracts

The design is based on the [skill OpenTUI](https://github.com/msmps/opentui-skill): React, layout, keyboard/focus, animation and testing. API is checked against the installed `@opentui/core` / `@opentui/react` 0.5.12 and project types. A new `@opentui/keymap` and a change in the framework version are not required for this task. The existing palette, motion policy, renderer and notification system are reused.

<a name="главная-без-проекта"></a>

### Home without project

The main focus is the “Open folder” button. Below is a compact list of recent projects: name, distinguishable path and opening time. The line “Project not selected” is visible next to the task area. "No repository" is only shown for the actual selected folder without Git.

Model, Profile, Plan/Build and Permissions can be selected in advance; these are the settings for the future task. Composer allows you to prepare text. The first submission without a project opens a picker with the explanation “Select a folder for this task”; selecting a folder returns text and focus to the composer. The request is sent by the user's next explicit action. Enter closing the picker should not send a message at the same time.

The context panel without a project does not show old Git, LSP and other people's conversation statistics. Settings, skill library, updates, and app version information are available without running the model. An empty conversation tab or "Project Home" entry is not created.

<a name="picker-папки"></a>

### Picker folders

One component handles start, button, `/cwd` and project change. There is a full path field, directory navigation and recent projects. The navigation folder is explicitly shown and is not considered a working project until opened. Its initial value is the user's available folder/last selection parent, used for navigation only.

Inserting paths with spaces and Cyrillic alphabet, file links, disk roots and UNC are supported. Catalogs are listed in limited portions subject to cancellation; the contents of the files `.chiselrc` and `AGENTS.md` are not readable during navigation. Network resources are not automatically discovered. The service folder receives a clear reason for the failure, an acceptable managed copy is the signature of the original project.

Recent projects are taken from the existing roster. The selection is stored by identity, not line number. Unreachability is checked lazily for the selected path; The application does not crawl all old repositories on startup. A damaged/missing entry is not automatically deleted.

Known service-root entries are shown in the archived history group rather than as regular recent projects. The classification uses already saved canonical metadata; the service path alias found when opening moves the entry to that group without deleting the data. Cached metadata does not replace pre-execution checking.

| Condition | Presentation and action |
| --- | --- |
| No recent projects | A short explanation and the main folder selection button. |
| Check in progress | Status near the path and cancellation action; draft available upon return. |
| Path not available | Save the entered path, show the reason and the option to repeat/change. |
| Service directory selected | Explain the purpose of the directory; suggest a working folder. |
| The opening has passed | Show the project chip with the path and return focus to the composer. |
| Operation canceled | Return the original screen, cursor and previous selection. |

<a name="фокус-адаптация-и-движение"></a>

### Focus, adaptation and movement

Tab/Shift+Tab moves focus between the path field, list box, and buttons; arrows/PageUp/PageDown control the list, Enter performs the action of the current control. Esc closes the nested level, then picker. In it, Ctrl+C cancels the opening of this owner without stopping the work of other tabs. The priority of approvals and modal windows is preserved; global shortcuts do not intercept printing and pasting.

To enter, a visible button and `/cwd` are enough; no new global combinations are introduced. Changing the project in the menu uses the same action. The path is shortened only in line display; the full path is available in details/copy and is always used in the operation.

At 120x40 the list and details are close together; at 80×24 - compact vertical composition; at 40×12 - one main control with scrollable content and a short footer. 24×8 is checked separately: stable compact message about the size and safety of the draft. Dimensions are set in terminal cells, scrolling remains the standard ScrollBox.

The focus is highlighted by means of the current theme; color is complemented by text/marker. Statuses are tied to real I/O. Transitions use the existing MotionPolicy; in reduced there is no periodic motion. The animation does not change the width of the path bar, the position of the caret, the order of the list, and does not redraw the entire editor on each tick. Errors on the main page are shown in the existing owned dialog, errors in a specific field are shown inside the picker.

When implementing, real OpenTUI frames are needed for empty start, recent projects, service path failure and successful selection on three sizes. The diagram in this plan describes the architecture; It is not frames of a working UI.

<a name="глобальные-settings-и-библиотека"></a>

### Global Settings and Library

Settings receives an explicit target `user` or `project(WorkspaceRef)`. Global settings are available on the main page; The project sections explain the need to select a folder. Creating a user target does not issue workspace write capability. Project operations MCP/extensions do not run with a fake root; explicit global actions remain under their own trust and permissions policies.

The skills library reads the user catalog through a standard service. Viewing and preparing a task is available without a project; the pin belongs to a specific draft/conversation. If a library action prepares a task for an agent, its launch goes through the same project selection. Workspace contributions and external project modules are activated after admission; starting home works on built-in components and global preferences.

<a name="8-черновики-история-и-существующие-данные"></a>

## 8. Drafts, history and existing data

The second project registry is not added. SessionProjectRegistry, existing canonical identity and atomic record under lock are used. For migrated service-root entries, execution availability changes, not the physical location of the history.

The main draft without a project gets a separate identity type: application draft UUID instead of root. Text is saved through the current CredentialStore, metadata is saved through existing bounded/atomic helpers. Linked project/session drafts are read using the same keys; migration does not lose old records.

Applications UUID are different for multiple instances. Restoring an old draft does not overwrite the draft of the live copy. Saving uses revision/ownership; the conflict saves both texts, instead of an unconditional common record under one key `home`. Names, absolute paths, and contents of user drafts are not included in CI-cache.

New text is published through a separate revision-specific reference in the CredentialStore and atomic metadata switching after checking the expected revision. Failure to publish metadata does not overwrite the payload of the previous draft. Clearing an unpublished reference checks the actual publication state; an unknown result is not permission to delete data.

When you select a project, the already typed main text is saved. The saved draft project is automatically restored only to an empty, unmodified composer. Asynchronous recovery checks owner, revision and selection generation; new user input is not overwritten. A failed save remains visible and is not reported as a successful write.

Old conversations mistakenly attributed to ChiselHome are available in a separate history group with the signature of the service source. The view reads app-owned history and does not open it to root for the agent. It does not have tools launch, undo, repeated execution of pending calls and automatic continuation.

For such viewing, readonly presentation without AgentRuntime/executor is used. A project-bound controller with a fake or unauthorized root for the archive is not created.

To continue such work, the user selects the current project and starts a new conversation. If necessary, it wraps the selected text/total explicitly. Old absolute paths, approvals, undo and tool calls do not become powers of the new conversation. There is no automatic overwriting of `projectPath` or deletion of sessions.

The history of the missing regular project is also available for viewing. Re-opening checks the original root; selecting a different folder does not rebind the existing session. Deleting an entry from the recent list and deleting history remain distinct explicit actions.

<a name="9-информация-которую-получает-агент"></a>

## 9. Information the agent receives

The request context and response mapping are described in [agent context shortcut and Markdown](agent-environment.md). It is a basic description of RuntimeIdentity, UiSnapshot and hyphenation fixes; their contract is not duplicated here.

This plan passes the WorkspaceRef there after general admission and the owner-bound OpenTUI port. A stable identity is taken from the actual request configuration, UI observations remain temporary, and foreign tabs and internal application files do not become the source of current facts.

<a name="10-обновление-и-установщики"></a>

## 10. Update and installers

Start Menu/Desktop shortcuts and starting from the final page NSIS pass `--launcher`. Correctness does not depend on the inherited WorkingDirectory. Old shortcuts are covered by the service invocation cwd check in CLI.

The restart snapshot has two forms: verified project with an optional session ID or launcher without root. Calling an update from Home without a project does not call `resolve(undefined)` and does not pass Home as `/CHISEL_CWD`. In NSIS, the branch without `RestartCwd` starts `--launcher`.

For a real project, the existing parent PID, wait for completion/cleanup, argv quoting and processing of the disk root/terminating backslash are preserved. The Session ID is only transmitted along with the corresponding project. If the folder disappeared by restart, the UI shows the reason and history, does not start a conversation in another root.

Installing an update, saving conversations and stopping processes remain in the current [contract updater](../../architecture/self-update.md). The location of user skills and sessions in Home does not change with this plan.

<a name="11-порядок-реализации-и-точки-готовности"></a>

## 11. Implementation order and readiness points

| Stage | Changes | Termination condition |
| --- | --- | --- |
| 1. Paths and intention | ApplicationPaths, LaunchIntent, WorkspaceAdmission; save origin cwd to default. | The tabular cases CLI, service paths and managed copies pass; There are no model requests or project side effects until failure. |
| 2. Home without a project | HomeDraftController and application/workspace scope division; existing conversation controllers retain the required root. | The application starts without a project and without a key; global settings available; project scopes are not opening. |
| 3. Discovery and UX | ProjectOpenService, picker, recent projects, `/cwd`, owned errors and return focus. | Quick selects, undo, no Git and saving input are tested by real renderer; real footage shown. |
| 4. Data and recovery | Application draft identity, previous drafts, readonly service-root history and original-root resume. | Old data is read, conflicts do not lose text, history does not receive the rights of another folder. |
| 5. Identity and UI context | Captured runtime identity and owner-scoped ephemeral UI snapshot. | Test #8 receives data without file tools; Changing the model and tab does not change the facts of the request. |
| 6. Windows launcher/update | Real shortcuts, finish-page launch, two restart intent forms. | Native Windows confirms args/cwd/cleanup; production compiled UI goes through an empty start and returns to the project. |
| 7. Documentation and release | Update manuals, architecture, examples, and Unreleased with actual implemented behavior. | Docs check, suitable installed/compiled smoke and mandatory CI green on release source; release by order only. |

These are sequential parts of one change with integration at each stage. The transfer of the default start to the new main one is performed after the readiness of admission, scope division, drafts and UX; the intermediate state with dummy root is not published. The steps do not introduce an experimental runtime flag that bypasses checks.

<a name="карта-затрагиваемых-участков"></a>

### Map of affected areas

| Plot | Responsibility of change |
| --- | --- |
| `src/cli.ts`, `src/app/run-prompt.ts`, `run-command.ts`, `run-slash-command.ts` | Intent/team classification, general admission to project work; one clear mistake. |
| Planned `src/projects/launch.ts`, `paths.ts`, `admission.ts`, `opening.ts` | Small internal modules using existing path/worktree/store APIs; without its own Git/storage/runtime implementation. |
| `src/ui/tui-workspace.ts`, `tui-controller.ts`, `opentui-agent.tsx` | Separate home draft, scopes, UI actions, project opening and owners of async operations. |
| `src/ui/terminal-drafts.ts`, `src/sessions/project-store.ts` | New identity of the draft and representation of the old history while preserving existing data. |
| `src/security/workspace-policy.ts`, `src/worktrees/service.ts`, `src/extensions/host.ts` | Checked roots, private paths exceptions and transfer of existing ownership/admission. |
| `src/core/prompt.ts`, `src/app/model-runtime.ts`, runtime context seam | Confirmed identity request and fresh owner-scoped UI snapshot. |
| `installer/chiselcode.nsi`, `installer/update.nsh`, existing updater helpers | Launch intent for shortcuts and recovery of a real project. |
| `docs/getting-started.md`, `interactive.md`, `cli.md`, `sessions.md`, `installation.md`, `security.md`, `keybindings.md` | Describe the released rules for startup, project selection, and restrictions. |

<a name="12-проверки-и-критерии-приёмки"></a>

## 12. Checks and acceptance criteria

<a name="логика-и-реальные-файловые-границы"></a>

### Logic and real file boundaries

- Explicit/implicit cwd, launcher, direct runtime, TTY/headless/JSON, `setup`, `--version`, `--resume`, absent root; normal launch from the terminal is maintained.
- Regular folder without Git, checkout ChiselCode, path with spaces/Cyrillic, file-parent for `/cwd`, relative path and difference between similar prefixes.
- Windows case, UNC, drive root, junctions, symlinks and canonical identity substitution. Real platform-specific cases are executed on the corresponding OS.
- Home and private children are rejected; workspace over Home does not open private files via native search/read. A verified managed worktree works; unverified and damaged ones do not receive access.
- Before selection/if rejected, the counters show the absence of loading project config/instructions, activation of project extensions, MCP/LSP, project session and access to the model. Global application actions remain available.
- The real Git and existing registry/use leases: remove is blocked by an open copy, canceling releases your lease and does not close someone else’s scope.

<a name="главная-и-opentui"></a>

### Home and OpenTUI

- Real renderer: 40x12, 80x24, 120x40 and compact fallback 24x8; search, mouse, paste, scroll, full path, resize.
- Enter opening does not submit the task. Esc/Ctrl+C belong to picker; approval and focus fields take precedence over global handlers.
- Selecting A → B with delayed response A, closing picker, changing tab and unmount do not change the new owner. Two simultaneously open projects and a running query retain their roots.
- Draft, cursor, selection, and model survive selection/deselect; delayed restore does not overwrite input. Competing instances retain both texts.
- Failure of checks and saving is visible in the owned UI; messages are not entered into the model history.
- Full/reduced motion, no extra animation clock after unmount and input stability.

<a name="контекст-агента-и-история"></a>

### Agent context and history

- Controlled provider checks the actual VERSION, captured model/profile/modes and the absence of file tool calls in scenario #8. A separate manual run of live models checks the quality of the response; the transport mock does not prove this.
- Changing the model for the next task does not change the identity of the current request; switching to someone else's tab gives only owner visibility without its data.
- One UI snapshot is used for counting/projection/sending; auto/emergency compaction and resume do not store it as an actual fact. Headless clearly doesn't have a UI snapshot.
- Old service-root sessions are opened readonly, without undo/repeat pending tools and without changing history files. The original missing project is not replaced by the selected folder.

<a name="windows-и-поставка"></a>

### Windows and delivery

- Real `.lnk`: check TargetPath, Arguments and WorkingDirectory, execute shortcut with control receiver argv/cwd. This checks hand-off; a separate smoke compiled production bootstrap/OpenTUI checks the state without a project.
- Cover Start Menu, Desktop, launch after installation, old shortcut, paths with spaces/Cyrillic and restarting with project/no-project.
- Save the current check of the real replacement executable, waiting for the old process, cleanup and disk root from `windows-update.ts`.
- Existing installed/compiled smoke can be expanded with a new starting script without duplicating the full set in each format. The full source is executed once on Linux; affected path/process files and TUI on Windows/macOS.
- Before release - Native validation on the exact source, documentation check and real OpenTUI frames. Manual behavior of physical terminals and unsupported scenarios are specified separately.

New logical tolerance checks are included in the quick profile. Renderer, processes, actual Git/shortcuts and transport fixtures remain in their respective integration/native sets; CI-step is first checked against existing coverage.

<a name="13-решения-и-отклонённые-подходы"></a>

## 13. Solutions and rejected approaches

Selected: separate application scope, general project permission, independent main, saving project-bound controllers, existing registry/draft/runtime/worktree mechanisms and owner-scoped information to the agent.

Automatic substitution of Documents/home directory, silent opening of the last project, temporary root for the main one, determination of launcher by the name of the parent process, blanket banning of all worktrees inside Home, mass rebinding of history and reading logs to guess the current model are not used.

These solutions eliminate the source of erroneous root, preserve the terminal runtime, and make project selection visible. The user interface and back-end services receive the same validated binding, and stored data does not become an execution permission.
