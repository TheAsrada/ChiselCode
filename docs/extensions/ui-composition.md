<a name="композиция-интерфейса"></a>

# Interface composition

[Extension development](README.md) [Enabling and agent creation](../ui-mods.md) [Architecture](../architecture/ui-contributions.md#composition-and-live-ui)

Addition SDK v1 starting from CLI 0.6.33. Old packages are compatible with the current host; published 0.6.32 does not support this contract. The new field `kind` is rejected by the old host, so the UI package is not partially activated in it.

Extended components, local handlers, native props, standalone panels and `requires` are available starting from CLI 0.6.38. [Full contract interactive UI](interactive-ui.md).

<a name="зарегистрировать-оформление"></a>

## Register your design

Manifest with `kind: "ui"` is loaded as a separate live UI lifecycle in OpenTUI. Example [workbench](../../examples/extensions/workbench/index.mjs) - self-contained ESM without dependencies on the renderer. For installation, a folder with manifest and `.mjs` is enough; no separate assembly required.

```js
ctx.ui.register({
  id: "message-frame", slot: "render", surfaces: ["AssistantMessage"],
  scope: "conversation", title: "Рамка ответа", order: 40,
  source: {
    snapshot() {
      return { revision: 1, state: "ready", render: {
        mode: "replace", content: {
          type: "box", border: true, tone: "accent", children: [
            { type: "text", text: "Ответ", bold: true },
            { type: "native" }
          ]
        }
      } };
    }
  }
});
```

This is the same `ctx.ui.register`, with a new slot. Scope, actions, readonly binding, source restrictions and cleanup are preserved. The provider JavaScript is called when the cache is updated, not during React render. `subscribe(binding, changed)` reports changes and returns Disposable. `revision` is incremented by a counter; The clock value is not suitable for this.

| `render.mode` | Behavior |
| --- | --- |
| `before` | Add tree before previous layer |
| `after` | Add after previous layer |
| `replace` | Replace layer; `native` in the tree saves it once |
| `hide` | Remove area, `content` missing |

Order: `order` from 0 to 100 (default 50), then extension ID and contribution ID. Each next layer works with the result of the previous ones. Only `replace` can contain `native`; re-embedding is prohibited. Loading, stale, error and unavailable do not replace the standard section. The source error shows a notification outside the modifiable regions.

<a name="дерево-элементов"></a>

## Tree of elements

`UiNode`, `UiRenderPatch`, `UiSurface` and the `UI_SURFACES` list are exported from the public SDK. For an executable package, use injected `sdk`; TypeScript types are removed during build.

| element | Fields |
| --- | --- |
| `text` | `text` up to 2000 characters, `tone?`, `bold?` |
| `value` | `field`: `text`, `title`, `state`, `count`, `path`; `tone?`, `maxLength?` 1–20000 |
| `box` | `children`, `direction?` row/column, `gap?` 0–3, `padding?` 0–2, `border?`, `tone?`, `grow?` |
| `button` | `label`, `action: {id, args?}`, `hotkey?`, `tone?` |
| `native` | Contents of the previous layer, `props?` for standard design |
| `input`, `select` | Form fields with local handlers |
| `markdown`, `code` | Rich text and code |
| `image`, `canvas` | Byte images and interactive color areas |

Any element can have a stable `key` in UI ID format. Adjacent explicit keys are unique. Do not change the key when updating the signature. For lists, specify keys so that rearranging elements preserves their state. A native section without an explicit key receives a persistent key. `grow: true` needs container wrapping stretch tape. Row allows transfer if there is insufficient width; for vertical panels use column.

Tones: `muted`, `accent`, `success`, `warning`, `error`. The `style` common field supports palette tokens and `#RRGGBB` dimensions, flex, borders and text attributes. There are no arbitrary terminal escape sequences, JSX, or references to the controller. Handlers are registered separately via `ctx.ui.on`, only identifiers remain in the tree. Rows are cleaned by the same sanitizer/redactor. `value` reads site-specific structured data; it is not a boilerplate language or parsing rendered strings. Unknown value is empty. The history and full result of the tool are saved regardless of the design.

Limitations: 128 nodes, depth 8, up to 32 children per container, 64 KiB snapshot, 256 KiB snapshot cache on registry/binding. 12 contributions and 8 views per extension are saved, provider cooperative deadline is 2 seconds and coalescing up to 10 updates/s. The total number of UI packages is limited by the total limit of installed extensions.

<a name="участки-интерфейса"></a>

## Interface sections

| Region | Names |
| --- | --- |
| Main layout | `App`, `Main`, `WorkspaceTabs`, `Header`, `Home` |
| Home | `HomeLogo`, `HomeHints` |
| Tape | `Transcript`, `UserMessage`, `AssistantMessage`, `SystemMessage`, `CommandOutput` |
| Submissions | `ToolActions`, `Skills`, `FileDiff`, `ChatCard`, `Compaction` |
| Agent's work | `RequestStatus`, `ToolProgress` |
| Enter | `Composer`, `AbovePrompt`, `BelowPrompt`, `PromptHints`, `PromptControls`, `StatusLine` |
| Sidebar | `Sidebar`, `SidebarMenu`, `ContextPanel`, `AgentTree` |

`Header` refers to the session header without workspace tabs. The site appears only together with its regular component. For example, a closed Sidebar is not created by the extension itself; for a permanently visible stripe use `AbovePrompt`.

`App`, `Main`, `Home`, `Composer` save native exactly once. Hide or replace without native is skipped for them. Error lines and the tape containing the error are similarly protected. Permissions, trust, settings and modals remain outside the composition. Core saves the draft, cursor and reading position when rebuilding the native wrapper; switching the conversation continues to use its own representation.

<a name="действия-и-lifecycle"></a>

## Actions and lifecycle

The contribution, view, action, event and node ID corresponds to `^[a-z][a-z0-9_-]{0,63}$`. For the event, `counter-next` is suitable, and `personal.focus-panel` is suitable for the package ID. Register the handler via `ctx.ui.on("counter-next", handler)` and declare the action `{ id: "next", label: "Дальше", type: "event", eventId: "counter-next" }`. The button in `source.snapshot` links to it through `action: { id: "next" }`. The `hotkey: "alt+o"` field is set at the `type: "button"` node. **Alt+O** works with focus in the expansion area. [Full example in extension-creator](../../skills/bundled/extension-creator/SKILL.md#package-contract).

Pass `ctx.add({ dispose() {} })` to clean up activation resources. If there is already a cleaning function, wrap it in `ctx.add({ dispose: cleanup })`. `source.subscribe` also returns an object with method `dispose`.

Button refers to the declared own action. Own view, own tool and own event handler are allowed. Fields and selections pass typed events through `ctx.ui.on`. `slot: "pane"` creates a separate panel with `placement`; it does not depend on the visibility of the standard Sidebar. An absent action or someone else's name does not receive authority; arguments and revision are checked against the saved snapshot. Alt+U opens a host-owned list of displayed items and collapses panels. Mouse or selecting a field gives it focus; Tab/Shift+Tab moves between elements, Esc returns to the chat. System combinations retain priority.

UI packages register UI/views, chat formatters, custom tools and Disposables. Commands, services, guards, context providers and themes in such a package are rejected with rollback activation. For them, use the standard package. The UI-tool button attaches a single confirmed handler to the normal core-scoped runtime. The guards of the main workspace, permissions, queue and checkpoints are saved. Disabling the UI-owner cancels the waiting for approval and execution of its tool.

UI scopes belong to the workspace/package pair. Changing one does not stop the core or neighboring package. Factory UI package receives a new settings snapshot when the settings revision changes; The JS module is imported via the canonical path without cache-busting. Store Mutable state inside activation, taking into account the conversation ID. Headless runtime does not activate UI packages.

If an update moves a standard package already known to the current boot plan to `kind: ui`, a restart is needed first: the host does not mount the new UI on top of the old code with the same ID. A failed cleanup also retains a restart requirement.
