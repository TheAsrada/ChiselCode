<a name="конфигурация-проекта-и-данные"></a>

# Project configuration and data

[Documentation](en/README.md) · [Home](../README.md)

<a name="правила-проекта-chiselrc"></a>

## Project Rules: `.chiselrc`

Create the JSON file `.chiselrc` in the root of the selected project:

```json
{
  "allowedCommands": ["bun test", "bun run typecheck"],
  "deniedCommands": ["rm -rf", "git push --force"],
  "ignorePatterns": [".git/**", "node_modules/**", ".chisel/**", ".env", ".env.*"],
  "autoApprove": false
}
```

| Field | Default | Meaning |
| --- | --- | --- |
| `allowedCommands` | `[]` | Shell commands you can run without asking |
| `deniedCommands` | `[]` | Shell commands that are rejected even with `--yes` |
| `ignorePatterns` | `[".git/**", "node_modules/**", ".chisel/**"]` | Paths excluded from file tools |
| `autoApprove` | `false` | Compatible default Accept edits for new/legacy session without approvalMode selected; does not include Bypass |

The listed `ignorePatterns` **replaces the** standard listing. Therefore, in the example, the standard exceptions are preserved and `.env` is added. Secrets are not automatically excluded simply by the presence of `.env` in the project.

Shell allow rules map to the normalized arguments of the simple command. Operators, redirections, substitutions, and unknown expansions require separate approval unless the user has explicitly enabled the general permission. Deny rules take precedence. This is a permission policy, not a system sandbox.

<a name="параметры-core-runtime-v2"></a>

## Core Runtime v2 Options

Explicit `--approval default` and saved Manual replace the general `autoApprove`; `--yes` chooses Accept edits if there is no explicit `--approval`. Bypass is only available with `permissions.allowBypassPermissions: true` in user config; the setting is managed in Settings → Permissions. Point `allowedCommands`/`--allow` and prohibitions are preserved. [Permission priorities](permissions.md).

Optional settings `.chiselrc`:

```json
{
  "context": {
    "autoCompact": true,
    "bufferRatio": 0.1,
    "keepRecentTokens": 16000,
    "maxInlineToolResultTokens": 10000
  },
  "tools": { "maxParallelReads": 4 },
  "editing": { "requireFreshRead": true }
}
```

The window size and maximum response are taken from the API of the selected model; if API does not report limits, the built-in catalog of exact model IDs is used. There is no general response limit of 4096 tokens: runtime allows a maximum of the model, taking into account the current request and buffer. For an unknown OpenAI model, the response limit is not sent, it is selected by the server.

Optional `context.contextWindow` and `context.maxOutputTokens` allow you to set limits manually. The first limits the working budget or sets an unknown window; the second limits the answer. They do not increase the known limits of the model. For an unknown Anthropic model, `maxOutputTokens` is needed if API and the catalog do not report it: the protocol requires `max_tokens`. The panel distinguishes the manual window from the API/catalog parameters.

Large tool outputs are saved as artifacts and are accessible via `read_tool_result`. Disabling `requireFreshRead` removes the requirement for preliminary reading, but not the check of an already observed revision or the check between preflight and commit.

`autoCompact` is enabled by default. Before the working budget is exhausted, the selected model creates a short summary of the old history without calling tools; the current request and recent messages are saved. When a summary is not available, observable fact extraction is used. A new resume is only applied if space is made available; the full history and compression cards are saved in the session. The auxiliary request is taken into account in the token consumption. If the provider's stated response limit does not fit into the window along with the protection buffer, ChiselCode fits the response limit to the actual input and does not compress the history for the sake of an unattainable reserve. If it is not possible to accommodate even the required input, the request fails with error `CONTEXT_BUDGET_EXCEEDED`. With `autoCompact: false`, automatic compression and retry after overflow are disabled; the explicit command `/compact` remains available in the current conversation.

## MCP

The usual way to configure is `/mcp`: URL or command, test, detected tools and permissions before saving. The global server is stored in the user config v2; design - in `.chiselrc` and requires trust. Both use nested `mcp.schemaVersion: 1`. Old configs without `mcp` continue to work and migrate in the same way.

