<a name="запуск-приложения-и-допуск-проекта"></a>

# Launching the application and admitting the project

[Architecture](../architecture.md) · [Project selection](../getting-started.md#2-select-a-project) · [Initial plan](../contributors/plans/project-startup.md)

The decision was made on October 30, 2026 and was first published in [CLI 0.6.44](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.44). [The release report of](../contributors/reports/release-0.6.44.md) records the source, checks and restrictions. OpenTUI remains on React and the project's pinned dependencies.

<a name="намерение-запуска-и-пути"></a>

## Launch intent and paths

`LaunchIntent` keeps the invocation cwd separate from the explicit `--cwd`. A regular terminal selects its folder; `--launcher` opens application home without workspace. Explicit `--cwd` takes precedence and does not receive fallback on error. The task and `--resume` without a valid project are completed before the model is requested. Windows shortcuts and finish-page pass `--launcher`; updater without `RestartCwd` uses the same option.

`ApplicationPaths` collects ChiselCode Home, the credentials directory, the default global configuration file, those explicitly used by `configPath`, and the installed runtime's own files. The default config path is taken from the common helper with the bootloader, including Windows without `APPDATA`. The general `/usr/bin`, `/usr/local/bin`, user profile and parent directory of an arbitrary `configPath` are not closed entirely. Bun/Node is not considered an installed copy of ChiselCode by executable location.

`WorkspaceAdmission` checks the existing directory, canonical path and file identity. `/cwd` additionally accepts the file and selects its parent. The Descriptor is frozen and connected to the internal identity via `WeakMap`: JSON with the `kind` field does not issue permission. The re-check catches folder and symlink substitutions before publishing the scope and when reusing the open scope.

Service root is rejected. The managed worktree narrow exception checks for existing registry, Git registration, ownership marker, status and filesystem stamp in `WorktreeService`. Native file tools use `WorkspacePolicy`; service subtrees are also excluded in a broader project. This is not an OS sandbox for shell, MCP/LSP or trusted JS.

Skill library operations have their own file boundary: `load_skill` reads only the declared skill with relative path and symlink checking; `create_skill` passes the editing engine policy of a specific validated destination or staging. General `FilePathPolicy` specifies only root and resolve; workspace tools still receive `WorkspacePolicy` with an overhead exception. Library Operations does not issue workspace permission.

<a name="владельцы-application-и-workspace"></a>

## Owners of application and workspace

`HomeDraftController` uses a common view model, but does not have an executor or artificial root. It stores the text, editor position, modes, model and binding of the selected project. `TuiController` conversation continues to require string `projectPath`; `Session.projectPath` and public SDK do not become nullable.

Application scope reads global configuration, models directory, user library, history and updater. Before selecting a project, there is no project config/instructions, activation of workspace extensions, MCP/LSP, project session and inference. Settings uses user target; project entry and trust without root return explicit reason. For stdio MCP without workspace you need absolute `transport.cwd`; HTTP settings do not need a fake root.

Worktree or UI contribution window project actions get a separate project-bound owner and an existing queue/approval resolver. They don't turn the main draft into runtime or create a tab just for the sake of opening a window. Their roots are taken into account when releasing the scope, and cleanup waits for its own operation. Real conversations, processes and helpers keep the captured root independent of the main and other tabs.

<a name="открытие-и-восстановление"></a>

## Discovery and restoration

`ProjectOpenService` owns request ID, cancellation, deadline and list of opening roots. It accepts a path, prepares an existing scope, and checks for owner before committing the selection. The late result of the undone operation does not change the new choice; After I/O is completed, only unused scopes are released. The UNC check may continue in the OS after the UI wait is cancelled.

Saving the master draft is part of the same undo operation before acceptance. Esc during protected recording does not allow you to start opening a project late; expected cancellation does not publish a command error. The expiration of the deadline remains a separate visible failure, and cleanup waits for the actual completion of the started I/O.

Selecting a folder saves the typed text, modes, and model and returns focus to the composer. Enter closing picker does not dispatch the task. Asynchronous recovery checks the generation and revision of input: even input followed by cleanup does not allow the old read to overwrite the new state.

In the current sources, `/cwd` uses one column: path, virtual folder window and general `MenuActions`. Recent projects and duplicate full paths are not displayed. Editing updates the list after 120ms; a full directory cache allows preliminary matches to be shown immediately. A background existence check checks the path until the opening is available. The input is not canonicalized and the cursor does not move; following the line explicitly replaces the path. The relative path of viewing and opening is counted from one captured base.

`DirectoryBrowser` belongs to the window: one portion reads up to 256 records, the next one continues the same `Dir`, without going through the beginning again. For rare matches, the window reads the following portions up to 100 found folders or the end; visible lines are limited by height. A cache of up to eight fully read directories, up to 2048 names in each, lives for five seconds. View does not read the project configuration and instructions. Revision and `AbortSignal` exclude outdated answers; closing releases the cursor. The opening still passes `ProjectOpenService` and canonical identity approval; access boundaries and deadlines are not reduced.

The sent `/cwd` is cleared before opening the picker. The text of this task is saved when opened with the bottom button. Reading a legacy draft consisting of only `/cwd` returns an empty string; the rest of the texts and the secure storage mechanism do not change. [Real window frames](../assets/folder-picker/README.md).

Application draft uses instance UUID, separate metadata and revision-specific reference in `CredentialStore`. Publishing metadata is atomic under the existing lock. In case of failure, the old payload is not overwritten; an uncertain publication outcome does not allow the new payload to be deleted. The conflict saves the second text under the new identity and returns an error. Restoring a closed instance copies the text; the living instance does not become the target of recording.

<a name="перенос-на-первом-запуске"></a>

## Transfer on first run

The decision was made on November 27, 2026. The application passes port `MigrationActions` to the window. The detection runs in parallel with the intro and returns counters and read error flags. Confirmation re-reads the selected categories to process source changes. Via `/import` the same service is available without selecting a project.

In `src/migration`, adapters read a limited amount of local JSONL, TOML, JSONC and SQLite and convert them into ChiselCode data. SQLite opens in read mode. The service uses the standard project registry, skills library, global config and `CredentialStore`. The story passes the clearance of the original project. The stable session ID depends on the source and external ID. Inserting under the lock of the project index saves an earlier copy and produces the result “already there” when repeated. Profiles are imported before sessions to link the story to the uniquely found source profile.

Global rules are stored by source in the user folder and loaded by the general `InstructionResolver` before the project ones. Profiles and MCP are recorded via `updateGlobalConfig` under lock. Links to secrets are published after recording in `CredentialStore`, permissions and trust are not transferred from the source system. The error of one element is taken into account in the totals of its category, and processing of the rest continues.

[Sources and user script](../migration.md) · [Animations](interface-motion.md).

<a name="общая-история-и-восстановление"></a>

## General history and restoration

The solution was updated on November 2, 2026: `/resume` uses a single `SessionHistoryCatalog` in all main and chat states. The directory merges existing project indexes, hides the child histories of helpers and background workers, and retains the compound reference `project-id:session-id`. Identical legacy UUID in different projects are not merged; an ambiguous global prefix is ​​rejected. Search and preview do not open workspace.

History uses `SessionProjectRegistry` and `ProjectSessionStore.listReadonly`, without new registry and index repair when viewed. The archive viewer does not create a controller/executor, does not execute undo and pending tools, and does not overwrite the session root. Resume of a normal history checks the source path and the saved canonical identity; unavailability leaves readonly viewing. The open tab is reselected without interrupting side requests and rebinding the runtime. The new conversation receives the scope of the original project via `ProjectOpenService`; The current root does not replace the saved one. Renaming and deleting are addressed to the original store after the folder is accepted. Service archive and inaccessible roots retain read mode. The start flag `--resume` saves the design resolution ID.

The window uses a common `OpenTuiDialog` on top of the saved UI, native input, page list and responsive preview. Cancel and close return focus to the original composer. Asynchronous preview checks the relevance of the selection; fast repeat actions are blocked until the operation is completed.

<a name="контекст-запроса-и-markdown"></a>

## Request context and Markdown

`AgentRuntime` builds `RuntimeIdentity` from VERSION, actually captured model/profile/modes, adapter and cwd. One builder is used for CLI, OpenTUI and assistants. After `model.request` routing, the final model is refined core, and the changed payload is recalculated; These extensions do not replace the application's identity.

The OpenTUI owner-bound port gives one `UiSnapshot` per attempt. It participates in counting and sending through the existing ephemeral request context without writing to the Session, summary or checkpoint. If the owner is hidden, only `ownerVisible: false` is returned; The UI of the other tab and OS-window focus are not readable. Headless returns `available: false`. The next model chosen is different from the one serving the request.

Inline renderer converts only exact HTML tokens `<br>`, `<br/>`, `<br />` without attributes, case insensitive. The rest of HTML, code and escaped text retain the same behavior. The original answer and history are not being rewritten; native table renderer and narrow fallback receive multi-line chunks.

<a name="проверки"></a>

## Checks

The tolerance and context logic is included in the quick profile. Real OpenTUI with local HTTP provider checks empty start, archive without execution, Home failure, text save and separate send. Renderer, encrypted drafts, real Git/leases and Windows updater remain in source/native checks. Added failure `--launcher --json` to inference in installed manifest smoke; There is no separate copy of the complete source set included in the distribution. The results and limitations are recorded in the [implementation report](../contributors/reports/project-startup.md).

Owners of internal modules and direction of imports: [limits of responsibility](module-boundaries.md#terminal-application).
