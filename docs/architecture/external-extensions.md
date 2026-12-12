# External loader и SDK v1

[Архитектура](../architecture.md) · [Developer SDK](../extensions/README.md) · [User trust](../extensions.md) · [Отчёт](../contributors/reports/external-extension-loader.md)

`applicationExtensions` — async ordinary composition для CLI/TUI/slash/resume. Explicit `ExtensionHost([])`, borrowed scope/host и custom linked definitions не autoload-ят внешнее code. Builtins идут первыми. Frozen user registry snapshot находится в canonical Home/extensions, project policy только сужает его до import.

Pipeline: registry/enabled → project narrowing → manifest/paths/compatibility/conflicts → exact trust receipt → verified snapshot → canonical dynamic import → default factory с injected SDK → public adapter → optional activation transaction → seal → active metadata. Inspect/trust/status/help/version/doctor/recovery не проходят import path.

[Управление локальными пакетами](extension-packages.md) добавляет source capture, schema 1→2 migration, immutable versions, journals/CAS и application use lease до snapshot/import. Installer не ослабляет Home-only inspector и не делает пробный import. Реестр хранит выбранную версию, доверие и включённость. OpenTUI применяет явное включение, обновление и возврат версии в разрешённых рабочих областях. Команды пакетов из отдельного процесса CLI сохраняют выбор для следующего запуска.

## Решение для единого пакета

В текущих исходниках сохраняем API v1 и существующую транзакцию активации. Пакету без `kind` уже доступны регистрации UI и runtime. Отдельная точка входа для тем или сервисов усложнила бы проверку доверия и отмену. Вариант `kind: "ui"` остаётся для совместимости и отдельного монтирования в OpenTUI. Обязательные дополнения объявляются через `requires`. [Руководство и миграция](../extensions/platform.md).

| Область | Что получает пакет | Что остаётся у ядра или встроенной интеграции |
| --- | --- | --- |
| Загрузка | Локальные папки и ZIP, декларации, проверенный снимок | Встроенные и явно подключённые linked-модули собираются с приложением. Внешний пакет проходит проверку digest и допуска проекта |
| Команды и действия | Собственные инструменты, планы эффектов, вызовы разрешённых операций, поиск и вызов MCP | Планировщик, подтверждения, повторная проверка источника, журнал и отмена |
| Модели и авторизация | Запрос модели в команде, декларативные варианты подключения | Драйверы, профиль, токены, OAuth и обновление сессии ChatGPT |
| Агент и история | События запроса, перехватчики, поставщики контекста, представления чата и сведения о беседе | Идентичность сессии, запись истории, бюджеты, память и применение сжатия контекста |
| Помощники и фон | Явные вызовы встроенных инструментов, сводки, автоматизации | Владение процессами и дочерними запросами, очередь, рабочие копии и права |
| OpenTUI | Деревья и действия UI, собственные панели, клавиши в фокусе, темы и кадры | React, нативный редактор, системные клавиши, название ChiselCode, подтверждения и сообщения об ошибках |
| Сервисы | Локальные токены и явно экспортируемые JSON-контракты | Реестры, ссылки на чужие объекты, состояние рабочих областей и ключи настроек |

### Граф и владение

`external/loader.ts` извлекает рёбра из проверенного манифеста. `dependencies.ts` сохраняет порядок linked-модулей и обходит ID внешних пакетов и их зависимости в лексикографическом порядке. Цикл фиксируется для всех его участников. Перед импортом дополнительно проверяются состояние реестра, политика проекта, байты и доступность версий в данном проекте. Отсутствие поставщика не повод менять выбранную версию потребителя. При ошибке регистрации хост отменяет только соответствующую внешнюю активацию.

Каждый `WorkspaceExtensionScope` владеет своим `WorkspacePackages`. Публикация связана с поколением поставщика. Обработчики регистрируются в фазе активации. Клиенту доступны только объявленные зависимости. Для вызова хост объединяет сигналы сторон, операции и таймера, учитывает работу у владельца и копирует JSON. При смене поставщика `ExtensionHost` останавливает транзитивных потребителей в обратном порядке и затем восстанавливает в прямом. Неудачная очистка блокирует повторное включение до перезапуска.

### Справка и создание

`sdk-sources.ts` встраивает тексты публичных контрактов при сборке Bun. `sdk-reference.ts` добавляет список возможностей, участков интерфейса и JSON Schema из рабочих валидаторов. Этим источником пользуются CLI и встроенный навык. `packages/authoring.ts` проверяет подготовленные модули без импорта. При обновлении формируется предложение для выбранного digest. Менеджер заново захватывает ZIP при просмотре и сверяет ревизию при подтверждении. Наблюдатель файлов и агент не меняют доверие и не переключают код самостоятельно.