```json
{
  "mcp": {
    "schemaVersion": 1,
    "servers": {
      "github": {
        "enabled": true,
        "transport": { "type": "http", "url": "https://example.com/mcp" },
        "auth": { "token": { "envRef": "GITHUB_MCP_TOKEN" } },
        "permissions": {
          "categories": { "read": "allow", "write": "ask", "destructive": "ask", "unknown": "ask" },
          "tools": { "merge_pull_request": "deny" }
        },
        "pinnedTools": ["search_code"]
      },
      "database": {
        "transport": { "type": "stdio", "command": "node", "args": ["/opt/mcp/database-server.js"], "cwd": "/home/me/project" },
        "env": {
          "DATABASE_URL": { "secretRef": "mcp/database/url" },
          "API_TOKEN": { "envRef": "DATABASE_API_TOKEN" },
          "REGION": { "literal": "eu-west-1" }
        },
        "startupTimeoutMs": 15000,
        "callTimeoutMs": 120000
      }
    }
  }
}
```

MCP fields are strict: unknown settings are rejected. Up to 64 servers, up to 64 env/header entries, up to 32 assigned tools per server. HTTP headers use the same `secretRef`/`envRef`/unclassified `literal` as stdio env. Bearer token is specified in `auth.token`. Credentials in URL, arguments with secret flags and literal in sensitive env/header fields are prohibited. Launch timeout is 100–120000 ms, call timeout is 100–600000 ms.

Missing permissions mean `ask`; master and CLI add offer read allow, the rest ask. Project allows do not grant user rights. An invalid server is disabled and shown in `/mcp`/`mcp doctor`; valid servers remain available. Correct errors before saving a new server: the application does not overwrite a corrupted configuration with a corrected partial copy.

The trust is stored next to the user config in `mcp-trust.json`; secrets are in `credentials.enc`, regardless of `.chiselrc`. The default working folder stdio is the root of the selected project. [Connection MCP and diagnostics](mcp.md).

<a name="инструкции-пользователя"></a>

## User instructions

[Transfer Center](migration.md) stores global instructions in `instructions/claude.md`, `instructions/codex.md` and `instructions/opencode.md` inside ChiselCode Home. In the event of a conflict, the rules of the current project apply.

<a name="инструкции-проекта"></a>

## Project Instructions

The root `CLAUDE.md`, `AGENTS.md` and `CHISEL.md` are added to the agent instruction; in the event of a conflict, `CHISEL.md` takes precedence. For example:

```markdown
# Правила проекта

- Отвечай по-русски.
- Перед изменением публичного API опиши план.
- Для проверки типов используй bun run typecheck.
- Не редактируй сгенерированные файлы.
```

The instructions help you choose a method of operation, but do not replace technical access restrictions.

<a name="где-лежат-настройки-и-данные"></a>

## Where are the settings and data located?

| Data | Windows | macOS / Linux |
| --- | --- | --- |
| Settings and encrypted keys | `%APPDATA%\chiselcode` | `$XDG_CONFIG_HOME/chiselcode` or `~/.config/chiselcode` |
| ChiselCode Home | `%LOCALAPPDATA%\ChiselCode` | `$XDG_DATA_HOME/chiselcode` or `~/.local/share/chiselcode` |
| Custom providers | `ChiselCode Home/providers/` | `ChiselCode Home/providers/` |
| Conversations | `ChiselCode Home/sessions/` | `ChiselCode Home/sessions/` |
| [Scratch Workspace](scratch-workspace.md) | `ChiselCode Home/scratch/` | `ChiselCode Home/scratch/` |
| User skills | `ChiselCode Home/skills/user/` | `ChiselCode Home/skills/user/` |
| Built-in skills | `ChiselCode Home/skills/bundled/` | `ChiselCode Home/skills/bundled/` |

The settings directory contains `config.json` and `credentials.enc`. The configuration contains references to the keys (`apiKeyRef`), but not their values. Do not confuse the settings directory with the data directory. The table shows the usual layout for standard OS environment variables.

<a name="параметры-интерфейса"></a>

## Interface options

