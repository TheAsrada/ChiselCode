<a id="провайдеры-profiles-и-api-ключи"></a>

<a name="провайдеры-профили-и-подписки"></a>

# Providers, profiles and subscriptions

[Documentation](en/README.md) · [Model selection](model-picker.md) · [Custom providers](custom-providers.md)

**Provider** is the service to which requests are sent. **Profile** - account and settings for connecting to this service. **Model** is the selected model for this connection. One service can have several profiles, for example work and personal.

<a id="каталог-и-выбор"></a>

<a name="подключить-сервис"></a>

## Connect the service

1. On a clean start, select “Add connection” in [initial setup](getting-started.md). To re-configure, run `chisel setup` or open `/settings` → “Connections”.
2. Find the service by name or ID and confirm the profile ID with the Enter key. The wizard will open the required fields in order. For compatible API, please enter "Address API" first.
3. Enter API key or [login to ChatGPT](#chatgpt-subscription), then select the model. For an exact ID there is “Enter manually...”. The settings are saved automatically.
4. Press Enter on the highlighted “Use connection” button. For a separate check, before selecting, use the arrows to “Test connection”. Submit a short task to check the generation.

Keys are created in the [Anthropic console](https://console.anthropic.com), [OpenAI](https://platform.openai.com/api-keys) cabinet or [AgentRouter cabinet](https://agentrouter.org/console/token). A compatible service issues its own parameters.

API keys from Claude Code, Codex CLI and OpenCode can be saved in profiles through the [Transfer Center](migration.md). Selecting a profile and logging in via subscription is done in “Connections”.

<a name="встроенные-сервисы"></a>

## Built-in services

| ID | Service | Key variable | Default model | Base address |
| --- | --- | --- | --- | --- |
| `anthropic` | Anthropic | `ANTHROPIC_API_KEY` | `claude-opus-5` | `https://api.anthropic.com` |
| `anthropic-compatible` | Anthropic-compatible API | `ANTHROPIC_AUTH_TOKEN` | select manually | specify when setting up |
| `openai` | OpenAI | `OPENAI_API_KEY` | `gpt-5` | `https://api.openai.com/v1` |
| `openai-compatible` | OpenAI-compatible API | `OPENAI_API_KEY` | select manually | specify when setting up |
| `agentrouter` | AgentRouter | `AGENTROUTER_API_KEY` | `claude-opus-5` | `https://agentrouter.org/v1` |

The current catalog shows `chisel providers list`. The default model does not guarantee access to your account: use the exact ID from the service account or window `/model`.

Services from the table require a non-empty key. [ChatGPT](#chatgpt-subscription) subscription is connected separately via login using a code. For a local server without authorization, use [custom manifest](custom-providers.md#local-server-without-a-key) with `auth.required: false`. A compatible server may also accept a non-empty service key if provided by the server itself.

<a name="подписка-chatgpt"></a>

## ChatGPT Subscription

1. Open `/settings` → “Connections” → “Add connection”.
2. Select **ChatGPT** and set the profile ID, for example `chatgpt-personal`.
3. Open the “Account” or “Login to ChatGPT” action. In your browser, go to the shown address `https://auth.openai.com/codex/device` and enter the code.
4. After logging in, the subscription catalog will open. Select a model: the settings will be saved automatically.
5. In your profile options, select "Use connection" to use this account and model in the conversation. Logging in and viewing a profile does not switch the conversation to it. [Connection management](#manage-connections).

You need an account with access to Codex via ChatGPT. If login using a code is disabled, enable it in your ChatGPT account security settings. Esc cancels the wait. The API OpenAI key is not needed for this connection; Limits and available models are determined by subscription.

In a conversation with the selected ChatGPT connection, the block **ChatGPT** will appear in the side panel on the “Context” tab: remaining limits and reset time. The values ​​are updated approximately once per minute and from the available response headers. “Limits not available” or “Data is out of date” does not mean the full balance. The panel shows Codex access limits, not all messages on the ChatGPT site.

When connecting GPT‑6.2 or its [alias](architecture/system-prompt.md#solution) through a subscription, the service can cache the beginning of a request with a system prompt. If the service reports the number of tokens read from the cache, it is displayed in [session consumption](interactive.md#context-and-expense).

For the second account, create a different profile. To re-login to an existing one, open its settings and select “Account” or “Login again”. “Deactivate account” requires confirmation and deletes the local login of only this profile; the subscription to OpenAI is maintained. Login data is encrypted in `credentials.enc`, token renewal occurs automatically. The subscription connection address is fixed.

```bash
chisel --profile chatgpt-personal "Объясни проект"
```

<a id="profiles-и-models"></a>

<a name="рабочий-и-личный-аккаунты"></a>

## Work and personal accounts

Create separate profiles:

```bash
chisel setup --provider openai --profile openai-work
chisel setup --provider openai --profile openai-personal
chisel --profile openai-work "Объясни проект"
```

In `/settings` → “Connections” the list combines the saved profiles of all services. “Add connection” first offers the service, then the ID; “Title” changes the caption displayed. Open the profile you want and select "Use connection" to switch the conversation to that account. Switching to another profile ends the autosave first; If there is an error, the input remains in the form, and the transition is blocked until the entry is successful. [Connection management](#manage-connections).

“Delete profile” requires confirmation. The key, address API and model of each profile are independent. If the service has several profiles, CLI requires the exact `--profile`; `--provider` does not select an account randomly.

The request model is selected in the order `--model` → profile model → service model. When continuing a session without explicit overrides, its profile and model are preserved. [Change model in chat](model-picker.md).

<a id="authentication"></a>

<a name="откуда-берётся-ключ"></a>

## Where does the key come from?

For normal startup, the first non-empty service environment variable takes precedence, then the saved profile key. The key entered for the current scan in the settings is used before them. If you have replaced the saved key and the authorization error remains, check your environment variables.

The wizard hides the input and stores the key locally in `credentials.enc`. To check the entered text, click the button with an eye next to the field or select it via Tab and press Enter. When leaving the field, the key is hidden again. Manifest and configuration contain links to keys. Low-level `chisel auth set` passes the key in the process arguments; For manual configuration, use the wizard. [Keys in automation](cli.md#keys-to-automation).

<a id="endpoints"></a>

<a name="адрес-api"></a>

## Address API

For API keys, the profile address or `--base-url` replaces the standard service address, including the official API. For ChatGPT subscriptions, address spoofing is prohibited. Specify the HTTP(S) address without login, password, query and fragment. Do not add the ending `/chat/completions` or `/messages`.

| Address setting | Behavior |
| --- | --- |
| `none` | Removes trailing `/`, saves path; used by official Anthropic and OpenAI |
| `openai-v1` | Adds `/v1` to the bare host, saves the existing path; uses OpenAI-compatible and AgentRouter |
| `anthropic-root` | Removes the final `/v1`; the driver itself adds `/v1/messages` |

The `ANTHROPIC_BASE_URL` variable is not automatically read: set the address in the profile or `--base-url`. HTTP is allowed for the local server; the remote HTTP transmits the key and requests without TLS, which the manifest check warns about. [Proxy, certificates and corporate network](network.md).

<a id="capabilities-и-health"></a>

<a name="повтор-запроса-к-модели"></a>

## Repeating a request to the model

In the event of a temporary failure, the current ChiselCode sources automatically repeat the request to the model up to two times. This applies to API, compatible gateways and ChatGPT subscriptions. Already completed commands and edits remain in the history of the current session. The model receives their stored results every time it repeats. In OpenTUI, text appears as it is received. Before retrying, the client removes the draft of the broken attempt. The output of CLI contains the text of the completed attempt.

The pause takes into account `Retry-After` from the service. A typical model request, including pauses, is limited to ten minutes. Ctrl+C aborts both the request and the wait. If there is an entry error or the quota is exhausted, the turn ends immediately. [What to check in case of failure](troubleshooting.md#long-wait-for-model-response).

<a name="если-подключение-не-работает"></a>

## If the connection doesn't work

- `chisel doctor` checks local settings without asking API.
- “Check connection” checks the connection or the list of models, if the service can list them.
- If the list is not available, enter the exact ID manually via `/model` → “Enter ID”.
- At 401, check the key and the selected profile; at 404 - base address and type API.
- HTTP 400 with body only `data: [DONE]` means service failure without explanation. The client saves the error and does not repeat the accepted request with arbitrarily changed parameters.

[Provider Diagnostics](troubleshooting.md#checking-the-connection) describes further checks. A “verification not supported” status does not in itself indicate a connection failure.

<a id="drivers-и-agentrouter"></a>
<a id="стоимость"></a>

<a name="возможности-и-стоимость"></a>

## Features and cost

OpenAI Chat Completions and Anthropic Messages are supported. The ChatGPT extension uses Responses backend subscriptions; There is no separate Responses driver for arbitrary API. Compatibility of tools and reasoning varies by service. The known context window is taken from the API model, then from the exact ID catalog; the unknown window is not invented. The catalog includes DeepSeek V4.1 Flash and `deepseek-v4.1-flash-1017`, as well as the famous ID Gemini, Grok and GLM. Limits for a specific service deployment may vary; its API metadata takes precedence over the catalog. If the gateway returns only an ID or uses its own alias with no known limits, see [unknown window diagnosis](troubleshooting.md#unknown-context-window).

Cost is an estimate based on a known rate, not a billing statement. An unknown price is shown as unknown, and the known portion of the expense is not reported as the full cost. Check the final bill in the provider's account.

<a id="how-to-add-a-new-provider"></a>
<a id="how-to-add-a-new-protocol-driver"></a>

For a new service on a supported API, use [provider.json](custom-providers.md). The addition of a built-in service, a new driver and the internal metadata format are described in [providers architecture](architecture/providers.md).

For [`/effort`](model-picker.md#depth-of-reasoning), the ChatGPT subscription uses the current account directory. Anthropic reads capabilities from model metadata, and OpenAI Chat Completions suggests levels for known models at the official address. For AgentRouter and compatible gateways, the model name alone does not indicate support. Register the gateway as [user connection with declared levels](custom-providers.md#depth-of-reasoning-at-the-gateway) if the service accepts them.

<a name="управление-подключениями"></a>

## Manage connections

In `/settings` → “Connections” only saved user profiles are shown. On a clean installation and after deleting the last profile, the list is empty, there is no active profile. Create an entry via “Add connection”. Viewing a profile does not select it for conversation. “Use connection” separately selects the profile and model for the conversation from which settings are opened, makes the profile the default connection and remembers the choice for subsequent launches. Other open conversations retain their profiles.

Profile parameters are saved automatically, including without a key. There is no separate “Save” button. Editing an already selected connection updates its settings in the conversation; editing another profile does not switch the conversation to it. The status "Saved · setup/authorization required" is different from a write error: the settings are already saved, but you need to add a key or perform an explicit login. The choice of connection itself does not replace authorization.

In the Model section, the Enter Manually... action allows you to specify an ID without waiting for a directory. Login, connection check, disconnection and deletion are performed only by explicit actions. A write error saves the entered value; correct the reason and exit the field again or select “Retry”. [Navigation and autosave](interactive.md#settings-window).
