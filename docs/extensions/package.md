# Manifest и содержимое

[Разработка расширений](README.md) · [Первый пакет](quickstart.md) · [Проверки](testing.md)

Единственное имя manifest — **`chisel-extension.json`**:

```json
{
  "schemaVersion": 1,
  "id": "author.feature",
  "version": "1.0.0",
  "apiVersion": 1,
  "entry": "index.mjs",
  "displayName": "Название возможности",
  "description": "Краткое назначение",
  "chiselVersion": ">=0.6.25 <0.7.0",
  "platforms": ["linux", "darwin", "win32"]
}
```

Первые шесть полей обязательны, остальные опциональны. Unknown fields отклоняются. `id` — lowercase dotted namespace до 128 символов; `builtin.*` и `core.*` запрещены. Factory definition должна вернуть те же `id/version/apiVersion/entry`.

Начиная с 0.6.33 поле `kind: "ui"` выбирает [live UI lifecycle](ui-composition.md). Отсутствующее поле или `kind: "standard"` сохраняет обычную загрузку. Старый host отклоняет неизвестное поле, поэтому новый UI-пакет не выдаёт частичную совместимость с 0.6.32.

Для нового пакета используйте одну фабрику без `kind`. Она объединяет темы, UI, команды и обработчики агента. Опциональные поля `dependencies` (ID → диапазон версии), `exports` (имена сервисов) и `providers` (варианты подключения) доступны в текущих исходниках для обычных пакетов. Схему показывает `chisel extensions sdk manifest`, список возможностей — `chisel extensions sdk`. [Примеры, зависимости и миграция](platform.md).

Начиная с CLI 0.6.38 опциональный `requires` перечисляет необходимые возможности SDK, например `["ui.controls", "ui.panes"]`. Host проверяет их до импорта; неподдерживаемые возможности отображаются как несовместимость. Старый host отклоняет неизвестное поле. Список `SDK_CAPABILITIES` и `sdk.capabilities` включает UI controls/style/nativeProps/panes/media и agent.events. Текущие исходники также предоставляют `ui.modelSelection` и `ui.visibility` для [данных беседы и видимости блоков](contributions.md#chat-и-ui) и `subagents.modelOverride` / `subagents.optional` для [выбора модели и обязательности поручения](tools-commands.md#команды-и-capabilities). [Контракт интерактивного UI](interactive-ui.md).

Опциональный `settings` с CLI 0.6.30 описывает общие поля формы. [Контракт параметров и SDK](settings.md). Для пакета только с `settings.fields` задайте минимальную совместимую версию 0.6.30. В текущих исходниках `settings.section` вместе с `requires: ["settings.section"]` добавляет страницу в основное меню OpenTUI.

`chiselVersion` поддерживает точную `a.b.c`, `^a.b.c`, `~a.b.c` и до четырёх сравнений `>=`, `<=`, `>`, `<`, `=` через пробел. Альтернативы `||`, wildcard и remote resolution не поддерживаются. Будущие schema/API versions не исполняются.

Поле `entry` указывает на один готовый `.mjs`. Он может импортировать другие модули из того же пакета по относительным путям, например `./ui/panel.mjs`. Node/Bun builtins доступны согласно модели доверия. Сторонние зависимости включайте в сборку. Assets — обычные файлы внутри пакета. Runtime TS/JSX и `.node` не входят в поддерживаемый формат. Ограничение импортов действует как контракт пакета. Доверенный JavaScript выполняется с правами процесса. [Структура минимального пакета и пакета с модулями](../../skills/bundled/extension-creator/references/package-layout.md).

| Ограничение | Максимум |
| --- | --- |
| Manifest | 64 KiB |
| Entry | 8 MiB |
| Пакет | 64 MiB / 1024 regular files |
| Все каталоги и файлы | 2048, глубина 32 |
| Relative path | 512 символов |
| Display name / description | 120 / 2000 символов |
| External boot records | 32 |

Paths относительные: без drive/UNC/URL/absolute/`..`/NUL. Symlinks, junctions, hard links, special files и case collisions запрещены. Loader не выбирает entry по порядку файлов и не сканирует cwd/node_modules/repository.

Digest: SHA-256 начинается с UTF-8 `ChiselCode extension package v1` + NUL. Файлы упорядочены сравнением UTF-8 relative paths с `/`. Для каждого идут uint32 big-endian длины пути, uint64 big-endian размера bytes, UTF-8 путь и сами bytes. Manifest входит в digest; hash receipt хранится вне пакета. Пустые директории не являются regular files и не вносят bytes.

[Упаковка ZIP, версии и migration](package-management.md) · [Пользовательские операции](../extensions.md).
