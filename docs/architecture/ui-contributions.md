<a name="ui-contributions-внутренних-расширений"></a>

# UI contributions of internal extensions

[Architecture](../architecture.md) · [User Help](../interface-contributions.md) · [Report](../contributors/reports/ui-contributions.md)

This is a working internal linked API built-in capabilities. [Public SDK and external loader](external-extensions.md) adapt it to the prepared trusted package; external context does not receive private core navigation constructors. Installation, update, removal and Settings use managed store and exact-content review. Data-only contracts and AbortSignal do not create an OS sandbox and do not interrupt the synchronous infinite JS callback.

<a name="регистрация"></a>

## Registration

`src/extensions/index.ts` exports `UiContribution`, `UiDetailsView`, `UiBinding`, `UiSource`, `UiSnapshot`, `UiDetailsPage`, `UiRow`, `UiAction`, `UiActionUse`, `UiTone`, `UiOwnerSummary`, `OwnedUiContribution`, circuits `UiSnapshotSchema`, `UiDetailsPageSchema`, `UiActionUseSchema`, `UiRowSchema` and core consumers `ExtensionUiRegistry` / `UiSubscription`. Contracts do not import React, OpenTUI or controller.

`ctx.ui.register(contribution)` and `ctx.ui.registerView(view)` are part of the existing staged lifecycle `WorkspaceExtensionScope`. Identity - canonical workspace, scope instance, host-assigned extension ID and local ID. Local ID corresponds to `[a-z][a-z0-9_-]{0,63}`. Metadata and feature links are captured upon registration; Late registrations, duplicates and erroneous metadata are rejected. Publication occurs after the general seal. Rollback and reverse disposal continue to cleanup the remaining resources after an error.

Five slots: `status`, `context_section`, `menu_entry`, `render` and `pane`. `render` available with 0.6.33; The individual panels are described in [interface composition](../extensions/ui-composition.md). Menu group is limited to `conversation`, `project`, `extensions`; core groups remain first. The order is stable by order, extension ID and local ID. Identical local IDs of different extensions are allowed. Renderer selects Palette, dimensions, placement and input ownership.

```ts
import type { ChiselExtension, UiSnapshot } from "../../src/extensions/index.js";

export const extension: ChiselExtension = {
  id: "linked.review",
  activate(ctx) {
    // Cache заполняет штатная доменная работа, не открытие интерфейса.
    const cached: UiSnapshot = {
      revision: 1, state: "empty", detail: "Проверки ещё не выполнялись",
      action: { id: "open" },
    };
    ctx.ui.register({
      id: "review", slot: "context_section", scope: "conversation",
      title: "Проверка проекта",
      actions: [{ id: "open", label: "Открыть", type: "view", viewId: "review" }],
      source: { snapshot: () => cached },
    });
    ctx.ui.registerView({
      id: "review", scope: "conversation", title: "Проверка проекта",
      page: () => ({ revision: 1, state: "empty", summary: cached.detail }),
    });
  },
};
```

`UiSource.snapshot(binding)` returns readonly cache DTO, `subscribe(binding, changed)` - disposable subscription. Named view has `page(binding, {cursor?, search?})` and optional subscription. Revision is monotonous; row IDs are stable. Do not perform tools, model, network, analysis/scan, or random reading of files inside the provider. Activation can connect cache events; it doesn't run the command.

<a name="binding-и-данные"></a>

## Binding and data

Core assigns `UiBinding.workspaceRoot`, `scopeInstance`, optional conversation/session IDs, generation and signal. Before Session, its ID is missing; browsing does not create a Session. The Conversation provider only receives readonly `read.ownerSummary()` and `read.subscribeOwner()`, limited by its owner. In the current sources, the conversation summary also contains optional `modelSelection: {provider, profileId, model}` without credentials. The Workspace provider does not receive this projection, conversation/session identity, or other people's owner counters. `UiSnapshot.visible: false` hides contribution from the general projection, preserving its subscription; this is additive SDK v1 capability `ui.visibility`. Mutable Session, controller, SDK, credentials and raw environment are not issued.

`ExtensionUiBinding` - application adapter, not extension port. It associates the visible controller with the scope, unsubscribes during switch/replacement and stores selection/cursor/search/scroll by owned view key. Closing the UI cancels readonly requests; runtime background tasks and helpers continue existing ownership. Old results fenced by scope instance, binding lifetime, generation and request serial; old revisions are ignored.