Варианты подключения имеют иной срок жизни. При инициализации каталога CLI `external/provider-presets.ts` пассивно проверяет включённую, доверенную и последнюю рабочую версию пользовательского пакета. Ядро создаёт запись с собственным драйвером. Конфликтующий ID не вытесняет прежнюю запись. Снимок сохраняется до выхода, чтобы смена версии не перенаправила активную беседу. Проект не может импортировать запрещённое расширение через каталог подключений.

## Integrity и snapshot

Receipt связывает id/version/apiVersion/entry/location/digest и enabled. Atomic file writes + existing storage lock сохраняют чужие global settings: bootstrap registry отдельный. Все regular paths/bytes, включая manifest/assets, входят в deterministic digest [описанного формата](../extensions/package.md). Ссылки/junctions/case collisions и специальные файлы отклоняются.

Loader captures bounded bytes, проверяет digest against receipt, создаёт частный `.runtime/<digest>` snapshot и rechecks его после atomic publication. Import получает canonical file URL этих bytes без cache-busting query. Config/registry lock не удерживается при import/activation/tools. Это защита от случайной подмены и часть trusted user-filesystem contract, не абсолютный запрет concurrent hostile modification тем же OS user.

## Module и workspace lifetimes

Import/factory dedupe по approved canonical identity/digest в process lifetime, до четырёх concurrent loader операций; queued загрузка без живого workspace отменяется до import; import/factory/optional activation waits до 10 секунд. Failed promise не replay-ится на каждом prompt. После проверки нового digest OpenTUI заменяет владельца в действующем host. Изменения из отдельного процесса видны при новом запуске. Для `settings.live` и UI-пакета ключ фабрики включает ревизию настроек. Код ESM и занятые версии удерживаются до завершения процесса.

Factory helpers принадлежат host SDK; tokens и plans определяются WeakMap identity, не diagnostic strings/JSON/instanceof из чужой копии. Activation создаёт новый workspace state. Canonical aliases reuse прежний scope; соседняя conversation не закрывает frame, пока root ещё используется.

Optional provenance приватная. Frame имеет собственный AbortController, registrations/resources; timeout/failure закрывает регистрацию, abort-ит signal, reverse cleanup снимает только его contributions. Cleanup продолжает остальные ресурсы после ошибки, ожидание optional frame ограничено 10 секундами, outcome честный. Закрытый workspace удаляется из active metadata; cleanup failure сохраняется отдельно. Builtin/explicit required linked failure по-прежнему откатывает scope. External DTO не может пометить builtin optional.

## Узкие adapters

Public barrel не экспортирует host/scopes/executor/controller/registry/credentials/private constructors. Generated SDK declarations не ссылаются на `../src`. Публичный модуль экспортирует константы версии, возможностей, участков интерфейса и токенов темы. Фабрика получает функции от хоста. Внешнему модулю не требуется импортировать CLI по имени.

Tool callback получает заново созданный объект. Prepare helpers используют native file/EditingService/shell planners под текущей preparation lease. Opaque EffectPlan захватывает native plan/root/session/invocation. Execute port не принимает новый path/command; эффект идёт через существующий approved execution context без второго nested acquire. Начатый effect drain-ится до lease release даже при ошибке callback.

Command tools идут обычным owner runtime и whitelist own/documented native/builtin operations. Model port invocation-bound, возвращает original core result по private identity для side-query accounting. Activation/UI/context/autocomplete capabilities отсутствуют. P2.5 own-tool UI actions сохраняют очередь, live revision, permissions/checkpoint и captured owner.

## Ошибки и дисплей

Safe bounded diagnostics разделяют loaded module и workspace active. Optional failures не запускают fallback model. TUI показывает один startup notice на package/root/controller, без раскрытия окна или изменения draft. Slot snapshots ephemeral, не новая память. Saved chat receipts читаются без runtime package; unavailable view не replay-ится.

Trusted code исполняется в процессе: raw fs/network/process вызовы возможны и не ограничиваются SDK permissions. Cooperative signal не прерывает sync hang и не откатывает module-level effects. Recovery bootstrap доступен до первого external import. [Установка и версии](extension-packages.md) используют общий сервис; [каталог и настройки](extension-settings.md) объединяют обе оболочки.

Optional factory `themes` подключается к application catalog после successful seal; API v1 остаётся совместимым. [Контракт тем](themes.md).
