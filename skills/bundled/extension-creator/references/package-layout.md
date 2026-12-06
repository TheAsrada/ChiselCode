# Структура пакета расширения

[Инструкции extension-creator](../SKILL.md#package-contract)

## Минимальный пакет

Оставьте один модуль, если регистрация и логика помещаются в одном читабельном файле. Манифест лежит в корне пакета, его `entry` равен `"index.mjs"`. Полный пример манифеста и панели со счётчиком приведён в [основных инструкциях](../SKILL.md#package-contract).

```text
chisel-extension.json
index.mjs
README.md
```

`README.md` лежит рядом с манифестом и описывает назначение, включение и управление на языке пользователя. Загрузчику достаточно манифеста и файла из `entry`.

## Пакет с отдельным модулем

Вынесите независимую часть в отдельный модуль, когда у расширения появляется несколько компонентов. В этом примере `index.mjs` объявляет фабрику и вызывает регистрацию, а `ui/panel.mjs` описывает панель. Состояние и ресурсы, если они понадобятся, создавайте внутри `activate(ctx)` и освобождайте через `ctx.add({ dispose() {} })`.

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

## Передать пакет инструменту

Передайте содержимое каждого файла строкой в одном объекте `files`. Ключи задаются от корня пакета с разделителем `/`. Используйте `ui/panel.mjs` как ключ, а в коде импортируйте `./ui/panel.mjs`. Замените условные значения ниже полным текстом из соответствующих блоков.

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

Все локальные модули, на которые ссылаются импорты, входят в этот же пакет. Пути импорта разбираются от файла, который импортирует модуль. Если пишете на TypeScript или используете сторонние зависимости, держите исходный проект отдельно и соберите готовый `.mjs` для каталога пакета. `chisel-extension.json` должен указывать на этот готовый файл. `create_extension` принимает до 32 текстовых файлов общим объёмом до 512 KiB. Для готового каталога с бинарными ресурсами используйте установку из папки или ZIP.