Strict DTO schemas accept plain text, states `loading/empty/ready/stale/error/unavailable`, tones `muted/accent/success/warning/error`, counts, rows and declared action uses. ANSI/OSC/C0/C1 and secrets are cleared to cache/publication. Malformed, oversize, throw and timeout are isolated fallback “Data not available.” Plain data is not included in model messages or new long-term memory.

Row IDs are unique within a list and page. UI scope is obtained through a narrow host path without listing skills. Changes in tracked documents update the LSP cache even for the backend that did not send diagnostics; opening view does not add analysis.

| Limitation | Meaning |
| --- | --- |
| Contributions / named views on extension | 12 / 8 |
| On workspace scope | 64 / 32 |
| Snapshot / page | 64 KiB sanitized JSON |
| Title / detail | 120 / 2000 characters |
| Section preview | 8 rows |
| Page / mounted list window | 100 / 64 rows |
| Generic viewer cache | One limited page and summary, less than 256 KiB |
| Initial/cache request | 2 seconds, cooperative cancellation |
| Publications | Coalescing up to 10 per second at source |
| Compact status | Up to 3 items and one overflow |

Retry explicit. Subscription events update cache; There is no permanent polling/retry loop. Registry does not format history to output delta. Headless runtime registers descriptors, but does not bind UI providers.

<a name="действия"></a>

## Actions

Static `UiAction` declares `view` with owned local view ID, `tool` with local tool name, or `core` with private attested navigation reference. DTO only contains `{id, args?}`. Unknown IDs, foreign tool names and legacy snapshot/page actions do not receive authority. Core references create internal composition; they are missing from linked exports and are not restored from JSON.

Dispatcher grabs owner/generation/key/revision/args before await, checks live action and dedupe pending mutations. Own-tool action only accepts `ext:<host-owner>:<local-tool>`, schema-valid input and private application receipt. `prepareUiToolInvocation` does not register the slash command: it is included in the regular `TuiTabExecution` queue and `runExtensionCommand` / session tool runtime. Plan, permissions, approval arbiter, guards, policy rechecks, coordinator, cancellation, artifacts and checkpoints are saved. Closing a view does not roll back an already accepted effect; the result is saved to the original owner.

Navigation does not call the model and does not wait for busy main. Background/subagent controls use the same narrow verified ports; generic arbitrary writes/processes do not bypass the executor. Resource busy retains the existing typed result and lease. Hidden secret args are not executed as a string with placeholder.

Chat API saved. Core targets `subagent` and `background_task` open with a common owner adapter; `open/promote/stop/wait` retain the same restrictions. Backward-compatible `extension_view` contains local `viewId` and optional bounded informational `dataRef`; extension ID is taken from owned presentation. The saved target is not an execution capability. A missing view indicates unavailability without replay/model/tool.

## Production consumers

LSP registers status, section and menu entry with generic analysis view. `LspService.uiStatus()` reads service-owned frozen cache; `subscribeUi()` reports changes to configuration/lifecycle/diagnostics/workspace revision. View does not call `status()`, `collectContext()` or diagnostics. Counts refer to tracked evidence; unknown/stale do not confirm the absence of errors. UI coordinates are one-based, protocol character remains UTF-16. Restart is a separate explicit action of its own process tool.

Background Tasks registers menu/status and opens an existing viewer. Backend, logs, leases, promotion snapshot confirmation and child attribution are saved. Subagents register status/navigation, tree renderer and F7 remain core-owned. Independent fixture `tests/fixtures/ui-extension.ts` uses only linked exports; the regular `runOpenTuiAgent` displays it without the feature-ID switch.

In current sources, `status` is displayed in the F9 list and through the “Service Status” menu item; footer does not contain contribution buttons. F8 allows owned navigation `/tasks` through the same subscription/action revision, F7 preserves the previous tree. Registry, SDK and status sources do not change.

Generic renderer uses shared Dialog, Palette, scrollbox and captured keyboard hub. Enter/Space in menu focus opens the selected item, and `/` focuses the search. Captured owner saves the draft and does not pass Enter to the new window. Details have bounded pagination/search and one window list. Mouse down/up captures the action; drag and late shift owner do not redirect effect. Approval has priority; Ctrl+C in view does not cause main cancellation.

