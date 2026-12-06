<a id="что-такое-custom-provider"></a>
<a id="поддерживаемые-типы-providers"></a>

<a name="пользовательские-провайдеры"></a>

# Custom Providers

[Documentation](en/README.md) · [Service connection](providers.md) · [Contract manifest](architecture/providers.md)

The user provider connects its service to one of the established protocols: OpenAI Chat Completions or Anthropic Messages. The settings are described in `provider.json`; There is no need to change sources or build the application.

<a id="где-находится-каталог-providers"></a>
<a id="chisel-providers-path"></a>
<a id="структура-provider-package"></a>

<a name="найти-каталог"></a>

## Find catalog

```bash
chisel providers path
```

The command creates a custom data structure and shows the absolute path `Home/providers`. Inside, create a separate folder, for example `example-gateway`, with the file `provider.json`. Only immediate subfolders are read. The folder name and service ID are independent: `/` in ID does not mean a subfolder.

<a id="быстрый-старт"></a>
<a id="openai-compatible-provider"></a>

<a name="подключить-openai-совместимый-api"></a>

## Connect OpenAI-compatible API

Create `example-gateway/provider.json`:

```json
{
  "schemaVersion": 1,
  "id": "example/gateway",
  "label": "Example Gateway",
  "driver": "openai-chat",
  "auth": { "required": true, "envVars": ["EXAMPLE_API_KEY"] },
  "endpoint": { "required": false, "defaultBaseUrl": "https://api.example.com/v1", "normalization": "openai-v1" },
  "defaults": { "model": "example-coder" },
  "capabilities": { "modelListing": true, "tokenCounting": "unsupported", "usageReporting": "unknown", "toolCalling": true, "thinking": false }
}
```

Replace the address and model with real service parameters. `EXAMPLE_API_KEY` is the name of the environment variable, not the key itself. The key can also be saved in the connection wizard.

<a name="локальный-сервер-без-ключа"></a>

## Local server without a key

For a server with OpenAI-compatible API on port 11434, create `local-ollama/provider.json`:

```json
{
  "schemaVersion": 1,
  "id": "local/ollama",
  "label": "Local Ollama",
  "driver": "openai-chat",
  "auth": { "required": false, "envVars": [] },
  "endpoint": { "required": false, "defaultBaseUrl": "http://localhost:11434/v1", "normalization": "openai-v1" },
  "defaults": { "model": "your-local-model" },
  "capabilities": { "modelListing": true, "tokenCounting": "unsupported", "usageReporting": "unknown", "toolCalling": true, "thinking": false }
}
```

Start the server and load the model. Instead of `your-local-model`, indicate its exact ID. The key for `auth.required: false` is optional. If the server does not support the list of models, set `modelListing: false` and select the ID manually. The ability to call tools must be supported by both the server and the model itself.

<a id="проверка-через-chisel-providers-validate"></a>

<a name="проверить-и-сохранить-профиль"></a>

## Check and save profile

```bash
chisel providers validate
chisel providers list
chisel setup --provider example/gateway --profile example-work
chisel --profile example-work "Объясни проект"
```

For a local example, replace the ID with `local/ollama` and the profile with `local-work`. In the wizard, save the key if required and select the model. After changing manifest, restart ChiselCode.

`validate` operates offline and does not check the key or availability of API. Completion code 0 means no errors, 1 means errors. A warning about HTTP being deleted does not cause the test to fail. After saving, run a short request via normal runtime.

<a id="anthropic-compatible-provider"></a>

<a name="подключить-anthropic-совместимый-api"></a>

## Connect Anthropic-compatible API

Use `driver: "anthropic-messages"`, the base address of the server root, and `normalization: "anthropic-root"`. Example with Bearer token:

```json
{
  "schemaVersion": 1,
  "id": "example/anthropic-proxy",
  "label": "Messages Proxy",
  "driver": "anthropic-messages",
  "auth": { "required": true, "envVars": ["EXAMPLE_AUTH_TOKEN"] },
  "endpoint": { "required": false, "defaultBaseUrl": "https://messages.example.com", "normalization": "anthropic-root" },
  "defaults": { "model": "proxy-coder" },
  "capabilities": { "modelListing": false, "tokenCounting": "unsupported", "usageReporting": "final", "toolCalling": true, "thinking": false },
  "driverOptions": { "authMode": "bearer" }
}
```

For `x-api-key`, set `authMode: "api-key"`. The driver itself adds `/v1/messages`; the final `/v1` at the root is removed. Don't announce support for reasoning or token counting if the server doesn't provide it.

<a id="providerjson"></a>
<a id="manifest-schema"></a>
<a id="provider-id-и-namespace"></a>
<a id="authentication"></a>
<a id="environment-variables"></a>
<a id="endpoint-normalization"></a>
<a id="capabilities"></a>
<a id="manifest-versioning"></a>

<a name="поля-providerjson"></a>

## provider.json fields

This is a regular UTF-8 JSON up to 256 KiB in size. Supported by `schemaVersion: 1`; unknown fields are rejected.

| Field | Meaning |
| --- | --- |
| `id` | Type name `acme/gateway`: two parts of lowercase letters, numbers, `.`, `_`, `-`, separated by `/`; parts begin with a letter or number |
| `label` | Title up to 100 characters |
| `driver` | `openai-chat` or `anthropic-messages` |
| `auth` | `required` and up to 10 names `envVars`; only variable names, no secret values |
| `endpoint` | `required`, optional HTTP(S) `defaultBaseUrl` and rule `normalization` |
| `defaults` | Object with optional ID `model` |
| `capabilities` | Supports list, token counting, statistics, tools and reasoning |
| `driverOptions` | Optional settings for the selected driver from the section below |
| `description` | Optional description up to 500 characters |
| `author`, `homepage`, `license` | Optional author, URL and license information; do not themselves cause a network request |

