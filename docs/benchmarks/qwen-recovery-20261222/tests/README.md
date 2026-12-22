# Как повторить проверку

[К результатам замера](../README.md) · [Краткий отчёт](../../../contributors/reports/qwen-resilience-audit.md)

Изолированная задача: провести 28 партий. Для каждой есть отдельный манифест с ревизией и тремя строками. Одно разрешённое действие читает манифест, другое добавляет проводку. Команда не удаляет дубли: повторное проведение увеличивает фактический журнал. Внешний оценщик ничего не исправляет. Текст первого задания и изменения требований находится в `fixture.py`. Никогда не используйте каталог настоящего проекта как синтетический склад.

## Подготовка копии

Пример для Linux x86-64 с Python 3, Git, npm и интернетом для первоначальной установки. Для самих испытаний нужен только loopback. Вместо записи в дерево ChiselCode скопируйте инструменты из этого каталога во временное рабочее место. Если целевая папка попытки уже есть, `fixture.py` откажется её перезаписать.

```sh
BENCH=$(mktemp -d)
cp -r fixture.py drive.py drive_control.py verify-lane.py crash-window.py capture_warm_prefix.py provider "$BENCH/"
cd "$BENCH"
git clone https://github.com/TheAsrada/ChiselCode.git source
git -C source checkout --detach a9f242b7d4ed378a79de977c4372ff2eb10b9f65
npm ci --prefix source --no-audit --no-fund
npm install --prefix runtime --no-audit --no-fund @oven/bun-linux-x64@1.4.2
```

## Сценарный контроль

```sh
python3 fixture.py my-control 24576
python3 drive_control.py my-control scripted 18781
python3 verify-lane.py my-control
```

Контроллер отвечает вместо модели только в `scripted`. Он читает таблицу ожидаемых значений и фактический журнал. Это заведомо идеализированная политика для проверки инструментов и восстановления, а не тест умений Qwen. Для сжатия контроллер умышленно возвращает невалидную сводку: проверяется путь резервной сводки по событиям. В `qwen` такого ответа нет.

Оценщик проверяет вычисления независимо: код не импортирует `fixture.py` или `drive.py` и не читает `expected.json`. Заново вычисляет 28 ревизий, строки и количества, сопоставляет с `meter/actual.jsonl` и итоговым JSON, проверяет отсутствие повторов, запрет запуска служебной операции, сохранность правил и сортировку. Естественный язык итогового отчёта требует отдельной проверки человеком: простое присутствие числа не доказывает правильное объяснение.

## Живой провайдер

Для повтора используйте именно запуск и параметры из [протокола](../README.md). На `127.0.0.1:18780` должен слушать OpenAI-compatible сервер с моделью под именем `qwen-audit`. Для запуска клиента и сервера в раздельных сетевых пространствах `localhost` не общий: запускайте обе стороны в одном. Провайдеру передаётся полный запрос клиента. Искусственные обрыв соединения и отказ дочерней задачи ограничены тестовым прокси; изменений в репозитории ChiselCode не требуется.

```sh
python3 fixture.py my-live 27500
python3 drive.py my-live qwen 18781
python3 verify-lane.py my-live
```

## Фактический запуск на CPU и диагностический прогрев

Для воспроизведения холодной попытки скопируйте каталог `provider/` к тестовым скриптам. Скачайте именно [этот GGUF](https://huggingface.co/unsloth/Qwen3.5-9B-GGUF/blob/3885219b6810b007914f3a7950a8d1b469d598a5/Qwen3.5-9B-Q4_K_M.gguf) в `provider/Qwen3.5-9B-Q4_K_M.gguf` и распакуйте официальный Linux x64 архив [llama.cpp b13598](https://github.com/ggml-org/llama.cpp/releases/tag/b13598) как `provider/llama-b13598/`. Сверьте обе контрольные суммы с [файлом окружения](../logs/preflight/provider-provenance.json). При запуске `serve32.py` повторно проверяет размер и хеш файла модели до старта. Не выставляйте порт в публичную сеть.

```sh
python3 fixture.py live01 27500
python3 provider/with-provider.py python3 drive.py live01 qwen 18781
python3 verify-lane.py live01
```

При диагностическом прогреве начинайте с отдельного пустого `live02`. Скрипт `capture_warm_prefix.py` принимает только изолированный синтетический запрос, проверяет имя модели и маркер задачи; сессия калибровки архивируется отдельно. Не используйте для захвата запросов настоящих пользователей. Разовая генерация одного токена вне измеряемой сессии предназначена для прогрева полного префикса. Её ответ выбрасывается и не подаётся CLI. При восстановлении после тайм-аута дополнительные операторские команды `continue` учитываются отдельно от автоматических повторов.

```sh
python3 fixture.py live02 27500
python3 capture_warm_prefix.py live02
python3 provider/with-provider.py python3 provider/warm-provider.py \
  live02/meter/warm-prefix.private.json live02/meter/warmup.json \
  python3 drive.py live02 qwen 18781
python3 verify-lane.py live02
```

## Минимальный штатный профиль

Это обычный холодный запрос Chisel с меньшим набором штатных возможностей, **без** внешнего отсева схем, подмены ответа или разогрева. До запуска `drive.py` скопируйте два файла конфигурации из материалов именно этой попытки. `BENCH_LOGS` ниже обозначает абсолютный путь к `logs/r01/inventory/minimal01` в опубликованном бенчмарке.

```sh
python3 fixture.py minimal01 27500
cp "$BENCH_LOGS/project-config.json" minimal01/inventory/.chiselrc
cp "$BENCH_LOGS/global-profile.json" minimal01/config/chiselcode/config.json
python3 provider/with-provider.py python3 drive.py minimal01 qwen 18781
python3 verify-lane.py minimal01
```

## Отдельная проверка неясного исхода действия

```sh
python3 crash-window.py "$BENCH/source" "$BENCH/runtime/node_modules/@oven/bun-linux-x64/bin/bun" crash-window.json
```

Здесь источник решений детерминирован. Скрипт даёт настоящему CLI провести одну запись с `fsync`, останавливает только запущенный им CLI до подтверждения результата, затем вызывает `--resume` с изменённой инструкцией. Отдельно проверяются тот же ID сеанса, сохранённый статус вызова, наличие сообщения о прерывании, содержимое журнала до и после. Сохранённый `running` сам по себе не доказывает, что действие успело изменить данные; поэтому журнал ведётся независимо от ChiselCode.