Related contracts: [Chat presentation](extension-chat.md), [Background Tasks](background-tasks.md), [Helpers](subagents.md), [Side requests](../side-questions.md).

[Return to architecture](../architecture.md)

<a name="композиция-и-live-ui"></a>

## Composition and live UI

Solution for 0.6.33: extend the existing registry with the declarative `slot: render`, rather than passing it to a React/OpenTUI extension or a second UI runtime. Public `UiNode`/`UiSurface` are defined in `extension-sdk/ui-composition.ts`; core schema checks plain DTO, depth, volume, unique keys and the only native embedding. SDK v1 remains compatible with older packages.

`UiSurface` collects sorted cache patches around a standard node. `native` belongs to the previous layer. Sources and tools are not executed in the paint path. Tree or source error leaves native. The subscription stores the paths of rejected fields or an incompatible mode message in host diagnostics. The notification outside the composition shows this diagnostic along with the contribution and the site. Exception texts and values ​​from snapshot are not included in the diagnostics. Root/input/error owners are saved once; protected dialogs are not render sites. The height of the ribbon is distributed by flex-layout after the added panels. When rebuilt, the wrapper host restores cursor and scroll; stable keys save regular updates without remount.

Explicit `manifest.kind: ui` is selected to enable without restarting. `UiExtensionRuntime` owns a separate mount on canonical workspace/package. The entered path is matched against the cached canonical identity, including symlink/junction and macOS `/var`/`private/var`; metadata reads do not access the file system. It uses the same loader, exact-content trust, runtime snapshot, module import and use leases. Allowed UI/chat/tools/cleanup; runtime registrations, model commands, services and themes do not go through this lifecycle. Regular packages save a boot snapshot. Headless and `--no-external-extensions` do not launch UI mounts.

`UiSubscriptions` combines views by attested identity, preserving the original scope of each view/action. UI tool receives private receipt with base scope, handler and UI lifetime. `runExtensionCommand` attaches this handler to the normal core runtime: the guards of the main workspace remain mandatory. The UI mount signal is included in the general signal, including when waiting for confirmation. JSON does not create a receipt. Reloading one package does not cancel someone else's UI tool or background processes. An unconfirmed cleanup blocks remount until a restart and is reflected in the directory.

`create_extension` - regular `library_write` tool. Prepare checks manifest, paths and JavaScript with passive Acorn parser. It does not call Bun transpiler, import, or macro expansion; macro imports are rejected before permissions. AST gives default export and known imports without executing the source. Execute creates a private temporary source and calls the old PackageManagementService; atomic commit is always disabled and without trust receipt. The agent does not write registry, does not activate the package, and does not confirm its digest. The built-in `extension-creator` explains the contract and ends with a Settings review.

After exact trust, the source of the load error is determined in the loader, and the argument error SDK is determined at the registration point. The host only carries the generated SDK hint from the private error table. Free-form exception text, nested causes, and field values ​​are not read for diagnostic purposes. On failure, `ExtensionHost` revokes the owner and clears its own registrations and resources. Live runtime saves diagnostics by workspace and package. If an update fails, Settings shows the status of the package that is actually running, along with the reason why the update failed. A handled activation failure does not itself require a restart.

<a name="сопоставление-с-claude-code-mods"></a>

### Comparison with Claude Code mods