In `/settings`, switches and value selections are saved immediately, text is saved after validation with a short delay and when leaving the field. Transitions complete the entries; errors save the input. Viewing a profile does not select the conversation model. [Connection management](providers.md#manage-connections).


In the current sources, `ui.lastModelSelection` stores the last explicit choice of `{ "provider": "openai", "profileId": "openai-default", "model": "имя-модели" }`. It is updated via `/model` or the “Use connection” action in Settings. Autosaving settings for another profile does not change this selection; changing the model of an already selected connection also updates the remembered model if it contains the same profile. Keys and address API are not copied here. A new run uses this choice if there are no explicit CLI parameters; the reconstructed conversation gets its own model. A deleted profile or a changed provider returns the launch to the connection settings. [Model selection](model-picker.md).

`ui.motion` accepts `full` (default) or `reduced`. The setting belongs to the user and can be changed via **Settings → Appearance → Theme → Animations**. [Movement, indicators and saving selection](themes.md#animations-and-smoothness).

`ui.startupIntroSeen` stores the confirmation mark of the first welcome screen, and `ui.pendingSetupProfileId` stores the link to the pending connection. CLI updates these fields automatically. The selected connection still specifies `defaultProfileId`.

`ui.theme` saves the name of the built-in theme or `extension:<extensionId>:<themeId>`. The default is `monochrome`. Old names are compatible; `ui.accent` has priority. [Catalog, preview and unavailable topic](themes.md).

The 0.6.34's interactive interface uses the same OpenTUI graphic design: the Coder Mini logo, rounded frames and a native scroller. There is no longer a Graphics toggle. The old field `ui.unicodeDecorations` is accepted when reading previous files, discarded from the current configuration and deleted the next time it is saved. Subject, accent and unknown future fields are preserved. Starting with 0.6.36, the legacy `ui.sidebarMode` is also ignored on read and removed on save: the panel is automatically placed when entering chat, and manual closing only applies to the current screen.

To display frames and icons, you need a monospace font that supports Unicode. [Design check and real footage](contributors/reports/opentui-graphics.md).

| Variable | Action |
| --- | --- |
| `CHISEL_ALT_SCREEN=0` or `CHISEL_NO_ALT_SCREEN=1` | Split-footer mode with native terminal history |

For example, `CHISEL_NO_ALT_SCREEN=1 chisel` in bash/zsh or `$env:CHISEL_NO_ALT_SCREEN = "1"; chisel` in PowerShell.

The API key variables are listed in the [provider help](providers.md). CLI provider and model flags override startup selection; When continuing a session without these flags, its provider and model are preserved.

<a name="глобальный-config-v2-и-profiles"></a>

## Global config v2 and profiles

```json
{
  "schemaVersion": 2,
  "defaultProfileId": "openai-work",
  "profiles": {
    "openai-work": {
      "providerId": "openai",
      "apiKeyRef": "openai-work",
      "defaultModel": "gpt-5"
    }
  }
}
```

Provider - service from the catalog; profile — separate account/settings for this service. Several profiles have independent apiKeyRef, baseUrl, defaultModel and optional label. defaultProfileId selects the launch profile. apiKeyRef - the name of the entry in the previous CredentialStore, not a secret. baseUrl overrides definition endpoint; defaultModel overrides definition model. Unknown provider profiles and unknown fields are preserved.

The old config is read and migrated in memory: `openai` → `openai-default`. The global defaultModel is transferred only to the selected default profile if there is no own one there. The file is rewritten when the settings are actually saved; before the first v2 save, config.v1.backup.json is created. credentials.enc is not migrated or decrypted during config migration. Details: [migration notes](provider-migration.md).

## Home/providers

`ChiselCode Home/providers/` is created along with the session and skills directories, remains empty by default. Built-ins, credentials, cache, examples and README are not copied there. The actual absolute path shows `chisel providers path`. The catalog contains only custom `*/provider.json`.

Profile ID - 1–128 characters, letters/numbers/dot/hyphen/underscore, first character is letter or number. Provider ID remains an open string; custom definition requires namespace. New profiles are created via setup --profile or /settings. config v2 saves unknown fields for forward compatibility; unavailable providers are not removed automatically.

## Native Web

Set up `/settings` → Web or `chisel web configure`. versioned `web` is added to user config v2; old configs do not require manual migration:

```json
{
  "web": {
    "schemaVersion": 1,
    "enabled": true,
    "search": { "provider": "auto" },
    "permissions": {
      "search": "allow", "fetch": "allow",
      "allowDomains": [],
      "denyDomains": ["*.internal.example.com"]
    },
    "cacheTtlMs": 300000,
    "limits": {
      "connectTimeoutMs": 8000, "requestTimeoutMs": 30000,
      "downloadTimeoutMs": 120000, "maxDownloadBytes": 134217728,
      "maxRedirects": 5, "maxResponseBytes": 2097152,
      "maxDecompressedBytes": 4194304, "maxExtractedChars": 100000
    }
  }
}
```

Missing `permissions.search` and `permissions.fetch` mean `allow`: all secure public domains are available without approval, including Plan and headless. Saved explicit `ask`/`deny` are saved. `allowDomains` applies to exceptions under `fetch: ask`, rather than restricting domains under `fetch: allow`. `denyDomains` and project deny are checked before permissions and again before redirects/cache reads. Allow does not disable SSRF.

`search.provider` accepts `auto`, `exa`, `parallel`, `brave`. The default is `auto`: Exa → Parallel, and if you have the Brave key - Brave → Exa → Parallel. Auto tries the next allowed service only if the current one is unavailable, has an authorization error, or has a quota; a successful empty result does not fire another engine. When Asking, services are shown before approval; denied endpoints are excluded in all modes, cancel, network deny, SSRF and HTTP 403 stop the chain. The entire attempt has one common timeout; the last successfully responding service receives priority in subsequent requests until the tool is recreated, for example, with a new move. Explicit `exa` and `parallel` use the official MCP without a mandatory key and have free access limits; another service is not called upon error. Explicit `brave` uses `search.apiKey: { "envRef": "BRAVE_SEARCH_API_KEY" }` or `{ "secretRef": "web/brave-search" }` saved through the hidden Settings field. Old Brave config and secret references remain compatible. Raw API keys and unknown Web fields are rejected. `cacheTtlMs: 0` disables cache. Timeouts and size limits are checked by a strict scheme; they cannot be infinite. In the current sources after 0.6.35, internal Web quotas for a move, a minute, a delay between starts and individual parallelism have been removed. Old `limits.maxRequestsPerTurn` and `limits.maxConcurrent` are ignored and deleted when saving; the remaining unknown fields are still rejected. Search returns a maximum of 10 results, fetch accepts `maxChars` and is further limited to `maxExtractedChars`.

`maxDownloadBytes` limits inline downloads (default 128 MiB, maximum 1 GiB); `downloadTimeoutMs` - total time of all attempts and saves (default 120 seconds, maximum 300). Web Fetch permission is checked along with write permission; [download manual](downloads.md).

The repository can only tighten `.chiselrc`: `"web": { "enabled": false, "denyDomains": ["example.com"] }`. Deprecated project quota fields are also ignored. Project config does not accept allow rules, credentials, custom transport, or disabling SSRF. Deny takes precedence over domain/tool/session grants and Bypass. `*.example.com` allows/denies subdomains, apex is added as a separate rule.

Private network is always blocked. JavaScript/browser automation are not supported. Corporate proxies, additional CAs and scoped mTLS are set only in the user’s environment: [corporate network](network.md). To completely disable user config - `"web": { "enabled": false }`. [Workflow, data and troubleshooting](web.md).

<a name="анализ-кода-lsp"></a>

## Code Analysis (LSP)

The `lsp` section specifies the general strategy, servers and exceptions of the project. Open [code analysis guide](lsp.md) to enable, select servers and diagnose. Examples of `.chiselrc` are collected in the section [inheritance](lsp.md#project-settings-and-inheritance).

<a name="изолированные-рабочие-копии"></a>

## Isolated working copies

No additional global configuration is required. `/worktree` uses the installed Git and stores working folders and information about them in `ChiselCode Home/worktrees`, outside the original project. The name of the copy does not specify the path. Global settings and API keys are not copied to the repository.

For the new folder, read the project rules and code analysis settings separately. The standard automatic server uses the usual LSP rules; the custom executable requires trusting the new folder. Generate does not install dependencies or carry forward uncommitted changes to the original project. [Commands, restrictions and recovery](worktrees.md).

<a name="помощники"></a>

## Assistants

Settings → Tools → Subagents controls the inclusion. A project can disable helpers, but not override the global ban. Re-enable assistants in the **cardSettings → Extensions → Subagents**. In current sources after 0.6.35, old quota fields `maxActive`, `deadlineMs`, `iterations`, `attempts`, `tools` and token fields are ignored when reading and deleted when saving; The current setting is `enabled`. See [Assistant and task delegation](subagents.md).

<a name="фоновые-задачи"></a>

## Background tasks

**Settings → Tools → Background tasks** controls enablement, concurrency, batch/service timing, outputBytes and retentionDays. Fields `backgroundTasks` in global config and project are checked by ceilings; the project only narrows global. Disabling stops processes that save data. Re-enable background tasks in the **Settings → Extensions → Background tasks** card. Defaults and workflow: [Background tasks](background-tasks.md#limits-and-settings).

Statuses of code analysis, background tasks and assistants: [Statuses and feature panels](interface-contributions.md).

Connecting prepared packages: [External extensions](extensions.md). For the author: [SDK and examples](extensions/README.md).
