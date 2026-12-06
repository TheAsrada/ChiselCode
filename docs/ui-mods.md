<a name="изменить-интерфейс-расширением"></a>

# Change interface with extension

[Documentation](en/README.md) · [Extension packs](extensions.md) · [SDK compositions](extensions/ui-composition.md)

Available starting from [CLI 0.6.33](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.33). Version 0.6.32 does not support this contract.

Forms, standalone panels, media, native props and agent events are available starting from [CLI 0.6.38](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.38).

<a name="создать-под-свою-задачу"></a>

## Create for your task

Ask the agent, for example: “Make a bar above the message with the number of background tasks, change the logo and shorten the tooltips.” The agent can load the built-in skill `extension-creator` himself. For an explicit choice send:

```text
/extension-creator Добавь панель над вводом с кратким состоянием проекта
```

The skill describes the current SDK. The names, explanations and README of the created extension must be in the user's language. The agent passes the completed ESM package to the `create_extension` tool. The manifest in the form of JSON-text, the sources and README are included in the `files` object. The tool passively checks the manifest, paths, ESM syntax, and known imports. Macro imports need to be removed when building. After checking, the package is installed disabled and untrusted. The extension code has not yet run.

The skill guide shows when one `index.mjs` is enough and how to move the panel to a separate `ui/panel.mjs`. [Package structure and example object `files`](../skills/bundled/extension-creator/references/package-layout.md).

Open **Settings → Extensions**, select the package and click **Trust and enable**. Review the content and establish trust. After successfully activating the UI extension with `kind: "ui"`, open the desired conversation and check the appearance and actions. `source.snapshot` data is checked when displayed. If the button declares a combination, first move the focus to the expansion area by clicking or via **Alt+U**. Disabling will return the default elements and save the draft.

In current sources, if there is an activation error, open the “Now” line and the hint in the card. After fixing, keep the same package ID, select **Update from file** and trust the new SHA-256. A successful UI package is applied in open conversation. [How to correct registration](extensions/testing.md#activation-error-in-opentui).

<a name="что-можно-изменить"></a>

## What can be changed

An extension can add elements before or after the standard section, hide it, replace it with its own tree, or wrap the standard content. Messages, groups of tools and skills, diff and cards, loading and progress, logo, tabs, tooltips and input elements, sidebar and its sections are available. All 29 site names are listed in [SDK](extensions/ui-composition.md#interface-sections).

Several extensions are added in a certain order. The wrapper can preserve the result of previous extensions. Text, forms, and containers use the selected theme; the extension can set its own local colors and borders. Input fields, selection, Markdown, code, images and interactive graphics are available. The stand-alone panel also appears when the side panel is closed; a narrow terminal carries it above the input. **Alt+U** opens the shown elements and control panels. After selecting a field, Tab/Shift+Tab moves between elements, Esc returns to the chat.

The kernel retains the native editor and secure permissions, trust and settings windows. Wrappers `App`, `Main`, `Home`, `Composer` must save the standard content once. The tool error also remains visible. UI provider error returns standard plot view. In the current sources, the bottom line shows the contribution ID and site, and for a circuit error indicates the SDK field. [Package diagnostics](extensions/testing.md).

`Composer` saves the editor and its behavior. The extension can change the default frame, colors, title, padding and tooltip through native props, and also design `PromptHints` and `PromptControls` separately. Example [Refined Composer](../examples/extensions/refined-composer/README.md) changes the design of the standard frame and the color of the tooltips.

<a name="когда-нужен-перезапуск"></a>

## When is a restart needed?

`kind: "ui"` is suitable for views, panels and their own tools. The UI tool is launched by an explicit user action through a regular conversation queue, with Plan/Build, guards and confirmations. It is not added to the model's toolbox.

A standard extension can intercept messages, model queries, and tool calls, return a local response, wait for user action in its panel, and observe execution. The modified tool goes through the usual checks. [Event contract](extensions/agent-events.md).

Use a standard package for agent commands, services, runtime hooks, context providers, or application themes. OpenTUI activates the reviewed package in the current workspace when you enable it. Reviewed updates also apply in the current workspace. Settings changes for an already loaded standard module apply at the next launch.

Trusted JavaScript runs inside a process with user rights. UI-lifecycle isolation is not a system sandbox and does not unload already imported JS. Use `--no-external-extensions` to run the standard interface without external code; [restoration](extensions.md#startup-statuses-and-recovery).

<a name="пример-настоящего-интерфейса"></a>

## Example of a real interface

The [Note Studio package](../examples/extensions/studio/README.md) features new forms, tabs, code and an interactive map. [Checks and real shots](contributors/reports/extension-widgets.md).

The [workbench](../examples/extensions/workbench/) package changes the logo, the design of the answers, and adds a panel and a detail window. The footage below is from a test script that adds a record button to the example to check permissions. [Report with checks and frames](contributors/reports/ui-composition.md) also contains the original terminal captures.

![Panel and response design after switching on](assets/ui-composition/live-workbench.png)

![Narrow terminal](assets/ui-composition/narrow-workbench.png)
