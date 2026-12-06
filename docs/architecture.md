<a name="архитектура-chiselcode"></a>

# ChiselCode Architecture

[Documentation](en/README.md) · [Development](development.md) · [Public SDK](extensions/README.md)

CLI and OpenTUI share the same runtime. It collects the context, accesses the selected model, checks the tools, and saves the result. The interface displays the state and passes actions through the same checks.

```mermaid
flowchart LR
  UI[CLI / OpenTUI] --> Runtime[Runtime и контекст]
  Runtime --> Provider[Драйвер API модели]
  Runtime --> Tools[Проверки и исполнение инструментов]
  Runtime --> Store[Сессии и checkpoints]
  Runtime --> Events[События]
  Events --> UI
```

<a name="карта-системы"></a>

## System map

| Region | Main contract |
| --- | --- |
| Owners of state and resources of large modules | [Terminal and service boundaries](architecture/module-boundaries.md) |
| Request cycle, context, permissions and tools | [Core runtime](architecture/runtime.md) |
| Agent System Instructions | [System prompt and trust boundaries](architecture/system-prompt.md) |
| Model services, profiles and drivers | [Providers](architecture/providers.md) · [Stream replies](architecture/provider-streams.md) |
| Built-in menu navigation | [Focus and named actions](architecture/menu-navigation.md) |
| Selecting a model in the interface | [State and preservation](architecture/model-selection.md) |
| Starting and selecting a project | [Path tolerance, main, history and request context](architecture/project-startup.md) |
| Software-connected extensions | [Internal API](architecture/linked-extensions.md) |
| External ESM packages | [Download and Trust](architecture/external-extensions.md) [Installation and Versions](architecture/extension-packages.md) |
| Extension views and settings | [UI contributions](architecture/ui-contributions.md) · [Settings](architecture/extension-settings.md) · [Chat cards](architecture/extension-chat.md) |
| Photo in draft, history and request | [Attachments](architecture/photo-attachments.md) |
| Themes and movement | [Themes](architecture/themes.md) · [Animations](architecture/interface-motion.md) |
| Tool summaries | [Chat actions](architecture/tool-actions.md) |
| MCP and skills settings | [Embedding in Settings](architecture/settings-tools.md) |
| Skills from MCP | [Catalog, resources and launch](architecture/mcp-skills.md) |
| Local skills | [Catalog, search and access in request](architecture/skill-catalog.md) |
| Installing External Skills | [Sources, snapshot and publication](architecture/skill-installation.md) |
| Web | [Search services](architecture/web-search.md) · [Network boundaries runtime](architecture/runtime.md#native-web) |
| Code Analysis | [LSP](architecture/lsp.md) · [Menu and inheritance](architecture/lsp-menu.md) |
| Working copies | [Manager](architecture/worktree-manager.md) |
| Helpers and Processes | [Helpers](architecture/subagents.md) · [Background tasks](architecture/background-tasks.md) |
| Update CLI | [Channel selection, replacement and restart](architecture/self-update.md) |
| Experimental Desktop | [app-server boundary](architecture/desktop.md) |

<a name="основные-контракты"></a>

## Main contracts

<a name="путь-запроса"></a>

### Request path

`AgentRuntime` links context, driver, events and storage. [Full sequence](architecture/runtime.md#request-path).

### Plan / Build

The mode limits the available instrument effects and is checked during performance. [Contract](architecture/runtime.md#plan--build).

<a name="политика-подтверждений"></a>

### Confirmation Policy

Permissions are checked before action and again during execution. [Priorities and boundaries](architecture/runtime.md#confirmation-policy).

<a name="mcp-через-существующий-runtime"></a>

### MCP via existing runtime

The MCP call goes through the usual resolutions, aborts, and recording of the result. [Contract](architecture/runtime.md#mcp-via-existing-runtime).

### Native Web

Network permission does not cancel the verification of the address, redirect and response size. [HTTP and tools](architecture/runtime.md#native-web).

<a name="три-вида-состояния"></a>

### Three types of condition

The history, the query being executed, and the interface view have different lifetimes. [Status device](architecture/runtime.md#three-types-of-condition).

<a name="контекст"></a>

### Context

A projection of instructions, history and tools is sent to the model, taking into account its real window. [Assembly and compression](architecture/runtime.md#context).

<a name="исполнение-инструментов"></a>

### Instrument performance

Preparation, resolution, blocking, execution and storage are separated. [Executor and scheduler](architecture/runtime.md#instrument-performance).

### Editing

Editing uses an observed version of the file and an atomic write. [Invariants of change](architecture/runtime.md#editing).

<a name="архитектурные-инварианты"></a>

### Architectural invariants

[Security and ownership boundaries](architecture/runtime.md#architectural-invariants) operate independently of the client.

### Evaluation

[Runtime evals](architecture/runtime.md#evaluation) check observed behavior; The startup procedure is described in [development](development.md#agent-evaluation).

<a name="границы-расширений"></a>

### Extension boundaries

[Internal extensions](architecture/linked-extensions.md) and [public packages](architecture/external-extensions.md) use common execution checks, but different connection contracts.

<a id="отображение-в-чате"></a>

The display of internal contributions is described in the [chat contract](architecture/linked-extensions.md#display-in-chat).

<a name="главная-и-вкладки-терминала"></a>

### Home and terminal tabs

The input and state of a conversation belong to its controller. [Interface and movement](architecture/interface-motion.md) · [Panel design](design/sidebar.md).

<a id="provider-architecture"></a>

<a name="провайдеры"></a>

### Providers

[Definition, driver and profile](architecture/providers.md) separate service metadata, protocol and user settings.

<a id="инварианты-provider-слоя"></a>
<a id="manifest-trust-boundary"></a>
<a id="persistence-и-compatibility"></a>

Invariants, manifest verification and format compatibility are in the [providers contract](architecture/providers.md).

<a id="workspace-lsp-и-settings-p13"></a>

<a name="анализ-кода-и-настройки"></a>

### Code analysis and settings

[LSP service](architecture/lsp.md) links servers, permissions, diagnostics and configuration interface.

<a name="запросы-модели-и-побочные-вопросы"></a>

### Model queries and side questions

A text request does not provide access to tools. [Model port and separate queue](architecture/linked-extensions.md#model-queries-and-side-questions).

<a name="сервис-рабочих-копий"></a>

### Working Copy Service

Core manages Git permissions, registry, locks, and copy state checking. [Manager's contract](architecture/worktree-manager.md).

<a name="формат-сессий-и-совместимость"></a>

### Session format and compatibility

History and checkpoints are stored independently of the UI. [Data transfer](provider-migration.md) · [Provider and session formats](architecture/providers.md#persistence-and-compatibility).

In a JSON session, `requestTimings` associates the outcome of the move with the message boundary `afterMessage` and can contain `error.code` and `error.message`. Current sources measure `elapsedMs` from entering the execution of a request inside an already open workspace until the completion of the main work and cleanup of its resources. There are no separate stage timings in this recording. For the instrument outcome, match `tool_use.id` with `tool_result.toolUseId` and the entry in `runtime.invocations`, if preserved. [Analysis of the outcome in history](sessions.md#check-the-outcome-of-the-request).

<a name="помощники"></a>

### Assistants

[Child runtime](architecture/subagents.md) retains owner, permissions, cancellation and expense accounting.

<a name="фоновые-задачи"></a>

### Background tasks

[Process ownership](architecture/background-tasks.md) links startup, backgrounding, shutdown, and recovery.

### UI contributions

[The view contract](architecture/ui-contributions.md) defines the owner, revision, and allowed actions.

<a name="темы-интерфейса"></a>

### Interface themes

[The palette contract](architecture/themes.md) is common for built-in and external themes.

<a name="пакеты-расширений"></a>

### Extension packs

[](architecture/extension-packages.md) install transactions preserve fine-grained trust, versioning, and recovery.

<a name="самообновление"></a>

### Self-updating

[Update CLI](architecture/self-update.md) completes saving data before replacing the program.

<a name="план-и-реализация-запуска"></a>

## Launch plan and implementation

[Startup and project selection plan](contributors/plans/project-startup.md) retains the original requirements. [Accepted solution](architecture/project-startup.md) describes the behavior released in CLI 0.6.44, including master without project, single access, operation owners, and readonly history. [General catalog `/resume`](architecture/project-startup.md#general-history-and-restoration) describes the selection of conversations between projects and the binding of the original runtime.

[Agent Context Plan and Markdown](contributors/plans/agent-environment.md) specifies the identity, UI snapshot, and wrapping criteria. Checking payload does not replace manual running of live models.

<a name="подписки-и-профили"></a>

## Subscriptions and profiles

[ChatGPT as a standard extension](architecture/chatgpt.md) describes application providers, login by code, storing and updating tokens, Responses and subscription limits in the context panel.

- [A Autosave settings and connections](architecture/settings-autosave.md) - queue, end recording and separate viewing/selecting profile.

<a name="браузер-для-frontend-qa"></a>

## Browser for frontend QA

[Browser Solution](architecture/browser.md) covers Extension Host activation, temporary Chromium provisioning, conversational ownership, network isolation and snapshot transfer.
