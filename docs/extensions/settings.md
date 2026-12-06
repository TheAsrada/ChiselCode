<a name="параметры-внешнего-расширения"></a>

# External Extension Options

[Extension development](README.md) · [Package format](package.md) · [Installation and settings](../extensions.md)

With CLI, 0.6.30 manifest may contain `settings`. The schema is readable without import/factory and serves the same OpenTUI and Desktop forms. Specify `chiselVersion: ">=0.6.30 <0.7.0"` if you are using this contract. `schemaVersion` and `apiVersion` remain 1; old packages are compatible with the new host.

```json
{
  "settings": {
    "fields": [
      {"name":"message","type":"string","label":"Сообщение","default":"Привет","minLength":1,"maxLength":120},
      {"name":"count","type":"number","label":"Повторения","default":2,"integer":true,"min":1,"max":5},
      {"name":"enabled","type":"boolean","label":"Дополнительный вывод","default":false},
      {"name":"style","type":"enum","label":"Формат","default":"short","options":[{"value":"short","label":"Кратко"},{"value":"long","label":"С версией"}]},
      {"name":"access","type":"string","label":"Секрет","secret":true}
    ]
  }
}
```

Up to 64 fields are allowed with unique ASCII `name`: letter, then letters/numbers/`_`, up to 64 characters; service object keys are prohibited. `label` is limited to 120 characters, `description` is limited to 1000. `required` indicates a required value. `default` undergoes the same validation. Number supports `min/max/integer`, string – `minLength/maxLength` up to 8192, enum – 1–64 unique options with signatures. There are no arbitrary validation callbacks, regex, HTML or executable forms.

The secret is only string without default. The kernel stores it through the existing `CredentialStore`; DTO returns `secretSet`, but not the value or credential reference. Secret values ​​are not passed to directory, review, or kernel logs. Trusted in-process JavaScript still has process rights; the declaration does not create an OS sandbox.

A standard factory receives a snapshot of the parameters of the current run. Starting from 0.6.33, the UI package with `kind: "ui"` receives a new factory/settings revision during live remount; the parameters are applied after saving without restarting core. For UI packages, read the settings inside activation, store the mutable state there.

Factory receives a snapshot via injected SDK:

```js
export default async ({sdk, manifest}) => {
  const values = await sdk.settings.read();
  const access = await sdk.settings.secret("access");
  return {
    id: manifest.id, version: manifest.version, apiVersion: 1, entry: manifest.entry,
    activate(ctx) { /* values доступны инструментам и командам этого запуска */ }
  };
};
```

`read()` returns frozen values of only declared non-secret fields. `secret(name)` only allows the secret field of this ID. The settings are global, tied to ID and saved during update/rollback/disable/remove. External code does not receive API configuration records through this contract. An already loaded snapshot does not change: a regular package needs a restart, a UI package with `kind: "ui"` gets a new snapshot with a live remount.

Updating the schema does not remove unknown values. The UI lists the remaining keys; SDK does not give them as declared parameters. An incompatible stored value requires correction in the form. Reset clears only known fields and applies defaults; the required field without default must be filled in again. If required values ​​are missing or the stored parameters do not match the schema, activation is not declared successful.

<a name="раздел-в-основном-меню-opentui"></a>

## Section in the main OpenTUI menu

> The section in the general menu is available from CLI 0.6.56. In [CLI 0.6.55](https://github.com/TheAsrada/ChiselCode/blob/v0.6.55/docs/extensions/settings.md) fields `settings.fields` are opened from the expansion card.

Add `settings.section` and specify the `settings.section` capability in `requires`. An example of a complete manifest for a folder with a ready-made `index.mjs`.

```json
{
  "schemaVersion": 1,
  "id": "author.greeting",
  "version": "1.0.0",
  "apiVersion": 1,
  "requires": ["settings.section"],
  "entry": "index.mjs",
  "displayName": "Приветствие",
  "settings": {
    "section": {
      "title": "Приветствие",
      "description": "Текст для вывода команды",
      "keywords": ["greeting", "сообщение"]
    },
    "fields": [
      { "name": "message", "type": "string", "label": "Текст", "default": "Привет" }
    ]
  }
}
```

`SettingsSection` is exported from `chiselcode/extension-sdk`. `title` is required and limited to 120 characters. `description` allows up to 1000 characters, `keywords` up to 24 lines of 80 characters. The page ID is derived from the manifest ID. The search takes into account section metadata, names, labels, and field descriptions. The entered values ​​and secrets are not included in the search.

The section appears in the group **Package Settings** after enabling a compatible trusted version, if the current project allows it. OpenTUI reads the manifest and shows the form without running the factory. Shutting down removes the section from the menu and search and closes the open page. The card in **Extensions** is saved. Packages without `settings.section` open the same form from the card. The `settings.fields` keys, saved values ​​and secure storage remain the same.

Self-contained package with parameters, tool and `/demo-settings`: [manifest](../../tests/fixtures/extensions/settings-demo/chisel-extension.json) and [ready ESM](../../tests/fixtures/extensions/settings-demo/index.mjs). It uses the public injected SDK without internal ChiselCode imports.

In current sources, switches and selections are saved immediately, text is saved after a short delay and validation. Exiting the field and section ends the recording. If there is an error, the entered values ​​remain in the form; repeat the operation after correcting the cause. Install, trust, reset, and delete remain explicit actions.
