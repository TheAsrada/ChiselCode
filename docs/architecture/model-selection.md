<a name="выбор-модели-состояние-и-сохранение"></a>

# Model selection: status and saving

[Architecture map](../architecture.md) · [How to choose a model](../model-picker.md) · [Connection](../providers.md)

`/model` used to open General Settings with the "Model" row highlighted. To change the model, you had to open the list, select, return and save the connection. Now the command and model name in composer open a separate popup with direct selection.

<a name="интерфейс"></a>

## Interface

The common `OpenTuiDialog` is used: the background, frame, palette and cancel match the settings and skills. Search - native OpenTUI input with cursor, insertion and editing. The window adapts from 32×10; The wide option adds information received from the provider. Unconfirmed prices, ratings and features are not displayed.

The current model comes first and is marked +. The list shows a limited window, the search covers the entire catalog. Models are combined by ID; the same IDs in different profiles remain a separate connection choice. Filtering and late loading do not associate an action with a line number. The update retains the allocated ID and the old list until the response.

Profiles are taken from configured connections; the directory is requested only for the selected profile, through a regular provider resolver. A successful result is cached for five minutes by service, profile and address API. “Update catalog” asks again; saving the connection clears the cache. Errors are not cached. The catalog is not needed for manual ID and selection of an already known model.

<a name="состояние-и-выполнение"></a>

## Status and execution

`TuiController.modelSelection` stores the next selection separately from the completed query statistics. The previous model's contextual metrics are reset when changing connections. `OpenTuiModelsActions` are tied to the controller and session generation when the window is opened. A late response from a closed window does not update the interface; closed session does not accept selection. Tool confirmation takes precedence over model popup.

When sending a message, the model, profile and address of API are recorded along with Plan/Build and permissions. The queue uses this snapshot when it starts. Completing the previous request updates the statistics, saving the next selection. The new conversation inherits the selected model; restored - your saved model and profile.

`ProjectSessionStore.setPreferences` only changes the metadata under the checkpoints lock and updates the index. History, runtime, checkpoint, token accounting and conversation date are saved. While the request is running, saving the next selection is postponed until the queue of this tab is freed, so that the checkpoint of the running request does not overwrite the metadata. Quick select does not record keys and the global default profile.

In the current sources, `ui.lastModelSelection` separately saves the last explicit choice of `{ provider, profileId, model }` through `updateGlobalConfig`: lock, re-reading the current config and a narrow atomic write saves neighboring changes. The address API and credentials are not copied; When launched, the address is taken from the current profile. The owner check is repeated inside the config lock. The "Use connection" action in Settings updates the same selection and `defaultProfileId`. Autosaving of parameters is performed with `activate: false`: viewing and editing another profile does not select it. Changing an already selected profile updates the runtime of the original conversation; the model in `ui.lastModelSelection` is updated if the same profile is specified there. Opening history and launching with CLI parameters does not overwrite it. [Auto-save contract](settings-autosave.md).

Startup priority: explicit parameters CLI; for a restored conversation - its metadata; for the new main one - the last explicit choice, then the connection settings. A deleted profile or changed provider overrides the remembered selection. The model catalog is not required to recover a known ID. The real `project-startup.ts` checks the save before the first conversation, successive restarts, the priority of `--model` and the actual HTTP request model after recovery.

<a name="глубина-рассуждений"></a>

## Depth of reasoning

`/effort` reads `ModelCapabilities.reasoningEffort` for the current connection. The contract contains levels and an optional `defaultLevel` or a reason for unavailability. `resolveReasoningEffort` checks the selection against this list. Auto and an unavailable value do not create a field in the request.

Session v3 stores an optional dictionary `reasoningEfforts`, where the key is JSON-pair `[profileId, model]`. Auto is represented by the absence of an entry. The UI saves the dictionary via `setPreferences` after the queue is released. When submitted, the `captureModelConfiguration` associates the selection with a profile, model, and capabilities. `AgentRuntime` passes the committed value to `ProviderRequest.reasoningEffort` every round. When redirected by a model hook, the stored level is discarded because it is validated against the original ID. Context compression requests use their normal behavior.

[Selection in OpenTUI](../model-picker.md#depth-of-reasoning) · [Transformation of request in driver](providers.md#depth-of-reasoning).

<a name="исследование-и-проверка"></a>

## Research and verification

Official sources studied:

- [OpenCode DialogModel](https://github.com/anomalyco/opencode/blob/dev/packages/tui/src/component/dialog-model.tsx): search, current, provider profiles and direct selection.
- [OpenCode DialogSelect](https://github.com/anomalyco/opencode/blob/dev/packages/tui/src/ui/dialog-select.tsx): Save selection by value, filter and keyboard actions.
- [Codex ListSelectionView](https://github.com/openai/codex/blob/main/codex-rs/tui/src/bottom_pane/list_selection_view.rs): search, display descriptions at different widths, display filter index to source element.
- [Codex session model selection](https://github.com/openai/codex/blob/main/codex-rs/tui/src/chatwidget/session_model_selection.rs): selection for the current session and linking the action to the original conversation.

Tests use real OpenTUI test renderer: 40×12, 80×24, 120×36, search by ID/name, thousand models, mouse, pages, resize, manual input, errors, late responses, re-Enter, priority approval and save composer. The integration script runs `runOpenTuiAgent` and checks the queued request model after the next selection changes. Checking the storage confirms that the history is intact and the index is updated.

Tab bypasses stripe, search, list and actions on [general focus contract](menu-navigation.md). Manual ID, update and settings are available from the keyboard when the directory is incomplete.