`tokenCounting` accepts `native` or `unsupported`, `usageReporting` - `stream`, `final` or `unknown`. `modelListing`, `toolCalling` and `thinking` are boolean values. The model window is not recognized by its name. An unknown cost is not considered zero.

The profile address and `--base-url` take precedence over `defaultBaseUrl`. Only HTTP(S) without login, password, query and fragment are allowed. Rules `none`, `openai-v1` and `anthropic-root` are described in [address setting](providers.md#address-api).

<a id="driver"></a>
<a id="driveroptions"></a>

<a name="настройки-драйвера"></a>

## Driver settings

For `openai-chat`:

- `includeUsage` — send `stream_options.include_usage`, enabled by default. Repeat without a field is only possible with HTTP 400, which clearly indicates that it is not supported.
- `tokenLimitFallback` - allow one retry from `max_tokens` after a corresponding failure for `max_completion_tokens`. Enabled by default for the declarative driver; OpenAI's official definition turns it off.

For `anthropic-messages`:

- `authMode` - `api-key` by default or `bearer`.
- `adaptiveThinking` - advanced reasoning, disabled by default; enable only for a compatible server.
- `nativeTokenCounting` — use API token counting; the default is `tokenCounting`.

Other settings, including `fetch`, custom `headers`, and JavaScript paths, are not accepted. OpenAI Responses API is not supported. [Technical contract for drivers](architecture/providers.md).

<a name="фото-на-совместимом-шлюзе"></a>

### Photo on a compatible gateway

For OpenAI Chat and Anthropic Messages, ChiselCode checks the metadata of the selected model. If your gateway accepts images but its catalog does not report this capability, list the exact photo-enabled model IDs in `driverOptions.imageInputModels`. Save the remaining driver settings.

```json
{
  "driverOptions": {
    "imageInputModels": ["local-vision-model"]
  }
}
```

[Photo in terminal chat](interactive.md#photos-in-messages).

<a name="глубина-рассуждений-на-шлюзе"></a>

### Depth of reasoning at the gateway

Both drivers accept `driverOptions.reasoningEffort`. In this object, each exact model ID corresponds to the list `levels` and, if known, `defaultLevel`. Add the snippet below to `provider.json` for the example gateway and replace the levels with those it accepts:

```json
{
  "driverOptions": {
    "reasoningEffort": {
      "example-coder": { "levels": ["low", "medium", "high"], "defaultLevel": "medium" }
    }
  }
}
```

In `openai-chat`, `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max` are valid. The driver sends the selected value to `reasoning_effort`. In `anthropic-messages`, the valid values ​​are `low`, `medium`, `high`, `xhigh`, `max`, and the field name is `output_config.effort`. For a compatible Anthropic server, add `"adaptiveThinking": true` to the same `driverOptions` only if it supports `thinking.type: "adaptive"` for the declared model. Save the remaining driver settings, for example `authMode`.

The list of levels must be non-empty and without repetitions. `defaultLevel` must be included in the list. This is the window hint: **Auto** leaves the depth parameter outside the request body. For a model without an advertisement, the window will show the reason, and the request will go away without effort. After changing the file, check the manifest with the `chisel providers validate` command and open [`/effort`](model-picker.md#depth-of-reasoning) in the desired profile.

<a id="diagnostics"></a>
<a id="duplicate-ids"></a>
<a id="безопасность"></a>
<a id="ограничения-v1"></a>
<a id="почему-произвольный-javascript-не-запускается"></a>

<a name="ошибки-и-безопасность"></a>

## Bugs and security

The check reports the code, file path and provider ID. Typical reasons: `manifest_invalid`, `manifest_too_large`, `reserved_id`, `duplicate_id`, `unknown_driver`, `unsupported_schema`, `unsafe_symlink`, `invalid_driver_options`. Raw keys and the contents of JSON are not displayed in diagnostics.

Two user packages with the same ID are both disabled. Built-in IDs cannot be overridden. An incorrect package does not disable built-in services.

Manifest and its folder cannot be symlinks or junctions. Keys, tokens, passwords, and authorization fields are not allowed recursively. Secrets are stored through the profile and keystore. Check the address before entering the key: future requests will be sent to it. The remote HTTP transmits data without TLS.

Reading the directory does not trigger JavaScript, shell, network requests, or npm installation. Custom executable drivers, remote manifests, and automatic file tracking are not implemented. The provider protocol is not a system sandbox.

<a id="profiles"></a>
<a id="models"></a>
<a id="compatibility"></a>

<a name="профили-и-совместимость"></a>

## Profiles and Compatibility

Profiles of one service are independent. Create them via `setup --profile` or “Add connection” in `/settings` → “Connections”; select through “Use connection”, `--profile` or the model selection window. [A Autosave and profile selection](providers.md#manage-connections). The link `apiKeyRef` does not have to match the profile ID.

After deleting manifest, the profile and history remain readable, but new requests to this service are unavailable until it is restored or the connection is changed. [Transfer of old settings](provider-migration.md).

<a id="как-добавить-новый-protocol-driver"></a>

Adding a new protocol to the source code is described in the [provider architecture](architecture/providers.md#add-protocol-driver).
