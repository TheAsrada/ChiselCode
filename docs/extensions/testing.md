# Проверки и диагностика

[Разработка расширений](README.md) · [Формат пакета](package.md) · [Пользовательское восстановление](../extensions.md#запуск-статусы-и-восстановление)

## Предпросмотр без установки

В текущих исходниках положите один `ThemeContribution` в корневой `theme.json` и импортируйте этот же файл из фабрики. Снимок строит чистая главная OpenTUI без проекта, переписки, настроек пользователя и запуска кода расширения. Сравните с [примером](../../examples/extensions/winter/README.md).

```bash
chisel extensions sdk scene-example > theme.json
chisel extensions preview theme.json --id example.winter --width 130 --height 58 --at 1600 --png winter.png
chisel extensions preview theme.json --id example.winter --width 130 --height 58 --at 2112 --png winter-next.png
chisel extensions preview theme.json --width 96 --height 30 --ascii
chisel extensions preview theme.json --width 60 --height 18 --reduced
```

- Без имени файла команда читает JSON из stdin, максимум 512 КиБ. Укажите ID пакета для воспроизведения фазы блика и пресета. Ширина от 32 до 220 колонок, высота от 12 до 64 строк, `--at` от 0 до 120000 мс. По умолчанию используются 120×40 и время 0. Для `--png` выберите новый путь вне каталога пакета.
- Обычный вывод содержит текст кадра. С `--json` возвращаются `text`, `png` в base64 и `metrics`. Поле `backdrop` показывает, виден ли фон. `visible` и `colors` описывают непустые ячейки и цвета в области фона за пределами центральной группы. `changed64` и `changed512` показывают, сколько ячеек отличается от исходного кадра через 64 и 512 мс. Длинный интервал смены кадров может дать нулевую разницу.
- Сравните соседние кадры и стык цикла. Проверьте силуэты, края, контраст, расстояние до логотипа и подсказок. Исправьте причину дефекта и повторите снимки с теми же параметрами. Проверьте также узкое окно и режим «Минимум». Шрифт PNG фиксированный, символы вне его набора могут выглядеть иначе в вашем терминале.
- Для статического содержимого `AbovePrompt` используйте `chisel extensions preview panel.json --panel`. Корень файла — один `UiNode` без `native`, `image`, `markdown` и `code`. Панель отображается на Monochrome. Регистрацию, интерактивность, динамические данные и другие поверхности проверьте отдельно после подтверждения доверия.

## Проверка единого пакета

Проверьте [пример «Авроры»](platform.md) в отдельном Home и проекте. До подтверждения код не должен исполняться. После включения проверьте действие панели, тему, движение занавесей, команду, изменение параметров и обновление с новым digest. При выключении должны исчезнуть панель и авторский фон, но сохраниться выбранный ID темы. [Снимки живого интерфейса](platform.md#запуск-авроры).

Из корня исходников запустите подходящие проверки.

```bash
bun test tests/unit/extension-themes.test.ts tests/unit/opentui-navigation.test.tsx
bun test tests/unit/external-extension-loader.test.ts tests/unit/extension-authoring.test.ts
bun test tests/integration/extension-commands-runtime.test.ts tests/integration/extension-creator-runtime.test.ts
```

В интеграционном сценарии локальный HTTP-сервер воспроизводит ответы модели с вызовами инструментов. Используются настоящий цикл агента, загрузка навыка, менеджер пакетов, OpenTUI и реестр доверия. Это проверяет исполнение сценария, но не оценивает качество генерации произвольной модели. Для снимков в Bash задайте `CHISEL_CAPTURE_DIR=/tmp/aurora-captures bun tests/fixtures/tui-extension-creator.ts aurora`, затем выполните `python scripts/render-terminal-captures.py /tmp/aurora-captures`. Повторите с `TERM=dumb` в другой папке для ASCII.

Сценарий `winter` проверяет снимки с разными размерами, изменение цвета по точному совпадению, установку последнего проверенного набора байтов и активацию через настройки. После изменения размера окна он сверяет свободную область ввода и сохранность черновика.

В installed и compiled CLI сценарий `tests/fixtures/external-extensions-cli.ts` проверяет доступность справки, снимок темы, запуск предварительного просмотра панели через агента и упаковку шаблона за пределами исходников вместе с загрузкой стороннего SDK и проверками доверия.

Проверяйте package в отдельном TypeScript-проекте с установленным packed ChiselCode. Declarations должны разрешаться через `chiselcode/extension-sdk`; готовый `.mjs` не должен импортировать внутренний `src` или требовать bare runtime SDK.

Затем используйте ordinary CLI inspect/install/approve/status и новый запуск приложения. [Папка и ZIP](package-management.md) должны устанавливаться из внешнего source; удалите его и убедитесь, что installed package самостоятелен. Проверки distribution копируют entry после compilation; injected definition не доказывает внешний loader. Project config не выдаёт trust. Для tools проверьте реальные files/checkpoints, Plan, deny, адресованные approvals, stale revisions и workspace conflicts.

Для отдельного author project с packed SDK: bun node_modules/typescript/bin/tsc --noEmit --project tsconfig.json, затем bun build index.ts --target bun --outfile package/index.mjs. Manifest и assets помещаются в package отдельно; проверяйте assembled package, а не source node_modules. Репозиторный tests/fixtures/extension-packages-cli.ts использует declarations установленного tarball и ordinary npm/compiled CLI с настоящим author output.

| Состояние | Значение |
| --- | --- |
| disabled | User/project отключил пакет; code import не нужен |
| not_trusted | Для проверенного содержимого нет совпадающего доверия |
| incompatible | Версия приложения/платформа не подходят |
| modified | Digest/location не совпадают с receipt |
| invalid | Manifest/paths/limits не прошли проверку |
| loading | Разрешённая загрузка ещё выполняется |
| active | Workspace успешно sealed |
| load_failed | Import/factory отказал после trust |
| activation_failed | Frame activation откатился |
| cleanup_failed | Registrations сняты; resource cleanup не подтверждён |
| pending_restart | Сохранён enabled выбор; изменения применяются новым запуском |

Standalone `chisel extensions status` пассивен и не сообщает active за другой процесс. Cached workspace metadata доступна core для дальнейшего управления; Settings → Extensions доступен с CLI 0.6.30. UI-пакеты начиная с 0.6.33 включаются live; [новый контракт и ограничения](ui-composition.md) доступны начиная с 0.6.33.

## Ошибка активации в OpenTUI

`create_extension` проверяет пакет пассивно. Вычисляемые аргументы, условия и сами вызовы SDK проверяются после явного доверия, когда хост вызывает `activate(ctx)`. В текущих исходниках карточка различает ошибку загрузки ESM/factory, откат активации и неподтверждённую очистку. Для известных ошибок регистрации хост показывает конкретное поле или вызов SDK.

| Подсказка | Что исправить |
| --- | --- |
| `ctx.ui.on.id` | Переименуйте `oracle.next` в `oracle-next` и обновите `eventId` в действии. |
| `actions[].hotkey` | Перенесите `hotkey` в узел `type: "button"` в снимке. |
| `ctx.add` | Передайте `{ dispose() {} }` или `{ dispose: cleanup }`. Вызывайте `ctx.ui.register()` отдельно. Возвращаемый тип регистрации — `void`. |

Исправьте файлы, сохраните ID манифеста и используйте **Обновить из файла** с новым подтверждением SHA-256. Хост выдаёт краткую подсказку без исходных исключений или значений из вызова.

## Ошибка отображения

После доверия и включения откройте беседу с нужным участком. Даже статус «Работает» означает успешную загрузку пакета, а проверка данных `source.snapshot` происходит при отображении. Если вид стандартный и внизу появилось уведомление, найдите регистрацию по `extensionId/contributionId` и имени участка. В текущих исходниках сообщение `SDK: style.padding` указывает на поле в `render.content`. Проверьте тип поля и [правила режимов](ui-composition.md#зарегистрировать-оформление), затем проверьте исправленные файлы через обновление пакета.

Import/factory/activation waits cooperative и bounded 10 секундами; synchronous endless callback или `process.exit` может остановить весь процесс. Не тестируйте такой код в основном test runner. Используйте отдельный процесс с конечным timeout и recovery flag. Нет CPU/RAM/OS isolation для недоверенного JS.

Проектные proofs и native capture paths записываются в [отчёте](../contributors/reports/external-extension-loader.md). Они относятся к указанному source/CI, не автоматически к каждому следующему commit.
