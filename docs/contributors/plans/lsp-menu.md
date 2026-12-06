<a name="единое-меню-lsp-и-управление-серверами"></a>

# Unified menu LSP and server management

[Materials for participants](../README.md#plans) · [Current architecture LSP](../../architecture/lsp.md) · [Code analysis settings](../../configuration.md#code-analysis-lsp)

Status: the original plan from November 2, 2026 has been implemented in the sources for CLI 0.6.48. [Decision made](../../architecture/lsp-menu.md) describes the final contracts, [report](../reports/lsp-menu.md) - real personnel and checks. The analysis below preserves the state of the 0.6.47 database, rather than the description of the current interface.

Explored [TheAsrada/ChiselCode, main, 4c9d49a](https://github.com/TheAsrada/ChiselCode/tree/4c9d49a745bdbfb7d35d63c5204b40a055b142d9), source version 0.6.47. Comparison with OpenCode applies to [dev, 67139d6](https://github.com/anomalyco/opencode/tree/67139d6827af3a337c80472c33f9cb7c6c2ce500), and not to all published versions of OpenCode.

<a name="цель-и-границы"></a>

## Purpose and boundaries

The user controls the LSP from a single menu through the panel: he sees whether the analysis is enabled, which servers are available and running, can turn off the entire analysis or a specific server, view diagnostics and restore the server after an error. User `/lsp-status` and `/lsp-restart` are deleted. The LSP tools for the agent are retained.

The main route is **sidebar → Menu → Code Analysis · LSP**. The line LSP in F9 / “Service Status” and the existing settings section lead to the same interface. These are several entries into one menu with a common data model, actions and saving rules.

Observe [AGENTS.md](../../../AGENTS.md): work in main; Russian interface and documentation; hot keys on the main page; no return `/help`; real OpenTUI frames when implemented. For the implementation, the `opentui` from opentui.com (API), `opentui-design` (navigation/input/status) and `tui-visual-design` (layout/readability) attached to AGENTS.md were used, with adaptation to React and API installed. The project anchors OpenTUI Core/React 0.5.12; Updating dependencies is not required for this task. ChiselCodeDesktop repository is out of task.

<a name="исходное-устройство-до-реализации"></a>

## Initial device before implementation

| Plot | Current device |
| --- | --- |
| `src/extensions/builtins/lsp.ts` | Creates workspace `LspService`, registers six tools, two user commands, and a diagnostic context provider |
| `src/lsp/config.ts` | Strict global/project, Auto/custom/off schemes, server selection, manual launch and trust checks |
| `src/lsp/catalog.ts`, `project-root.ts`, `provision.ts`, `backend.ts` | Selection by language and project root, pinned versions, server preparation/SDK as needed; TS comes within the app |
| `src/lsp/service.ts` | Common to tab entries by server ID and project root, process generation, lazy initialize, document synchronization, navigation and diagnostics |
| `src/lsp/transport.ts`, `documents.ts` | JSON-RPC, canceling and limiting requests, saved bytes, UTF-16, versions and freshness of results |
| `src/lsp/settings.ts` | `LspSettingsStore`: load/save global/project, trust/check/restart; revisions and atomic write |
| `src/extensions/builtins/lsp-ui.ts` | Passive status/context/menu contributions and a separate window `analysis` with diagnostics and restart |
| `src/ui/opentui-lsp-settings.tsx` | Another interface: Settings, “All projects” / “This project” areas, modes, directory, manual server forms |
| `src/ui/opentui-agent.tsx` | Associates Settings with a service. Now restart from Settings sends the string `/lsp-restart` via `submit` |
| `src/app/ui-tool.ts`, `src/ui/tui-tab-execution.ts` | Direct path already exists `prepareUiToolInvocation` → operation `ui_tool` → shared queue → ToolExecutor |

Important active properties:

- The absence of LSP configuration means Auto. Non-empty old `servers` without `mode` means custom. Global off limits all projects; project `enabled:false` turns off an individual project.
- Opening settings, status and search does not start the server and does not download SDK. The first diagnostics/navigation request starts the appropriate server. One canceled caller should not stop the shared server of another request.
- Saving Off causes existing scopes to be refreshed, blocks affected entries, invalidates data, and closes processes. This is the basis for new switches, not behavior that needs to be rewritten.
- A manual server requires trust in the exact canonical root. Switching mode/server does not indicate trust. An explicit restart passes Build/process permissions; Auto read navigation is available in Plan.
- Diagnostics distinguish between current, observed, pending, stale and unavailable. TS without document version gives observed; an empty response does not confirm the absence of errors. The analysis of tracked documents is preserved, and not the promise of checking the entire project.

<a name="проблемы-текущего-ux-и-модели"></a>

## Problems with the current UX and model

1. **Two different control windows.** An analysis window with diagnostics opens from the panel; full configuration is in Settings. The user must understand the internal division to find the shutdown.
2. **No individual switches for embedded servers.** Auto-catalog - information lines. `enabled` exists on manual servers, but in Auto you cannot turn off, for example, Python separately from TypeScript.
3. **There is no comprehensive list of actual states.** Settings receives a list of live entries and a directory, but draws mainly the directory and one general status. `status()` without ID selects preferred or standard Auto backend; The general indicator does not replace the state of each server and each root in the monorepo.
4. **Changing the project mode is cyclical.** Enter cycles through inherit → auto → custom → off, rather than showing the options explicitly. The initial scope is global, although the user often wants to manage the current project.
5. **The operating action depends on the command being deleted.** After deleting the `/lsp-restart` registrations, the Settings button will break unless its internal path is replaced.
6. **The service status is mixed with the presence of checks.** In `lsp-ui.ts` there is no separate custom text for disabled; Off may be followed by "no checks". Unavailability, shutdown, and waiting for a request must be explained differently.
7. **Operations and technical parameters are mixed.** Directory, startup, executable/argv, trust and diagnostic forms must have different levels of detail in one clear route.

<a name="что-берём-из-opencode"></a>

## What do we take from OpenCode?

Tested [schema LSP](https://github.com/anomalyco/opencode/blob/67139d6827af3a337c80472c33f9cb7c6c2ce500/packages/schema/src/config/lsp.ts), [manual](https://github.com/anomalyco/opencode/blob/67139d6827af3a337c80472c33f9cb7c6c2ce500/packages/web/src/content/docs/lsp.mdx), [calculation of configured servers](https://github.com/anomalyco/opencode/blob/67139d6827af3a337c80472c33f9cb7c6c2ce500/packages/app/src/settings/workspaces/project-lsp.ts) and [extension project screen](https://github.com/anomalyco/opencode/blob/67139d6827af3a337c80472c33f9cb7c6c2ce500/packages/app/src/settings/workspaces/project-extensions.tsx).

- In the studied dev version there is a general setting `lsp: true/false` and an individual `disabled:true` by server name. An enabled server starts when a suitable file is accessed.
- The new configuration option replaces or supplements the previous one according to the type of setting. For ChiselCode, you need to explicitly define your own global/project rules and show the source of the result in the interface.
- In this dev version, the documentation describes LSP as disabled by default. The default ChiselCode is Auto. The request for switches does not require changing the existing default: Auto is retained in the plan.
- The examined GUI OpenCode shows the list of LSP and the enabled/disabled signatures; There is no separate switch directly in these lines. Therefore, the new ChiselCode interface is our own solution for the required scenario, and not a statement about copying a ready-made OpenCode screen.

<a name="предлагаемое-меню"></a>

## Suggested menu

<a name="вход-и-общий-обзор"></a>

### Login and overview

Panel → “Code Analysis · LSP” immediately opens the control. F9 and Settings open the same component and controller. The old generic window `analysis` is no longer a second control point; diagnostics are transferred to the general menu. To open, a narrow core-navigation capability is used, similar to the existing opaque `backgroundUiTarget` / `agentsUiTarget`; the extension is not given access to the application controller or container.

The project and scope of application are visible in the header: **This project** / **All projects**. For the selected folder, the first area is “This Project”; Without a folder, general settings and the “Select project” action are available. The main line is **Code Analysis: Enabled / Disabled**, indicating “Inherited” or “Modified for the project”. Returning to inheritance is a separate action.

Next to it is a short explanation: “When turned on, the server starts at the next analysis request.” If analysis is disabled globally, the project switch is locked to the general settings. The scope switch always has an explicit label so that shutting down a project cannot be confused with shutting down everyone.

<a name="список-серверов"></a>

### Server list

Each line contains the title, languages, switch and actual state. The standard server directory and customized manual entries have explicit provenance signatures. Search by title/language; by default, workspaces running/used in this workspace and manual entries are shown, with the “All supported servers” item available. The full directory does not disappear when the workspace is empty.

The switch means permission to use the server, not the process state. For an enabled server that has not yet been called, “Waiting for a request” is displayed, rather than “Working”. An unavailable backend has a reason: platform, SDK, paths or trust. A disabled server remains in the list so that it is clear how to turn it back on.

For several project roots of one server, the line aggregates the number of instances and errors; details show each root. Shutting down a server in a workspace stops all its entries in that workspace. This does not disable other languages.

<a name="подробности-сервера"></a>

### Server details

Enter opens a card with the name, actual state, setting area, project roots and diagnostics. Basic actions: “Enable/Disable”, “Restart” or “Run now”, “Settings”. For the error, the cause and recovery action are shown. In Plan, the inaccessibility of explicit launch is explained in the card itself; restart does not bypass the current mode.

Versions, capabilities, generation and paths are in “Technical Details”. Manual configuration - a separate form inside the same route: executable, argv, languages/extensions, path checking; initialization/settings and the list of trusted roots are expanded additionally. Enabling a manual server does not confirm trust in the project.

Diagnostics shows file, line, message and freshness. “No scan results”, “Data is out of date” and “No errors in the confirmed result” are different states. You cannot turn observed/unavailable into green “No errors”.

<a name="ввод-и-сохранение"></a>

### Enter and save

- ↑/↓ select a line; Enter opens details; Space changes the selected radio button. In native input/textarea these keys belong to editing.
- Tab / Shift+Tab change focus areas; Ctrl+F opens local search; PgUp/PgDn scrolls the list; the mouse performs the same actions.
- Esc goes to the previous level, then returns to the original panel. Closing restores focus, the selected line, and the chat draft.
- Simple switches are saved immediately by a narrow patch. While recording and stopping are being applied, “Applying...” is visible; the final status is shown after the result. The error is not shown as a successful shutdown.
- The manual form is saved explicitly: “Save” / Ctrl+S, errors and unfinished draft are not lost. A quick switch should not implicitly save or erase other form fields. If there is a revisions conflict, the draft is saved and the data is offered to be updated.
- On a wide terminal, the list and details may be nearby; on a narrow one - in sequence with the visible “Back” button. In 24x8, the title, current line, and access to the main actions via scrolling remain.

<a name="семантика-переключателей-и-совместимость"></a>

## Switch semantics and compatibility

Before rewriting the UI, secure the contract with diagrams and tests:

1. Global Off is an absolute ban for all projects. Project Off - bans only the selected canonical workspace. For an individual server, project override takes precedence over the global value until the entire LSP is disabled globally. No override means inheritance.
2. Add typed overrides by ID for built-in servers; design overrides must also support existing manual servers. Do not put builtin ID in the current `global.servers`: executable/trust is required there and `auto-*` is prohibited.
3. Maintain compatibility of `mode:auto/custom/off`, project `enabled:false`, `serverId` and legacy custom without mode. New UI switches should not lose the selected strategy and manual server settings after Off → On or application restart. To do this, separate the enable flag from the strategy when normalizing the configuration; legacy Off is read as shutdown. The names of the new fields are attached to the schema without imitating JSON OpenCode on top of the existing schema.
4. Auto/custom remain selection strategies hidden in advanced settings. Simultaneous selection of builtins and arbitrary custom, changing the directory and downloading new languages ​​beyond the current capabilities are not included in this alteration.
5. Disable immediately blocks new requests, cancels the preparation/initialize/request of the affected entries, invalidates their diagnostics/context and waits for the regular cleanup of the process tree. A late response or late initialize does not return ready. Unaffected servers and projects continue to operate.
6. Enable restores the resolution, does not download SDK and does not start the process. The next real request starts the server lazily. An explicit "Run Now" / restart remains an action through ToolExecutor and permissions.
7. Toggle saves configuration and installation cache. This is not removing a package, revoking trust, or clearing user data.

<a name="планируемый-контракт-конфигурации"></a>

### Planned configuration contract

The following contract is accepted for implementation; the requirements description is saved for comparison with the original database.

| Field | Global configuration | Project configuration |
| --- | --- | --- |
| `enabled?: boolean` | New common flag; if absent, the same semantics `mode` applies | Existing flag; `false` turns off the project, `true` allows work within the global prohibition |
| `mode?: auto/custom/off` | Saved; new menu writes `auto/custom` as strategy, `off` read for compatibility | Saved; absence inherits the strategy, the former `off` means disable |
| `servers` | Existing manual executable/trust configurations are retained | Launch and trust are still not allowed to be set from within a project |
| `serverId` | Not added | Existing manual server selection, without changing the field assignment |
| `serverOverrides?: Record<serverId, { enabled: boolean }>` | New set of custom values for embedded and configured manual servers | New set of design values that take precedence over the server-specific global value |

For a new general shutdown, write `enabled:false`, saving the strategy and all server settings. Enabling changes the flag to `true`; the state is maintained between runs. When enabled, the old `mode:off` is normalized in the same atomic patch: for the global scope, restore custom if there are manual entries, otherwise Auto; for the project scope, restore custom at `serverId`, otherwise inheritance. The historically selected strategy before legacy Off is not stored in the file; the interface does not promise to restore the unknown value.

Inclusion inheritance and strategy selection are separate properties. "Inherit" for a generic project switch removes only its `enabled` and legacy `mode:off`; manual strategy, `serverId` and individual values ​​are saved. Returning a specific server to inheritance only removes its entry from the project `serverOverrides`. A complete reset of the project section is not a side effect of a single switch.

Individual resolution is calculated as follows: project override → global override → the same `servers[id].enabled` for a manual server or `true` for builtin. General global/project Off are checked before this chain. Strategy, language, record existence, and trust are then applied. Project override can change an individual global value, but not issue trust, bypass the general global Off, or enable the Auto-server in custom mode.

`serverOverrides` passes the strict scheme with `LspServerIdSchema`, only the `enabled` field and a finite record limit. An unknown ID does not start the process and is shown as an unavailable entry with the option to remove override. Builtin IDs, including `auto` and `auto-*`, are not converted into manual executable configurations. Deleting a manual entry also clears its global override; the remaining project links indicate that the server is no longer configured.

Example of a global setting: Auto is allowed, Python is disabled by default.

```json
{
  "lsp": {
    "mode": "auto",
    "enabled": true,
    "serverOverrides": {
      "auto-python": { "enabled": false }
    }
  }
}
```

Design exception example: Allow Python for this folder. If you globally shut down the entire LSP, this exception has no effect.

```json
{
  "lsp": {
    "serverOverrides": {
      "auto-python": { "enabled": true }
    }
  }
}
```

<a name="представление-данных-и-запись-из-меню"></a>

### Data presentation and recording from menu

Create a separate internal readonly management snapshot: scope/root, general effective enabled and its source, strategy, revision, list of servers. For each server, transmit ID, origin, languages, effective enabled and source, applicability to the current strategy, reasons for blocking, instances by project root and freshness of diagnostics. Do not calculate "working" from the enabled flag alone or the absence of errors.

Use the current `LspStatus.servers` and `LspStatus.catalog` as initial data, preserving the existing tool fields. Give a new snapshot through a narrow settings/action port; do not expand strict `UiSnapshot` common extensions with arbitrary fields and do not export mutable entries of the service. When changing the internal DTO, check the actual consumers in CLI and SDK; Do not rename public fields for the sake of a new screen.

Quick actions are formalized by separate operations `setEnabled`, `setServerEnabled`, resetting a specific override and subscribing to changes. They capture scope, canonical root, configPath and revisions. Global patch writes only the fields belonging to the action via the existing serialized store; project patch saves the remaining `.chiselrc` sections and repeats the version check before rename. A competing external edit is not overwritten by the full copy from the menu.

For the switch to distinguish between the result of saving and applying runtime. If the file is saved and cleanup fails, show “Disabled in settings; process termination not confirmed" and retry action. Do not silently return the switch to the on state, as if the recording did not take place, and do not assert that the process has been stopped. Until the application is completed, new applications remain prohibited. After a successful quick patch, update the baseline/revision of the form without losing unsaved fields. If the quick patch affects an editable field, show the conflict by saving the draft.

<a name="порядок-реализации"></a>

## Implementation procedure

<a name="1-сначала-разорвать-зависимость-от-slash-команд"></a>

### 1. First break the dependency on slash commands

Select a common app-level helper for placing `ui_tool` into an existing queue. Both Settings restart and the action from the card use `prepareUiToolInvocation(scope, "builtin.lsp", "restart", args, assertOwner)` and the same ToolExecutor. Save configPath, origin root, generation, owner signal, Build/process permission, fingerprint recheck and checkpoints. Running from master uses the existing project-operation owner.

Then delete two registrations from `src/extensions/builtins/lsp.ts`. Don't leave hidden aliases in autocomplete. Save six `ext:builtin.lsp:*` tools and diagnostic context provider. In `service.ts`, remove the advice to use a remote command.

<a name="2-добавить-модель-индивидуальных-переключателей"></a>

### 2. Add custom switch model

Change schemes and server selection in `src/lsp/config.ts`; add narrow settings operations to `src/lsp/settings.ts` instead of saving the outdated full copy of the LSP section. Apply changes to all affected open scopes. Use the existing generation fences and process cleanup in `service.ts`, supplemented by an actual unprovisioning if the new script reveals a gap.

<a name="3-подготовить-цельное-представление-данных"></a>

### 3. Prepare a coherent view of the data

Combine catalog + effective configuration + entries by server ID/project root into a read-only model for the menu. Separately transfer enabled, source of inheritance, lifecycle and reason for unavailability. The summary should take into account all entries, not just the preferred/default TS. Passive read does not trigger provision/spawn. If possible, use existing `subscribeUi` subscriptions, do not add another polling loop next to the existing one.

<a name="4-перестроить-навигацию-и-интерфейс"></a>

### 4. Rebuild navigation and interface

Add a single core target for the LSP menu; direct menu/status/context actions to it. Rework `opentui-lsp-settings.tsx` into review → list → card → manual form with a common controller. Update `lsp-ui.ts`, `extension-ui.ts`, app composition in `opentui-agent.tsx`, shell in `opentui-spike.tsx`, Settings routes/search directory and required state types. Common generic extension windows for other features are preserved.

<a name="5-актуализировать-сценарии-и-документацию"></a>

### 5. Update scripts and documentation

Removing commands affects `tests/integration/lsp-runtime.test.ts`, `tests/fixtures/tui-lsp-settings.ts` and `tests/fixtures/desktop-server.ts`. Move status/restart assertions to real tools / UI invocations, rather than removing them along with the commands. Inside ChiselCode there is a hint about the old command in `src/desktop/server.ts` and a description in `docs/architecture/extension-settings.md`: eliminate obsolete references while maintaining the existing public protocol. This does not require opening or modifying the ChiselCodeDesktop repository.

Update `docs/interactive.md`, `configuration.md`, `keybindings.md`, `interface-contributions.md`, `architecture/lsp.md`, `architecture/settings-tools.md` and related contributor feature checks for actual changes. Historical release reports and CHANGELOG records should not be rewritten. When implementing, add an entry to Unreleased, an architectural solution, and real footage with reachable links from the table of contents. Change the root README only if the route described there actually changes.

<a name="зависимости-и-условия-завершения-этапов"></a>

### Dependencies and conditions for completing stages

| Stage | Addiction | Verifiable result |
| --- | --- | --- |
| 1. UI invocation and removal of commands | Existing queue and `prepareUiToolInvocation` | Restart from the current UI passes real permissions without `/lsp-restart`; both commands are missing from projection; status/checkpoints maintain coverage |
| 2. Flags and inheritance | Stage 1 | Legacy JSON is read, scoped patch saves foreign fields, individual Off blocks the selected server, general Off has priority |
| 3. Snapshot and lifecycle | Stage 2 | The list shows all entries/roots; disable cancels preparation and requests, does not publish late data, leaves other servers running |
| 4. Single menu | Stages 1–3 | Panel, F9 and Settings open one implementation; switches, card, diagnostics and manual form with general actions are available |
| 5. Documentation and delivery | Tested runtime/UI | The manuals match the implementation, the frames are received by the real renderer, the target and appropriate installed/compiled checks are performed |

Each stage is integrated into main with corresponding checks; Until the internal restart path is replaced, deletion of commands is not committed as an independent broken state. Saving this plan does not trigger implementation, release, or version change. Release is a separate order according to the project rules.

<a name="проверки-реализации"></a>

## Implementation checks

First targeted checks, then a general quick profile. Do not add network fixtures to `test:fast`.

- **Config:** inheritance global/project, global ceiling Off, separate disabling Auto and custom, legacy JSON and Off → On without losing settings, revisions conflict, saving extraneous sections and configPath.
- **Service:** at least two working backends; turning off one saves the second. Shutdown during preparation, initialize and request; late responses; clear context/diagnostics; all project roots and tabs; re-enable without spawn before request.
- **Tool queue:** after deleting the status and restart commands work through real tools; Plan/deny/Dont Ask, changing owner/root/generation and canceling the queue retain the restrictions. There are no requests for the model and no need for a API key.
- **OpenTUI:** entering through the panel/F9/Settings opens the same interface, control is fully accessible by keyboard and mouse; back/focus/search/resize/drafts; disabled/loading/error/off do not mix; Quick toggles don't lose their hand shape.
- **Real backend:** adapt the existing `lsp-tui.test.ts` / `tui-lsp-settings.ts`, add a point multilingual script to the existing integration. Use real TS/Python/Lua where lifecycle evidence is required; do not download the entire catalog.
- **Frames:** real OpenTUI, minimum 120x40, 80x24, 40x12, 24x8; dark/light theme; review, disabled, server with error, card and incomplete form. Save native spans and text, if necessary PNG, without generated layouts.
- **General checks:** `bun run typecheck`, `bun run lint`, `bun run test:fast`, `bun run docs:check`; suitable installed/compiled smoke for the changed UI invocation path. Check process cleanup changes on the corresponding OS; separately name unverified platforms. Full Native validation is needed when changing the native runtime or before a separate release, a full LSP catalog is needed when changing backends/provisioning.

<a name="критерии-готовности"></a>

## Readiness criteria

The user opens the menu from the panel, in one action turns off the LSP of the current project and sees the completion of its servers; turns back on without immediate installation/startup. It can separately turn off one server and continue analysis with another. Finds diagnostics, error and recovery in the same menu. Understands scope and inheritance. Neither buttons nor messages require `/lsp-*`; commands are not listed. Data from someone else's project and the old generation do not appear. The existing manual configuration continues to operate under the same trust restrictions.

Mandatory acceptance scripts:

1. **Two languages:** run TS and Python in the same folder, turn off Python, confirm completion of its entries and successful navigation of TS; enable Python, confirm no process before new request, then parse successfully.
2. **Inheritance:** global Auto → individual Python Off → project Python On; then global Off blocks both languages ​​and both projects. Reverting project override to inheritance only changes the selected override.
3. **Shutdown race:** shutdown the server during preparation, initialize and request; the late callback does not create ready, return diagnostics, or change the new owner's switch. The specified scenarios are checked separately, and not just by stopping an already completed process.
4. **Manual configuration:** configured custom with precise trust survives Off → restarting the application → On with the same argv/strategy. A revoked trust remains revoked even if the project override is allowed by the server.
5. **Input and owner:** from the panel open menu, search, card and form; change partition, terminal size and return. The chat and form draft is saved, Enter is not sent to the chat; the late result of the old root does not replace the new folder.
6. **Application errors:** write failure leaves a saved state; a successful write with a cleanup error shows the difference, disallows new requests, and allows the shutdown to be repeated. Conflict with external `.chiselrc` saves both unrelated sections and the user draft.
7. **Removed commands:** `/lsp-status` and `/lsp-restart` are missing from descriptors/autocomplete; The status/restart buttons work through a real tool path without a model request. Assertions Plan/deny/Dont Ask and persistence are executed after the commands are removed.

<a name="проверка-исходной-базы-и-статус-реализации"></a>

## Checking the source base and implementation status

The research was carried out on the specified source `4c9d49a`: the root `AGENTS.md`, relevant sources and tests, README, tables of contents and manuals were read; there are no nested `AGENTS.md`s in ChiselCode. On the original base, the standard `checkDocumentation()` confirmed 128 pages, 1398 local links and no errors. After adding this plan and a link from the table of contents, the same validator checked 129 pages and 1403 local links without errors. Checked JSON examples, header hierarchy and whitespace; There are no absolute references to the local environment in the document.

When preparing the initial plan, runtime/TUI tests, real servers, installed/compiled scripts and platform checks were not run. The implementation updates the user manuals and CHANGELOG; the results for its source are recorded separately in the associated report. The historical database check above is not a substitute for the release check.
