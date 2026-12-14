<h1 align="center">
  <img src="docs/assets/readme-banner.png" alt="ChiselCode" width="100%" />
</h1>

<p align="center"><a href="README.en.md" lang="en">English</a> · <strong>Русский</strong></p>

<p align="center"><strong>ChiselCode — агент для работы с кодом в терминале.</strong></p>
<p align="center">Опишите, что хотите получить. ChiselCode может собрать прототип в пустой папке, разобраться в незнакомом репозитории и довести фичу до запуска тестов.</p>

<p align="center">
  <a href="https://github.com/TheAsrada/ChiselCode/actions/workflows/quick.yml"><img src="https://github.com/TheAsrada/ChiselCode/actions/workflows/quick.yml/badge.svg" alt="Быстрые проверки" /></a>
  <a href="https://github.com/TheAsrada/ChiselCode/releases/latest"><img src="https://img.shields.io/github/v/release/TheAsrada/ChiselCode?color=0891b2" alt="Последний релиз" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e" alt="Лицензия MIT" /></a>
</p>

<p align="center">
  <a href="https://github.com/TheAsrada/ChiselCode/releases/latest"><strong>Скачать ChiselCode</strong></a> ·
  <a href="#быстрый-старт">Быстрый старт</a> ·
  <a href="docs/README.md">Документация</a>
</p>

<a name="quick-start"></a>

## Быстрый старт

Для запуска npm-пакета нужен Bun ≥ 1.3.0 в PATH. Если его нет, выполните `npm install -g bun`.

```sh
npm install -g https://github.com/TheAsrada/ChiselCode/releases/download/v0.6.59/chiselcode-0.6.59.tgz
```

[Готовые установщики](https://github.com/TheAsrada/ChiselCode/releases/latest) для Windows, macOS и Linux работают без Bun. [Установка через Bun, Linux-пакеты и переносимый архив](docs/installation.md).

Запустите `chisel` в папке проекта. Для нового приложения подойдёт пустая папка, Git для старта не нужен. В «Подключениях» выберите сервис и модель. [Провайдеры](docs/providers.md) · [Локальный API](docs/custom-providers.md#локальный-сервер-без-ключа).

В текущих исходниках агент может [задать уточняющий вопрос](docs/ask-user.md) и продолжить задачу после выбора варианта или ввода своего ответа.

В режиме Manual перед подтверждением виден diff или текст команды. **Y** разрешает действие, **N** или **Esc** отклоняет. Shell работает с правами вашего пользователя. [Разрешения и доступ](docs/permissions.md) · [Безопасность](docs/security.md).

<a name="what-you-can-ask-chiselcode-to-do"></a>

## Что поручить ChiselCode

- **Собрать прототип.** «Сделай трекер привычек. Хочу отмечать дни в календаре и видеть, сколько дней подряд держусь. Храни данные в браузере и запусти приложение локально».
- **Починить баг.** «Если закрыть форму и открыть снова, в ней остаётся старый ввод. Найди причину, исправь и добавь тест на повторное открытие».
- **Убрать ручную работу.** «Я каждую неделю свожу CSV с расходами. Напиши скрипт, который группирует суммы по категориям, и проверь его на тестовом файле».

<a name="built-in-extensions"></a>

## Встроенные расширения

В ChiselCode уже есть расширения для работы с кодом, проверки интерфейса и подключения моделей.

- **ChatGPT.** Подключите свою подписку с доступом к Codex по коду входа. Модели и лимиты берутся из аккаунта, ключ OpenAI API не нужен. [Подписка ChatGPT](docs/providers.md#подписка-chatgpt).
- **Субагенты.** Делегируйте анализ кода или правки, пока основной агент продолжает задачу. Субагент вносит правки в отдельной Git-копии, а по **F7** можно посмотреть ход работы и diff. [Субагенты и команда `/agent`](docs/subagents.md).
- **Браузер.** В текущих исходниках команда `/browser` показывает Chromium рядом с чатом. Следите за действиями агента, управляйте страницей и сравнивайте снимки на Linux x64. [Браузер для проверки интерфейса](docs/browser.md).
- **LSP.** Агент может перейти к определению, найти ссылки на символ и прочитать диагностику языкового сервера. [Анализ кода](docs/lsp.md).
- **Фоновые задачи и Git-копии.** Оставьте dev-сервер работать в фоне или проверьте идею в отдельной папке и перенесите выбранные файлы. [Фоновые задачи](docs/background-tasks.md) · [Рабочие копии](docs/worktrees.md).

Создайте расширение под свою задачу или опишите, что вам нужно, и попросите ChiselCode его написать. [SDK расширений](docs/extensions/README.md) · [Создание расширения с агентом](docs/ui-mods.md#создать-под-свою-задачу).

<a name="chat-commands"></a>

## Команды в чате

| Команда | Что делает |
| --- | --- |
| [`/model`](docs/model-picker.md) | Выбирает модель и профиль для следующего сообщения. Уже отправленные запросы используют прежний выбор. |
| [`/btw`](docs/side-questions.md) | Отвечает в отдельном окне, пока основная задача выполняется или ждёт подтверждения. |
| [`/tasks`](docs/background-tasks.md) | Показывает фоновые команды в текущем разговоре. Например, можно открыть лог тестов или остановить сервер разработки. |
| [`/worktree`](docs/worktrees.md) | Открывает менеджер Git-копий. Можно посмотреть diff и перенести только выбранные файлы в исходный проект. |
| [`/resume`](docs/sessions.md) | Ищет разговоры по всем проектам и открывает выбранную беседу в её исходной папке. |
| [`/import`](docs/migration.md) | Импортирует выбранные данные из Claude Code, Codex CLI и OpenCode, включая историю, навыки и настройки MCP. |

Переписка, результаты инструментов и применённые diff хранятся локально, в каталоге данных ChiselCode. После перезапуска их можно открыть через `/resume`. [Хранение сессий](docs/sessions.md#резервная-копия-и-приватность).

[История изменений](CHANGELOG.md) · [Сообщить об ошибке](https://github.com/TheAsrada/ChiselCode/issues) · [Участие в проекте](CONTRIBUTING.md) · [Сообщить об уязвимости](SECURITY.md) · [Лицензия MIT](LICENSE)
