<a name="структура-пакета-расширения"></a>

# Expansion Pack Structure

[Instructions extension-creator](../SKILL.md#package-contract)

<a name="минимальный-пакет"></a>

## Minimum package

Leave one module if the registration and logic fit in one readable file. The manifest is at the root of the package, its `entry` is equal to `"index.mjs"`. A complete example of the manifest and counter panel is provided in [basic instructions](../SKILL.md#package-contract).

```text
chisel-extension.json
index.mjs
README.md
```

`README.md` lies next to the manifest and describes the purpose, inclusion and control in the user's language. The loader only needs the manifest and the file from `entry`.

<a name="пакет-с-отдельным-модулем"></a>

## Package with separate module

Move the independent part into a separate module when the extension has several components. In this example, `index.mjs` declares the factory and causes registration, and `ui/panel.mjs` describes the panel. State and resources, if needed, are created inside `activate(ctx)` and released through `ctx.add({ dispose() {} })`.

```text
chisel-extension.json
index.mjs
ui/
  panel.mjs
README.md
```

### chisel-extension.json

```json
{
  "schemaVersion": 1,
  "id": "personal.focus-note",
  "version": "1.0.0",
  "apiVersion": 1,
  "kind": "ui",
  "entry": "index.mjs",
  "displayName": "Заметка о задаче"
}
```

### index.mjs

```js
import { registerPanel } from "./ui/panel.mjs";

export default ({ manifest }) => ({
  id: manifest.id,
  version: manifest.version,
  apiVersion: manifest.apiVersion,
  entry: manifest.entry,
  activate(ctx) {
    registerPanel(ctx);
  },
});
```

### ui/panel.mjs

```js
export function registerPanel(ctx) {
  ctx.ui.register({
    id: "focus-note",
    slot: "render",
    surfaces: ["AbovePrompt"],
    scope: "conversation",
    title: "Заметка о задаче",
    source: {
      snapshot() {
        return {
          revision: 1,
          state: "ready",
          render: {
            mode: "after",
            content: { type: "text", text: "Сформулируйте следующий шаг." },
          },
        };
      },
    },
  });
}
```

### README.md

```md
# Заметка о задаче

Расширение показывает короткую подсказку над полем ввода. После установки
откройте «Настройки → Расширения», выберите «Доверить и включить» и откройте
беседу. Чтобы убрать подсказку, выключите расширение в той же карточке.
```

<a name="передать-пакет-инструменту"></a>

## Pass the package to the tool

Pass the contents of each file as a string in a single `files` object. Keys are set from the root of the package with the delimiter `/`. Use `ui/panel.mjs` as the key and import `./ui/panel.mjs` in the code. Replace the conditional values ​​below with the full text from the appropriate blocks.

```json
{
  "files": {
    "chisel-extension.json": "<текст манифеста>",
    "index.mjs": "<текст точки входа>",
    "ui/panel.mjs": "<текст модуля панели>",
    "README.md": "<текст README>"
  }
}
```

All local modules referenced by imports are included in the same package. Import paths are parsed from the file that imports the module. If you write in TypeScript or use third-party dependencies, keep the source project separate and build a ready-made `.mjs` for the package directory. `chisel-extension.json` should point to this ready file. `create_extension` accepts up to 32 text files with a total volume of up to 512 KiB. For a ready-made directory with binary resources, use installation from a folder or ZIP.
