<a name="интерактивные-элементы-и-панели"></a>

# Interactive elements and panels

[Extension development](README.md) · [Composition](ui-composition.md) · [Hot keys](../keybindings.md#extension-interface-actions)

The SDK v1 add-on is available starting from CLI 0.6.38. Old packages retain the same contract. New ones declare the necessary capabilities in manifest:

```json
"requires": ["ui.controls", "ui.style", "ui.nativeProps", "ui.panes", "ui.media"]
```

The list is provided by `sdk.capabilities`; declarations and `SDK_CAPABILITIES` are exported from `chiselcode/extension-sdk`. An unknown required capability is blocking loading until import. The old host rejects the unknown manifest field. Complete ready-made package: [Note Studio](../../examples/extensions/studio/README.md).

<a name="локальное-действие"></a>

## Local action

Register a handler on activation; snapshot returns only data:

```js
let revision = 1;
const values = new Map();
const listeners = new Set();
ctx.ui.on("note", (binding, event) => {
  if (event.type !== "change") return;
  values.set(binding.conversationId, event.value);
  ++revision;
  for (const changed of listeners) changed();
});
ctx.ui.register({
  id: "notes", slot: "pane", placement: "sidebar",
  scope: "conversation", title: "Заметка",
  source: {
    snapshot(binding) {
      return {revision, state: "ready", render: {
        mode: "replace", content: {
          type: "input", key: "note", label: "Текст",
          value: values.get(binding.conversationId) ?? "",
          onChange: {id: "note"}
        }
      }};
    },
    subscribe(_binding, changed) {
      listeners.add(changed);
      return {dispose() {listeners.delete(changed);}};
    }
  }
});
ctx.add({dispose() {values.clear(); listeners.clear();}});
```

`ctx.ui.on(id, handler)` receives readonly binding, event and saved `args`. The source remains read-only. The button calls the handler through the declared action `{id, label, type:"event", eventId}` and the regular `action:{id,args?}`. This is a separate path from `type:"tool"`: changing local state does not run the model or tool. For files, processes and network, use your own tool and normal permissions. Trusted JS works in-process; this contract is not an OS sandbox.

<a name="элементы"></a>

## Elements

| `type` | Data and behavior |
| --- | --- |
| `input` | Mandatory `key`, `label`, `value`; `placeholder?`, `maxLength?`, `onChange?`, `onSubmit?`, `disabled?`. Events `change`/`submit` contain `value`. |
| `select` | `key`, `label`, `options:[{value,label,description?}]`, `value?`, `onSelect`, `disabled?`. Event `select` contains `value` and `index`; the values ​​of the options are unique. |
| `button` | Previous `label`, `action`, `tone?`; added `key?`, `hotkey?`, `disabled?`. The local action is `press`. |
| `markdown` | `text` up to 20,000 characters; standard formatting of messages with the width of their container. |
| `code` | `text` up to 20000 characters, `language?`; standard OpenTUI code renderer. |
| `image` | `data` - base64 bytes of the image, `alt`, `fit?`: `fit`, `cover`, `fill`. The size is set by `style.width/height`. Host does not open URL or path from snapshot. Invalid format gives a short fallback; The size is checked to 1048576 pixels before decoding. |
| `canvas` | `key`, `label`, `rows` from segment lines `{text,fg?,bg?}`, `onPointer?`, `onKey?`. The segments form their own terminal region. Events contain relative `x/y/button` or `name/sequence/ctrl/shift/meta`. |

Keys `input`, `select`, `canvas` are unique within the contribution. The existing `text`, `value`, `box`, `native` and their sibling-local keys are retained. `canvas` can be updated via source/subscribe; The timer is registered in activation and released via `ctx.add`. In JSX/render callbacks extensions are not executed.

<a name="оформление-и-штатные-элементы"></a>

## Design and staffing elements

All nodes accept `style`: `fg/bg`, `width` in cells or percentage, `height`, `minWidth/maxWidth`, `padding`, `gap`, `grow/shrink`, `border`, `borderColor`, `borderStyle`, `align/justify`, `bold/italic/dim`, `wrap`. Color — active palette token (`text`, `surface`, `accent` and other theme tokens) or `#RRGGBB`. The change is local and does not change the overall theme.

In `style` and native `props`, specify `padding` as a single integer from 0 to 8, `border` as a Boolean value. The type and color of the frame are specified by the adjacent fields `borderStyle` and `borderColor`. The short field `box.padding` accepts a number from 0 to 2. Objects with padding on the sides or nested border design are rejected.

`{type:"native", props:{...}}` retains the previous layer. `props` supports clearance, `title` and `placeholder`. For example, `Composer` allows you to change the frame, color, title, padding and standard input hint. The editing logic, draft, cursor, submission and confirmations belong to the host. Arbitrary handlers, links to the renderer, and changing the editor value via native props are not accepted. Permissions, trust and settings remain outside the composition.

To issue `Composer`, return `render: {mode: "replace", content: {type: "native", props: {border: true, borderStyle: "rounded", borderColor: "accent", padding: 1}}}`. For the standard text color `PromptHints`, use the same `replace` with `props: {fg: "green"}`. The `before` and `after` modes accept only added elements. For ready-made manifest and ESM, see [Refined Composer](../../examples/extensions/refined-composer/README.md).

<a name="панели-и-фокус"></a>

## Panels and focus

`slot:"pane"` requires `placement`: `sidebar`, `above_prompt` or `below_prompt`; He doesn't have `surfaces`. Snapshot contains the usual render patch. `native` is prohibited inside a stand-alone panel. `render.mode:"hide"` removes the panel. The header allows you to collapse it; the same action is available via Alt+U.

Extension sidebars get a separate column. Host reserves its width when calculating the feed. If there is not enough space for chat or the main one is open, the panel moves above the input into a scrollable area. Enabling the standard Sidebar is not required for this. Several panels maintain registry order.

In the current OpenTUI, the host shows the progress of `type:"tool"` and its result in the panel from which the user called the action. Return a clear message to `output`. Permission still asks for a general confirmation window.

Clicking or **Alt+U** gives focus to a specific element. **Tab / Shift+Tab** moves between the shown elements, **Esc** returns to the chat. `hotkey` has the form `alt+s`, `ctrl+shift+k` or `f2` and operates in the scope of this extension; a regular letter - only on the selected button. System combinations of cancel, tabs, settings, and confirmations retain priority. Do not assign normal text editing combinations to formulas.

The snapshot update maintains focus and draft. When you move a panel, the field text is preserved; When the selected element is removed, focus returns to host. The state is divided by binding, contribution, render instance and node key. For repeating tape elements, `binding.presentation` in the callback contains `surface`, `instance` and structured `values` of a specific section. This is data for presentation, not permission to execute.

Handlers for one UI subscription are executed sequentially. The revision, key, event type, handler ownership, input length and selected option are checked. A handler error places the view in an unavailable state with a visible notification; the late result of a closed conversation does not apply. The full history and results of the instruments are independent of design.
