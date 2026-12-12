# Контракт тем расширений

[Архитектура](../architecture.md) · [SDK тем](../extensions/themes.md) · [Справка пользователя](../themes.md)

`src/extension-sdk/themes.ts` определяет публичные типы, а `src/themes/contracts.ts` повторно экспортирует `ThemeContribution/ThemeToken`. `src/themes/palettes.ts` владеет встроенными палитрами; старый UI entry `appearance.ts` сохраняет совместимые exports. `ThemeCatalog` принадлежит application `ExtensionHost`, а не React mount или `WorkspaceExtensionScope`.

## Добавление встроенной темы

Опишите тему одной записью в `THEMES` в [модуле палитр](../../src/themes/palettes.ts). Задайте ключ, название `label`, описание `description`, вариант `variant` (`dark` или `light`), десять токенов и `appearance`. Поле `appearance.backdrop` принимает имя эффекта, объект с `preset` либо прямоугольные кадры. Для статической темы задайте `backdrop: "none"`, чтобы скрыть фон. Пример настройки для будущей темы с нейтральной палитрой и отдельным цветом волн.

```ts
appearance: {
  backdrop: { preset: "waves", colors: ["#80dfff"], brightness: 0.7 }
}
```

Ключи `THEMES` определяют список тем и допустимые имена в конфигурации. Каталог проверяет оформление встроенной темы той же схемой, что у пакетов. Профили движения в `home-scene.ts` привязаны к эффектам. Новая палитра с готовым эффектом или собственными кадрами не требует ветвления по её имени. Для нового алгоритма рисования добавьте имя в `BACKDROP_PRESETS` и реализацию профиля. [Справка о цветах и яркости](../extensions/themes.md#независимые-цвета-фона).

## Приём определения

Linked `ChiselExtension.themes` захватывается при создании host. Public `ExtensionDefinition.themes` — optional factory metadata; внешний adapter создаёт frozen copy. Private loader metadata bridge связывает проверенную factory definition с optional wrapper. После successful seal `host.open` принимает её темы один раз. Пакет с failed activation не публикует новые палитры; failed theme validation изолирована конкретным определением.

Core назначает namespace `(extensionId, themeId)`, source внешнего пакета берётся из inspected manifest. Строгая схема принимает только данные палитры и оформления. Исполняемых обработчиков и произвольной компоновки в теме нет. Проверка полного набора RGB цветов и contrast ratio использует linear sRGB relative luminance. Limits и точные exported типы описаны в [SDK](../extensions/themes.md#поля-и-проверка).

Immutable registry не зависит от текущей беседы. Принятые данные остаются после workspace dispose; новые workspace могут добавить собственные ранее не загруженные темы. Проектное запрещение не запускает import ради каталога. Application dispose удаляет cache/subscriptions. Нет таймеров на темы, providers на каждый кадр, повторной activation или model context.

Рисунок фона хранится внутри `ThemeAppearance` вместе с интервалом и ASCII-версией. Валидация прямоугольников, объёма и печатных ячеек выполняется при приёме, до первого показа. `createHomeScene` разбирает серии при создании сцены, выбирает кадр по времени, обрезает по ширине и высоте и закрывает область управления. При смене темы или размера React освобождает прежнюю подписку. [Контракт собственного фона](../extensions/themes.md#собственный-фон-главной).

## Настройки и отображение

`ui.theme` принимает прежние builtin names либо namespaced extension identity, без версии config migration. Пользовательский `ui.accent` применяется последним. Catalog subscriptions принадлежат верхнему TUI mount; core выбирает Palette и light/dark dialog shadow. Смена палитры не меняет keys компонентов, root/session identity, editor/scroll refs или process ownership.

`OpenTuiSettings` использует общий каталог: поиск только по bounded immutable data; оконный список, selection, source/variant и preview. Стрелки меняют только предпросмотр Palette текущего UI, не рисуя отдельный renderer расширения. Enter в списке или щелчок по теме передаёт выбор в очередь автосохранения и вызывает narrow `updateGlobalConfig`, сохраняя пользовательские поля. Отдельных apply/cancel действий нет; unmount восстанавливает последнюю сохранённую палитру. Закрытие Settings сначала завершает записи остальных форм через общий `flush`.

После штатного открытия начального workspace startup проверяет сохранённую identity. Если она недоступна, выбирает Monochrome для этого запуска и сообщает об этом; сохранённая identity не стирается автоматически. OpenTUI удаляет вклад владельца при выключении и публикует проверенные данные после успешного обновления. Сами модули остаются в процессе.

Темы — guardrails декларативных данных trusted in-process расширений. Они не являются OS isolation для произвольного кода пакета; code trust и обычные tool permissions остаются прежними.

Связанные контракты: [Внешние расширения](external-extensions.md) · [UI contributions](ui-contributions.md) · [Отчёт](../contributors/reports/extension-themes.md).
