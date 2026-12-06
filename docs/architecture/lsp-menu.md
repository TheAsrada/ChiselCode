<a name="единое-меню-и-разрешения-lsp"></a>

# Single menu and permissions LSP

[Architecture map](../architecture.md) [Architecture LSP](lsp.md) [Analysis setup](../lsp.md) [HR and inspections](../contributors/reports/lsp-menu.md)

Status: accepted in source code for CLI 0.6.48. [Original Plan](../contributors/plans/lsp-menu.md) retains the requirements and research base of 0.6.47.

<a name="навигация-и-владелец"></a>

## Navigation and owner

Panel, F9 and Settings open one `OpenTuiLspSettings` in route `tools.lsp`. The built-in extension only receives opaque `lspUiTarget`, checked through WeakMap; access to the controller and container is not transferred to it. Generic view `analysis` has been removed. The remaining extension views retain the same mechanism.

The shell retains the focus and selection of the panel; composer draft belongs to the previous owner. The menu starts with the current project, without a folder - with general settings. The list and card are opened sequentially so that one route runs from 120x40 to 24x8. Native inputs preserve the object and cursor upon resize. React and OpenTUI Core/React 0.5.12 saved. Skill guides are adapted to the established types, including the difference between `preventDefault` and `stopPropagation`; the existing input owner prevents the opening Enter from being passed to the new screen without artificially waiting.

<a name="разрешение-и-стратегия"></a>

## Resolution and Strategy

The common `enabled` is separated from `mode:auto/custom`. Legacy `mode:off` remains an absolute no-no; enabling it normalizes it atomically. Non-empty old `servers` without `mode` still means custom. On a clean start, Off is in effect. Saved Auto and Custom continue to operate without `enabled`. The menu retains its enabled state when changing strategy. Adding a manual server preserves the current strategy and enable state.

The order of the individual value is: project override → global override → `servers[id].enabled` or builtin `true`. General global/project Off limits the result; strategy, language, presence of record, and precise trust are then applied. Individual permission does not issue trust and does not include Auto backend in custom. An unknown ID is shown as unavailable. Strict `serverOverrides` only accepts verified IDs and `{enabled:boolean}`, up to 128 entries. `auto` and `auto-*` do not become manual executable configurations.

Resetting project enablement removes only `enabled` and legacy `mode:off`; resetting the server - just override it. Removing the manual server clears the global override, project links remain visible. The strategy, argv, initialization/settings and trust are not lost during the usual Off → On and application restart.

<a name="данные-и-запись"></a>

## Data and recording

`LspSettingsStore.load()` builds a separate readonly management snapshot from the directory, effective configuration and `managementEntries()`. For each entry, origin, languages, resolution/source, applicability, lifecycle/reason and all instances by root are reported. Documents store current/observed/pending/stale/unavailable. The enabled attribute is not declared by a running process; an empty observed result does not confirm the absence of errors. The public fields tools and strict `UiSnapshot` have not been renamed.

`setEnabled`, `setServerEnabled` and `setStrategy` capture scope, root, configPath and revisions. Global patch updates its fields via serialized storage. Project writes are serialized to canonical root, save unknown sections and re-verify the file before atomic rename, including Windows retry of the same temporary file. A valid manual form is saved automatically; installation, path testing, and trust remain explicit actions. Subscription to runtime updates evidence separately from baseline/draft; polling is not added. Quick patch updates revisions of a form, preserving its unsaved fields. External conflict rejects the entry and leaves draft; explicitly updating the data allows you to check it before saving it again.

A write error does not change the saved state. Application error after writing returns the saved configuration with a separate `applicationError`; the menu reports that the completion of the process has not been confirmed and prompts you to repeat. New requests remain prohibited by the saved Off. Cleanup maintains a reference to the transport until confirmed completion; the dispose failure can be repeated.

<a name="выполнение-и-отмена"></a>

## Execute and Cancel

The general helper app prepares `prepareUiToolInvocation(scope, "builtin.lsp", "restart", args, assertOwner)` and puts `ui_tool` into the existing queue. configPath, origin root/generation, owner signal, mode and permissions, fingerprint recheck and ToolExecutor checkpoints are saved. The main one uses project-operation owner. No model or key required; Plan/deny/Dont Ask and change of ownership retain restrictions. The Plan card explicitly explains the unavailability of the launch. Six tools and diagnostic context provider are retained; There are no custom LSP commands.

When shutting down, the service first disables and invalidates all affected entries, then waits for cleanup. Late preparation/initialize/request callbacks do not publish ready and diagnostics. The preparation of the built-in TS takes into account the consumers of the general unpacking: canceling one workspace saves its neighbor, the latter cancels the work and clears staging. Enabling does not start the process; the next request creates a new generation. One canceled caller does not stop the shared server of the neighboring request.

Public engine/SDK protocol has been saved. The changes to CLI do not require updating the separate ChiselCodeDesktop concept.