Anthropic primary sources as of October 16, 2026 examined. [Overview of mods](https://code.claude.com/docs/en/plugins/mods/overview) describes in-process JavaScript/TypeScript hooks: UI, tool and request events pass through plugin handlers. Installation, disabling and updating use the normal plugin lifecycle. The module can access files, network and process data; mods are not OS sandbox. Permission prompt is excluded from the interface change.

[UI API](https://code.claude.com/docs/en/plugins/mods/interface) uses named render sites and `ui.render` with matcher by component. `next(e)` continues the chain; the resulting engine reference can be built into your tree, maintaining the standard display. Your own tree replaces the plot. The documentation separately describes checking elements with fallback, updating via invalidate, panels, the bar above the input and keyboard ownership. In ChiselCode these principles are expressed by cache patches and `native`; The Claude API format is not copied. Our SDK does not extend tool permissions through the UI.

In the official [token-weather](https://github.com/anthropics/claude-code-playground/blob/main/claude-code/mods/token-weather/hooks/token-weather.mjs), the session start and turn end events update the limited reading history, and a separate render handler draws a bar over the input. This confirms the useful separation of data collection and drawing. Our source/subscribe and bounded snapshots maintain this separation in the existing architecture.

<a name="интерактивный-ui-и-middleware--0638"></a>

## Interactive UI and middleware – 0.6.38

Solution 0.6.38: supplement SDK v1 and the previous host lifecycle. `requires` and immutable `SDK_CAPABILITIES` allow checking of additions to import, without false compatibility with the old host. No separate renderer or extension access is added to OpenTUI/React. [Public elements](../extensions/interactive-ui.md) and [agentevents](../extensions/agent-events.md) are described separately from the historical contract 0.6.33.

UI registry stores owned handlers `ctx.ui.on`; snapshots contain links to them, but not functions. `UiSubscription` checks revision, node, event type and field/selection data, then sequentially calls the outside paint handler with the owner's lifetime. The binding of a particular interaction receives a cleared `presentation` with the site name, instance, and structured values. The unknown/foreign handler is rejected, rollback/dispose unregisters and stops waiting.

`extension-composition-context` masters shown control targets, focus, draft fields and collapsing panels. Identity includes conversation/generation, contribution, render instance and key. Duplicate fields in different messages do not share focus. When you move a sidebar, the instance is preserved, so the text and cursor are restored; deleting the selected node returns focus to the editor. Native focus effects take into account UI focus and do not intercept it after closing Alt+U. Confirmations remain separate input owner; system combinations pass before widget handlers.

`opentui-extension-elements` converts checked elements into standard Input/Select/Code/Image and message formatting; canvas is drawn in segments with a coordinate identity. Image accepts bytes, checks dimensions before decode and does not perform network/file calls from snapshot. `extension-presentation` translates local colors and styles; native props are applied to native elements without passing values, events or controller refs. Forms and callback faults use the old fallback with visible notification.

The design of a regular textarea preserves its React key and the children form: the only editor remains one element in both the regular and compact layouts. Wrapping it in an array changed the reconciliation path during resize and recreated the native editor. The Settings and side query checks preserve assertions on identity, text, and cursor when returning to input.

`slot:pane` is independent from the standard Sidebar. Layout reserves the column before calculating the ribbon width. If there is not enough space on the main panel, it moves to a scrollable area above the input; several panels maintain registry order. The disclosure belongs to the host and does not change with a new snapshot. It is accessible with the mouse and via Alt+U.

`AgentEventPipeline` belongs to the standard workspace scope and is registered/unregistered by the same activation frame as guards/context/tools. Narrow port is passed to runtime/executor/model invocation; mutable scope and Session don't cross it. The chain checks plain data and one-time `next`, makes the final decision before effects and combines signal operations with lifetime. Foreign call IDs, unsupported fields and exceeding the output budget are rejected. UI lifecycle does not receive runtime registrations.

The tool call interception is located after the durable replay/dedup check and before the actual selection of handler/prepare/permissions. The updated name and arguments are stored in the invocation record; the original model request remains in the transcript. The synthetic result clearly indicates that the tool did not run. `tool.result` receives only text/data after a successful effect; the original failures/denials are not passed to it. Before waiting, the post-effect handler core normalizes and preserves `originalResult` and a successful durable outcome. Failure/cancellation of processing does not turn a completed mutation into an unknown or repeatable action; the result is shown with a notification. The full original result and its artifact are preserved regardless of the filter.

Model hooks work in the main agent/helpers' TurnRunner and in the model port commands; internal context summaries are excluded. Request replacement saves captured transport/tools and ceiling output budget. Model selection is relative to the current provider/request; accounting uses the actual model. The response filter buffers the text before applying it, so the transcript and live tape get the same result. Observed usage and true refusal are not replaced by the extension response. After a filter error, the cost of the response already received is retained.

Runtime observers receive a cleaned copy after regular listeners. Their error removes only the faulty observer and spawns core-owned `extension_notice`; the executed action and other listeners save the result. All information about inspections and personnel is in the [report](../contributors/reports/extension-widgets.md).
