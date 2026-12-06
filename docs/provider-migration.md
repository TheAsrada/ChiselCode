<a id="provider-architecture-migration-и-проверка"></a>

<a name="перенос-настроек-и-старых-разговоров"></a>

# Transfer settings and old conversations

[Documentation](en/README.md) · [Installation and update](installation.md) · [Providers](providers.md)

A regular update saves settings, keys and conversations. For older formats, the application performs conversion on read; There is no massive rewriting of history at launch.

<a name="перед-обновлением"></a>

## Before updating

1. Shut down the application and save a backup of the user data from the [path table](configuration.md#where-are-the-settings-and-data-located).
2. Install the new CLI and open the old project folder.
3. Check the connection in `/settings`, then open a conversation through `/resume` and make a short request.

The backup contains the keys and source code of the conversations. Keep it in a protected place and do not apply it to issue.

<a id="старый-config"></a>
<a id="что-изменилось-относительно-v060"></a>

<a name="старый-формат-настроек"></a>

## Old settings format

The previous choice of provider turns into a profile: for example, `openai` - into `openai-default`. The address API, a link to the saved key and the selected model are saved. If several profiles are configured, select the one you need in the settings or via `--profile`.

<a id="когда-config-переписывается-и-какие-backups"></a>

<a name="когда-создаётся-резервная-копия"></a>

## When is a backup created?

Reading an old file does not in itself change it on disk. The first saving of the settings writes the format `schemaVersion: 2`; `config.v1.backup.json` is created in front of this row. An existing backup is not replaced.

An invalid file or an unknown future format version causes an error. The application does not reset them to an empty configuration. First save the original file and correct the reason given.

<a id="credentials"></a>

<a name="сохранённые-ключи"></a>

## Saved keys

The `credentials.enc` file is not migrated or decrypted during configuration conversion. Existing key references are preserved. If the key is not decrypted after transferring to another system, use the [recovery instruction](troubleshooting.md#key-decryption-error).

<a id="старые-sessions-и-indexes"></a>

<a name="старые-разговоры-и-их-индекс"></a>

## Old conversations and their index

History can be opened even if its previous provider is no longer available. For a new request, select the configured profile and available model. Messages, tool results, file changes and consumption records are saved.

An individual conversation is recorded in a new format only when it is saved. An automatic separate copy of each conversation file is not created. Index - a restored list of conversations; old files from the previous data folder are copied while preserving the originals. Details are in [session history](sessions.md).

<a id="старые-cli-commands"></a>

<a name="совместимость-команд"></a>

## Team Compatibility

`chisel setup`, `chisel doctor`, `--provider`, `--model`, `--base-url`, `--resume`, `/settings` and `/model` remain available. `--provider` selects the only configured service profile; for several, use the exact `--profile`.

<a id="ограничения"></a>

<a name="если-проверка-после-обновления-не-прошла"></a>

## If the verification fails after the update

- Check `chisel --version` in the new terminal: PATH may lead to the previous setting.
- In `/settings`, check the API profile, address and model. The environment variable with the key takes precedence over the stored key.
- Do not delete history and `credentials.enc` for the sake of re-configuration. Please use [first to solve](troubleshooting.md) problems.

<a id="deprecated-внутренний-api"></a>
<a id="архитектурные-адаптации-к-текущему-коду"></a>

Internal format versions and compatibility of API are described in [provider architecture](architecture/providers.md). The original baseline and stage results are saved in the [historical report](contributors/reports/provider-migration.md).
