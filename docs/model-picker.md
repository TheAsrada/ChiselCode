<a name="выбор-модели"></a>

# Model selection

[Documentation](en/README.md) · [Connecting a provider](providers.md) · [Hot keys](keybindings.md#settings-models-skills-and-sessions)

<a id="интерфейс"></a>

<a name="выбрать-модель-для-следующего-сообщения"></a>

## Select model for next post

1. Execute `/model` or click the model name below the input.
2. Find a model by ID or name. The current selection is marked +.
3. Select a line and press Enter or Select. Esc closes the window.

The search covers the entire available catalog. Price and feature information is only shown when available. If the directory is out of date, select the action **Update directory**: The normal successful response is cached for five minutes, a forced update requests it again.

For ChatGPT, the list is loaded from the selected account directory. When the service returns an empty directory or rejects the request, the window shows the reason and leaves manual entry and update available.

The Context field for a ChatGPT subscription shows the Codex working window. The Context panel uses the same limit. If the service did not report the window size, the field is missing. [Window calculation](architecture/chatgpt.md#model-context-window).

Starting from CLI 0.6.59, for GPT‑6.2 Sol, Astra and the known `gpt-latest` aliases, ChiselCode automatically selects a separate system prompt. Other models use generic text. Plan and Build have normal permissions. [Which IDs are recognized](architecture/system-prompt.md#solution).

<a name="глубина-рассуждений"></a>

## Depth of reasoning

Run `/effort` to see the active model and the levels to connect it to. ↑/↓ moves the selection, Enter applies the level, Esc returns focus and draft. The `+` sign marks the current selection. If you know the available level, run for example `/effort high`. The command `/effort auto` returns **Auto**: the request leaves without a depth parameter, and API uses its default value. If a connection reports this value, it is marked in the list.

The set of levels depends on the model and profile. If there are no confirmed levels, a window shows the reason and the request is sent in Auto mode. For your own gateway [, declare the model capabilities in `provider.json`](custom-providers.md#depth-of-reasoning-at-the-gateway).

The choice is stored in the conversation separately for each profile + model pair. If you return to the previous pair, its level will be restored. Old sessions and new conversations start with Auto. The level selected on the main page before the first message will go to the opened conversation. When sending, the level for all rounds with tools is fixed. Messages already in the queue use their selection.

![Window /effort in OpenTUI, 80×24](assets/reasoning-effort/effort-80x24.png)

<a name="сменить-аккаунт"></a>

## Change account

Open the “Profiles” tab with the mouse or via Tab to the subsection strip and ←/→ and select the configured connection. This only changes the list of models: to switch the conversation, then select the model of this profile. Having the same model name on two profiles does not make them the same account. To add a profile, click “Settings”; creating a profile is described in [connecting services](providers.md#work-and-personal-accounts). In the settings themselves, a profile is selected for the conversation using a separate “Use connection” action.

<a name="ввести-id-вручную"></a>

## Enter ID manually

Via Tab, go to the actions, use the arrows to select “Enter ID” and press Enter, specify the exact model name and confirm the selection. This is useful if the service does not support a list of models or a new model has not yet appeared in the catalog. Entering the ID itself does not check availability: send a short request.

<a id="состояние-и-выполнение"></a>

<a name="что-происходит-с-работающим-запросом"></a>

## What happens to a running request

The model, profile and address of API are recorded when sending a message. Changing your selection during operation applies to the next message sent; requests already submitted, including the queue, retain the same selection.

Starting with CLI 0.6.50, the last explicitly selected profile and model are saved between runs, even if the conversation has not yet been created. The new conversation inherits the current selection, the restored one uses its own saved profile and model. Opening history does not change the last explicit choice. The `--model`, `--profile`, `--provider`, and `--base-url` options take precedence at startup and do not themselves overwrite this selection.

Quick Select does not change the default profile and connection model and does not save new keys. If the saved profile is deleted or linked to another provider, the launch uses the normal connection settings. In `/settings`, the Use Connection action updates the remembered selection. Autosaving the model of an already selected connection updates its model; editing another profile does not select it for conversation.

<a name="если-модели-нет-или-список-не-загружается"></a>

## If there is no model or the list does not load

- Check your profile in settings. For ChatGPT, check your account login; to connect via API, check the address and key.
- Update the directory using the “Update directory” action or enter a known ID manually.
- Check the availability of the model in the service account. A name from someone else's account or another gateway may not be suitable.

<a id="исследование-и-проверка"></a>

[Solving connection problems](troubleshooting.md#checking-the-connection) · [Select and save device](architecture/model-selection.md).

Tab/Shift+Tab bypasses the subsection bar, search, list and actions. On the small screen, the arrows in the “Actions: …” line select an operation; Enter or Space does it.

![Real OpenTUI: models and named actions](assets/menu-keybindings/after-models-80x24.png)
