<a name="границы-модулей-терминала-и-сервисов"></a>

# Boundaries of terminal modules and services

[Architecture](../architecture.md) [Check procedure](../contributors/testing.md)

Status: accepted November 10, 2026, current source. Refactoring preserves public imports, DTO, file schemas and user scripts. The internal owners and dependency direction are described below.

<a name="терминальное-приложение"></a>

## Terminal Application

`opentui-agent.tsx` collects application lifetime: workspace, renderer, extension host, cancellation, operation queue and general shutdown. `TuiWorkspace` and `TuiTabExecution` still own conversations, generations, approvals and performed operations. Application does not create a second executor for the menu.

| Module | Responsibility and condition |
| --- | --- |
| `workspace-navigation.ts` | Opening a project, history directory, resume/rename/delete. Each action captures controller and generation; `ProjectOpenService` remains the owner of admission, cancellation and deadline, the window remains the owner of `DirectoryBrowser`. |
| `model-catalog-controller.ts` | Application cache models, request numbers and generation invalidation; Warming up capabilities checks the generation of the addressed controller. |
| `model-selection-actions.ts` | Loading and explicit selection of the initial conversation model, recording preferences through a common queue. |
| `application-settings-actions.ts` | Settings adapters to provider/config stores and project services. `ApplicationPreferences` and the save queue belong to the application; adapters use a single state object. |
| `use-conversation-bindings.ts` | Subscription to conversation view, binding UI contributions, restoration of native cursor and scrolling. Cleanup removes subscriptions and releases only the binding it created. |
| `opentui-composer.tsx` | Displaying hints, modes and native editor through data and callbacks. The screen makes decisions about sending, focusing, and editing a draft. |
| `use-connection-settings.ts` | Draft connection, confirmed by baseline, authorization and its `AbortController`, numbers of asynchronous operations, connection autosave. |
| `use-connection-settings-model.ts` | Derived strings, search, selection and signs dirty; does not record settings or trigger operations. |
| `opentui-settings.tsx` | Routes, shell focus, dimensions, theme preview and subpanel composition. Before the transition, `flush` completes them. |

Direction: application → actions/stores and screen → hooks/components. Settings contracts are located in `settings-contracts.ts`; the previous import `OpenTuiSettingsActions` from `opentui-settings.tsx` is saved as type re-export. Leaf modules do not import application or screen. Authorization does not survive the actions/unmount change; a late response does not confirm the new operation. The theme preview is cleared by the shell itself.

<a name="рабочие-копии"></a>

## Working copies

`WorktreeService` retains ownership of repository admission, immutable plans, ownership marker, registry, mutation, reconciliation and use leases. It checks the managed identity **to** of the snapshot read. `result-snapshot.ts` gets a verified Git identity and record, builds bounded before/after, diff and fingerprints; does not issue permission or apply the result. `observations.ts` contains general path checks, UTF-8/size checks, safe reads, and Git status/index observations. The handle of the file is closed in the same place where it is opened.

Direction: service → snapshot → observations/driver/policy; `contracts.ts` contains limits and public types. The service rechecks source/target before mutation; capability, approval, writer lease, staged writes and rollback remain on the same path. Public exports from `service.ts`, including `parseWorktreePorcelain`, have been saved.

<a name="фоновые-задачи"></a>

## Background tasks

`BackgroundTaskService` owns owners, serialization bind/admission, fair queue, tickets, active processes, timers, promotion, recovery and transfer of lifetime leases. `owner-binding.ts` defines the owner's entry contract without service dependency.

`shell-policy.ts` enables shell target/cwd, calculates conservative access plan, clears command preview and rechecks current policy and limits. It does not receive the registry of active tasks and does not release process resources. The service applies the result at the same points before spawn/promotion and during policy refresh.

`BackgroundTaskJournal` owns subscriptions to changes and publication of revisions: render DTO → immutable schema snapshot → task store → conversation receipt → observer. Output that changes during recording is not included in the event of the previous snapshot. Foreground does not create a conversation receipt; private owner does not receive UI event. Subscription returns detach, dispose clears subscribers. Journal does not stop the process and does not remove the lease; write errors are still handled by the service's process lifecycle.

Direction: service → policy/journal → existing policy/storage/config. Journal uses narrow write and owner ports; observers do not own process resources.

## LSP

`LspService` owns workspace lifetime, configuration, server entries, transport, pending start/restart/stop and generations. It contains the request tolerance and the final configuration fences, policy, generation, workspace revision and actual bytes.

`LspDocumentCache` serves documents belonging to server entries: file locks, didOpen/didChange/didClose, LRU, diagnostics serial/version evidence, invalidate and waiting for diagnostics. Cache uses a narrow host-port for the current configuration, compound signal, closure flag, and change notification; it cannot start or restart the server. Cleaning lifetime first cancels generation and closes transport, then clears documents and locks. `safe-text.ts` contains message clearing; `server-state.ts` - internal entry types, `contracts.ts` - public DTO.

Direction: service → cache → documents/transport types/policy. Leaf modules do not import `service.ts`; public types are still available via re-export. Backends, directory and provisioning are not changed.

<a name="проверка-границ"></a>

## Bounds checking

Behavioral scenarios are saved in existing runtime/OpenTUI tests: Worktrees, Background, LSP, project startup/resume, model picker, Settings autosave, composition and tab approvals. `background-journal.test.ts` additionally checks delayed write with live output change, DTO privacy, subscription release and separate foreground lane. It comes in a quick profile without processes and renderer.

Real footage and playback: [OpenTUI after refactoring](../assets/module-refactoring/README.md). Delivery checks use the existing `command-packaging.ts`, full Linux source and native jobs according to [project rules](../contributors/testing.md). Headless frames do not confirm display in physical terminals; local Linux scan does not replace Windows/macOS jobs.
