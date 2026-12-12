# Параметры внешнего расширения

[Разработка расширений](README.md) · [Формат пакета](package.md) · [Установка и настройки](../extensions.md)

С CLI 0.6.30 manifest может содержать `settings`. Схема читается без import/factory и обслуживает одинаковые формы OpenTUI и Desktop. Укажите `chiselVersion: ">=0.6.30 <0.7.0"`, если используете этот контракт. `schemaVersion` и `apiVersion` остаются 1; старые пакеты совместимы с новым host.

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

Допустимы до 64 полей с уникальными ASCII `name`: буква, затем буквы/цифры/`_`, до 64 символов; служебные object keys запрещены. `label` ограничен 120 символами, `description` — 1000. `required` обозначает обязательное значение. `default` проходит ту же validation. Number поддерживает `min/max/integer`, string — `minLength/maxLength` до 8192, enum — 1–64 уникальных options с подписями. Произвольных validation callbacks, regex, HTML и исполняемых форм нет.

Секрет — только string без default. Ядро хранит его через существующий `CredentialStore`; DTO возвращает `secretSet`, но не значение или credential reference. Значения secret не передаются в каталог, review и логи ядра. Доверенный in-process JavaScript всё равно обладает правами процесса; декларация не создаёт OS sandbox.

Обычная фабрика получает снимок параметров при загрузке. В текущих исходниках для повторной активации после сохранения в OpenTUI добавьте `"requires": ["settings.live"]`. Хост завершит прежнюю активацию и вызовет фабрику с новой ревизией настроек. Фабрика может заново построить тему. Без этого требования изменения обычного пакета применятся при следующем запуске. Для `kind: "ui"` повторное монтирование при изменении параметров доступно с 0.6.33. Состояние проекта и подписки храните внутри активации. [Очистка и миграция](platform.md#миграция-и-очистка).

Factory получает snapshot через injected SDK:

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

`read()` возвращает frozen значения только объявленных несекретных полей. `secret(name)` разрешает только секретное поле этого ID. Настройки глобальны, привязаны к ID и сохраняются при update/rollback/disable/remove. Внешний код не получает API записи конфигурации через этот контракт. Уже загруженный snapshot не меняется: обычному пакету нужен перезапуск, UI-пакет с `kind: "ui"` получает новый snapshot при live remount.

Обновление схемы не удаляет неизвестные значения. UI перечисляет оставшиеся ключи; SDK не отдаёт их как объявленные параметры. Несовместимое сохранённое значение требует исправления в форме. Сброс очищает только известные поля и применяет defaults; обязательное поле без default снова нужно заполнить. Если обязательные значения отсутствуют или сохранённые параметры не подходят схеме, activation не объявляется успешной.

## Раздел в основном меню OpenTUI

> Раздел в общем меню доступен с CLI 0.6.56. В [CLI 0.6.55](https://github.com/TheAsrada/ChiselCode/blob/v0.6.55/docs/extensions/settings.md) поля `settings.fields` открываются из карточки расширения.

Добавьте `settings.section` и укажите возможность `settings.section` в `requires`. Пример полного manifest для папки с готовым `index.mjs`.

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

`SettingsSection` экспортируется из `chiselcode/extension-sdk`. `title` обязателен и ограничен 120 символами. `description` допускает до 1000 символов, `keywords` до 24 строк по 80 символов. ID страницы выводится из manifest ID. Поиск учитывает метаданные раздела, имена, подписи и описания полей. Введённые значения и секреты в поиск не попадают.

Раздел появляется в группе **Настройки пакетов** после включения совместимой доверенной версии, если текущий проект её допускает. OpenTUI читает manifest и показывает форму без запуска factory. Выключение убирает раздел из меню и поиска и закрывает открытую страницу. Карточка в **Расширениях** сохраняется. Пакеты без `settings.section` открывают прежнюю форму из карточки. Ключи `settings.fields`, сохранённые значения и защищённое хранилище остаются прежними.

Самостоятельный пакет с параметрами, tool и `/demo-settings`: [manifest](../../tests/fixtures/extensions/settings-demo/chisel-extension.json) и [готовый ESM](../../tests/fixtures/extensions/settings-demo/index.mjs). Он использует публичный injected SDK без внутренних импортов ChiselCode.

В текущих исходниках переключатели и выбор сохраняются сразу, текст — после короткой задержки и валидации. Выход из поля и раздела завершает запись. При ошибке введённые значения остаются в форме; повторите операцию после исправления причины. Установка, доверие, сброс значений и удаление остаются явными действиями.
