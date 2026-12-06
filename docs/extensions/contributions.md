<a name="представления-guards-и-lifecycle"></a>

# Views, guards and lifecycle

[Extension development](README.md) [Tools and commands](tools-commands.md) [Checks](testing.md)

Default factory receives frozen `{sdk,manifest}`. She returns `id/version/apiVersion/entry/activate`. Runtime helpers are injected by the same host, so the compiled application does not need bare-module resolution from the extension folder. Don't store Session/workspace in a singleton factory.

Activation context contains workspaceRoot, lifetime signal, registration ports and `add(disposable)`. It does not have execute/file/process/model capabilities. Metadata/callbacks are captured during registration. Late/duplicate/aborted/disposed registrations are rejected; a successful seal publishes the entire frame. Optional failure removes only its registrations/resources; required linked/builtin failure maintains strict rollback scope.

<a name="chat-и-ui"></a>

## Chat and UI

`ctx.chat.register({id,render})` registers the formatter and returns `void`. Safe summary/cards returns callback `render`, not a registration call. Tool/command `chat: {title, view}` selects formatter. Formatter receives frozen data, does not change the executed result; the error gives an existing fallback. `extension_view` leads to owned named view. Do not serialize callback, token or path as authority in Session.

`ctx.ui.register` supports `status`, `context_section`, `menu_entry`, `render` and `pane` for [interface composition](ui-composition.md); `registerView` - summary/key/value/paginated list. Slot scope - workspace or conversation. Core controls Palette, dimensions, focus and keyboard/mouse. External actions — open own view, call own registered tool or registered local UI handler. Forms, panels, design and media are described in [interactive UI](interactive-ui.md). Private core navigation constructors, JSX/renderables and raw input handlers are missing.

The exact DTO/scoping/limits coincide with the [contract UI](../architecture/ui-contributions.md): 12 contributions and 8 views per extension, 64 KiB snapshot, 8 preview rows, page up to 100 and mount up to 64 rows, cache up to 256 KiB, readonly provider timeout 2 seconds, coalescing up to 10 publications/second. For pre-Session data use empty/unknown; The UI does not create a Session or model request.

`binding.read.ownerSummary().modelSelection` contains optional `{provider, profileId, model}` of the current conversation. Request capability `ui.modelSelection`; There is no projection for workspace scope. This is metadata without keys and the right to change the selected connection.

`UiSnapshot.visible: false` hides contribution from the UI, saving the subscription for future updates. Capability - `ui.visibility`; Without the field, the previous visibility remains in effect. Snapshot and page read the ready cache; network work is performed by the domain service with cancellation and cleanup.

<a name="context-и-guards"></a>

## Context and guards

`contextProviders.register({id,collect})` receives a readonly invocation snapshot and returns `{text}`. Context enters through regular budget as data, not system authority. Collect doesn't get tools/model. Error and sanitation use an existing pipeline.

`guards.afterPrepare/beforeExecute` receive readonly bounded snapshot. Solution - `continue` or `deny` with reason; guard does not issue approval/Bypass or new rights.

<a name="события-агента"></a>

## Agent Events

The standard package registers `ctx.events.on` for message, model request/response, and tool call/result, and `ctx.events.observe` for cleared runtime events. The chain modifies the data before normal core checks; permissions and ownership remain required. [Decision diagrams, cancellation and saving](agent-events.md). The UI package does not register these runtime hooks.

<a name="собственное-состояние"></a>

## Net worth

Create a token via injected `sdk.createServiceToken<T>(diagnosticId)` and use `ctx.services.provide/get/lookup`. Token belongs to SDK of this package: matching string or JSON does not give access. Workspace registries are independent. Cross-extension services and lookup builtins are not included in API v1.

Explicitly pass the resource to `ctx.add`. Closing the last owner frees the workspace frame; a neighboring conversation of the same root saves a shared service. Dispose does not unload module-level JavaScript and does not prove to stop arbitrary raw effects. Recovery fences of standard worktree/process capabilities are preserved during an unconfirmed cleanup.

<a name="темы"></a>

## Topics

Optional `ExtensionDefinition.themes` declares application palettes outside workspace activation. Core selects rendering and checks full palette/contrast; callbacks and layout are not transmitted. [Types, example and lifecycle](themes.md).
