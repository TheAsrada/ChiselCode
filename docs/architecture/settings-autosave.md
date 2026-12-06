<a name="автосохранение-настроек-и-подключения"></a>

# Autosave settings and connections

[Documentation](../en/README.md) · [Architecture](../architecture.md) · [User script](../interactive.md)

Status: accepted, implemented in [CLI 0.6.51](../../CHANGELOG.md#0651---2026-11-09).

<a name="решение"></a>

## Solution

`SettingsAutosave` serializes each form's entries, concatenates pending input, and provides a common `flush`. Switches are recorded immediately; The text waits 350 ms and undergoes standard validation. `SettingsPanelControl.flush` returns the result of the entry: Settings completes all panels before navigating or closing. The error blocks the transition, saves the input, and allows the entry to be repeated. Confirming an old snapshot updates the baseline/revision, but does not gain the right to override the newer input. Returning to the original value during a write also goes through a queue.

Load, search, and focus do not create a write operation. The panels remain mounted; The global/project scope transition first completes the write and then loads the values ​​of the new scope. Services retain the same atomic updates, revisions checks, and secure storage of secrets. The profile records only changed fields relative to the confirmed snapshot; a conflict of the same field retains the external meaning and communicates the cause. Foreign configuration fields remain in place.

<a name="подключения"></a>

## Connections

`settingsDraft()` no longer generates a profile ID from the provider definition. An empty config and an empty v1 migration gives an empty profile dictionary. Creation begins by explicitly adding and entering an ID. The view loads the values ​​and updates the baseline without selecting the conversation model. Parameters are written from `activate: false`; a separate select action updates the default, last selected connection, and runtime of the original owner. Editing an already selected profile updates its runtime; changing another profile doesn't select it.

The response `setup_required` means a successful write with incomplete authorization. The UI acknowledges the snapshot and shows this status separately from the write error. Readiness credentials does not replace explicit network verification. Secrets are transferred to the existing CredentialStore, the public key does not appear in config.

<a name="первый-запуск"></a>

## First launch

After confirming the ID, the form saves the new profile through the same queue. The model and required address may be left blank during setup. Before selecting the default connection, `ui.pendingSetupProfileId` points to a draft in the same atomic entry. The first launch wizard and adding a profile to Settings go through a mandatory address, authorization and explicit model selection. Login by code saves credentials through an existing service; Esc cancels the wait and leaves the profile available for re-entry.

The form switches focus to "Use connection" when the new profile is ready. The action ends the save queue, checks that the saved profile is ready, and atomically sets the default and last selection. The entry removes the link to this draft. The interface records `ui.startupIntroSeen` separately from the profile, after the first press in response to “Press any key”. An error in recording a mark is displayed in the form, and saving a new profile records it again.

<a name="явные-операции"></a>

## Explicit Operations

Autosave does not trigger login, network or path checking, installation, trust, launch, or uninstallation. In particular, adding a verified MCP server issues trust and connects it, so it has a separate named action; the incomplete installation form remains in memory. The settings of existing extensions and the MCP category are saved automatically.

<a name="проверки"></a>

## Checks

`settings-autosave.test.ts` checks record order, input concatenation, return to baseline during write, error and retry. `provider-settings.test.ts` checks for empty install, save without key, delete last profile and save external fields/conflicts. `settings-autosave-runtime.test.tsx` uses real OpenTUI and file storage: keyboard, mouse, resize, write error, retry, delayed responses and close. [Frames OpenTUI](../assets/settings-autosave/README.md).

Owners of internal modules and direction of imports: [limits of responsibility](module-boundaries.md#terminal-application).
