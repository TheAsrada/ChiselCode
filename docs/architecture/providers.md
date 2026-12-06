<a name="контракты-провайдеров-и-протоколов"></a>

# Provider and protocol contracts

[Architecture map](../architecture.md) · [Service connection](../providers.md) · [Stream responses](provider-streams.md) · [Migration history](../contributors/reports/provider-migration.md)

Provider != Protocol != User Configuration.

**Provider Profile → Provider Definition → Protocol Driver → Provider Adapter → AgentLoop/AgentRuntime**. AgentLoop is the old compatibility API over runtime v2, and not a separate provider factory.

```mermaid
flowchart TD
  Builtins[Built-in Definitions] --> Catalog[Provider Catalog]
  Extensions[Linked extension providers] --> Catalog
  Manifests[Home/providers/*/provider.json] --> Discovery[Declarative Discovery]
  Discovery --> Catalog
  Catalog --> Registry[ProviderRegistry]
  Profile[Config v2 Provider Profile] --> Resolver[Runtime Resolver]
  Registry --> Resolver
  Resolver --> Credentials[CredentialStore]
  Resolver --> Drivers[DriverRegistry]
  Drivers --> Driver[ProviderDriver]
  Driver --> Adapter[ProviderAdapter]
  Adapter --> Runtime[AgentRuntime / AgentLoop compatibility]
```

| Concept | Responsibility |
| --- | --- |
| ProviderDefinition | Service metadata without secret: ID, label, driverId, auth env names, endpoint policy/default, model, capabilities, driverOptions, optional exact-model pricing |
| Protocol Driver | Wire protocol, SDK, streaming/tools translation, usage/cache normalization and typed errors; driverOptions validation |
| ProviderProfile | Single account settings: providerId, apiKeyRef, label, baseUrl, defaultModel |
| ProviderAdapter | Runtime object of the selected definition/profile/credential; providerId and required streamChat, optional methods |
| ProviderRegistry | Definitions and source, duplicate/driver validation, lookup/list/search; does not scan filesystem |
| DriverRegistry | Implementations by public driverId; one driver serves many definitions |
| Provider Catalog | Built-ins + linked extension contributions + custom discovery, diagnostics and rejection of conflicting custom IDs |

For the `auth.type: "subscription"` subscription, the resolver passes `profileId` to the extension factory and does not read the API key. Login and local status are provided by `ProviderConnection`; the form of settings does not depend on the service ID. [Solution and contract ChatGPT](chatgpt.md).

Resolver: profile lookup (selectProfile) → definition → transient/env/store credential → endpoint normalization → driver → adapter. The App does not import SDK, env vars or specific constructors. Definition endpoint/default model - source of truth; the global model of another provider does not apply.

Drivers normalize `TokenUsage.inputTokens` before taking into account flow. Anthropic Messages summarizes `input_tokens`, `cache_read_input_tokens` and `cache_creation_input_tokens`. OpenAI Chat Completions and ChatGPT subscription pass full input to `prompt_tokens` and `input_tokens` respectively. `cacheReadTokens` and `cacheCreationTokens` detail the full entry. Missing counters remain optional and the passed zero is retained. `contextInputTokens` remains a compatible field for measured input size in context. Core summarizes tokens without defining semantics based on the current provider ID. ProviderError expanded generic status/retryable categories; context_overflow/cancelled/transport/refusal are retained for the existing Core Runtime v2. CostEstimate has optional USD, unknown pricing is not free.

The SSE data is checked at the driver boundary in `providers/stream-validation.ts`: the SDK type does not validate the structure of the JSON compatible service. Schemas check consumed fields before accumulating text, usage and tool calls; additional metadata is allowed. Core receives the same `StreamEvent`. [Streaming event contract and error handling](provider-streams.md).

<a name="инварианты-provider-слоя"></a>

## Provider Layer Invariants

- AgentLoop/AgentRuntime only knows ProviderAdapter, ProviderRequest and StreamEvent; not Registry/Definition/Profile storage or SDK.
- UI/CLI receives the directory via ProviderRegistry; There is no private provider validation or separate label/default/env directory.
- Network SDK and wire semantics are found in drivers or in the linked provider extension implementation.
- Persistent config/session identities - open strings, providerId/profileId; Session is read without provider installed.
- One driver serves many definitions; the new definition on the existing protocol does not change the generic layers.
- Profile owns user config, CredentialStore - secrets, Definition - metadata.

## Manifest trust boundary

Discovery reads only immediate directories/provider.json, limits size to 256 KiB, rejects symlinks/junctions, namespaces/collisions/unknown drivers/invalid options/secret fields. Folder and manifest ID are independent, ID is not filesystem path. Broken package does not break built-ins. Discovery reads packages linearly; The registry list is ordered deterministically. No credential lookup, SDK client creation, network or JS execution at startup.

Executable custom drivers are not implemented: file exists != trusted code. Future support will require digest/trust approval and typed worker IPC; child process itself is not a sandbox. Today protocol drivers are only bundled source.

<a name="persistence-и-compatibility"></a>

## Persistence and compatibility

Config v2 migrates v1 in memory and makes config.v1.backup.json on the first real save. Session v3 migrates v2 only when reading/saving a single file; index v2 - rebuildable cache. Credentials do not migrate. [Migration notes](../provider-migration.md) describe records, backups and the old CLI.

Deprecated constructors in providers/openai.ts, anthropic.ts, agentrouter.ts and URL helpers remain thin wrappers for the old API. ProviderKind/Schema - deprecated open-string aliases, not enum. Non-enumerable legacy config accessors and session.provider are not saved to disk. Runtime uses new contracts; removing wrappers is not required to add providers.

<a name="драйверы-и-agentrouter"></a>

## Drivers and AgentRouter

Custom connection parameters are listed in the [providers' manual](../providers.md#built-in-services). Inside runtime, built-in definitions are associated with protocols like this:

| Provider ID | Protocol Driver |
| --- | --- |
| `anthropic` | `anthropic-messages` |
| `anthropic-compatible` | `anthropic-messages` |
| `openai` | `openai-chat` |
| `openai-compatible` | `openai-chat` |
| `agentrouter` | `openai-chat` |

`openai-chat` uses Chat Completions, streaming, ordered tool calls and reasoning deltas. OpenAI Responses API is not implemented. includeUsage enables stream_options.include_usage by default to get actual input usage from compatible gateways as well. If the server rejects this particular parameter with 400, the driver repeats the request without it and uses the evaluation. tokenLimitFallback allows one repeat at 400 o max_completion_tokens with max_tokens; official OpenAI turns it off, gateways turns it on. In agent runtime, these retries are included in the [total attempt limit](provider-streams.md#decision-to-retry-the-request). AgentRouter - definition on top of the generic OpenAI driver, without its own wire adapter.

`anthropic-messages` uses Messages API, tool translation, streaming and optional native token count. authMode=api-key uses x-api-key; bearer - Authorization. adaptiveThinking and nativeTokenCounting are explicitly set by options/capabilities. Compatible gateways do not automatically receive adaptive thinking.

Starting from CLI 0.6.37, both drivers check the structure of incoming events. OpenAI usage without `choices`, empty `choices` and trailing `finish_reason` without `delta` are processed without failure; partial usage complements the counters already received. Damaged data is returned `transport` with the name of the protocol and the problem field. Tools for such an answer are not executed. Real API errors save the reason for the service. [Formats, compatibility limits and checks](provider-streams.md).

In the current source code, OpenAI untooled queries do not contain `tools`, and assistant text messages do not contain `tool_calls`. If the message contains both tool results and user text, all `role: tool`s are transmitted first, then the text. Tool error contents are retained. Response HTTP 400 with body only `data: [DONE]` remains `bad_request`: the gateway rejected the request without explanation. The client communicates this explicitly and does not repeat the request with arbitrarily changed parameters. The change was included in [CLI 0.6.40](../contributors/reports/release-0.6.40.md); [conversation analysis](../contributors/reports/provider-client-diagnostics.md) separates confirmed client errors from unknown cause of gateway failure.

<a name="возможности-и-проверка-соединения"></a>

## Features and connection testing

Definition.capabilities: modelListing, tokenCounting(native/unsupported), usageReporting(stream/final/unknown), toolCalling, thinking. All built-ins list models and support tool calling; Anthropic-compatible does not state thinking. Native token counting - from official Anthropic; the rest are unsupported. Usage Anthropic - final, OpenAI-compatible - stream. Model capabilities are reported by known contextWindow/maxInputTokens/maxOutputTokens. API metadata takes precedence over [built-in catalog](../../src/providers/model-limits.json) from models.dev and manufacturers documentation; the unknown window is not invented. Fallback uses OpenAI, Anthropic, DeepSeek, Google, xAI, Z.ai exact IDs and Fireworks documented short IDs. Private deployment suffixes are not discarded. The catalog update does not add new protocol drivers. The deployment parameters behind the gateway may differ from the published limits of the original model.

The ChatGPT subscription uses the [work window from the Codex directory of the selected account](chatgpt.md#model-context-window).

Health: checkConnection → listModels → unsupported. The latter does not mean failure. modelListing=false allows manual selection of a model without /models. “Check connection” does not guarantee tool compatibility or successful generation; check with a short query. `chisel doctor` checks local configuration without API queries.

<a name="глубина-рассуждений"></a>

### Depth of reasoning

`ProviderAdapter.getCapabilities(model)` returns `ModelCapabilities.reasoningEffort` for the exact model and effective connection address. ChatGPT takes the levels from `supported_reasoning_levels` and the default value from the `default_reasoning_level` account directory. Anthropic uses `capabilities.effort` from Models API for the official address. OpenAI Chat Completions relies on accurate IDs with verified levels. Compatible gateways describe them through the validated `driverOptions.reasoningEffort`.

The drivers convert `ProviderRequest.reasoningEffort` to `reasoning.effort` for ChatGPT, `reasoning_effort` for Chat Completions, and `output_config.effort` for Messages. With Auto there are no fields. The API field names remain in the adapters, and the [snapshot and selection checking of](model-selection.md#depth-of-reasoning) are performed by the kernel regardless of the protocol.

<a name="добавить-встроенный-сервис"></a>

## Add a built-in service

For a built-in service on an existing protocol: create a ProviderDefinition in definitions/, register in definitions/index.ts, add contract/runtime test and update this help. Label, env vars, endpoint, default model, capabilities and options belong to the definition. Do not change run-prompt, core, UI, config/session schemas or CLI validation. For a custom service, [provider.json](../custom-providers.md) is enough, without rebuild.

<a name="добавить-протокольный-драйвер"></a>

## Add protocol driver

Implement ProviderDriver(id, optional validateDefinition, create(context)) in drivers/, register in createDriverRegistry, add conformance tests and documentation. Adapter must have providerId and streamChat(request); listModels/countTokens/checkConnection/getCapabilities optional. Driver owns SDK, request/response translation, cancellation and error normalization; does not store user config. Check text, multiple tools, malformed arguments, termination, refusal, usage, limits, abort and errors. After registration, the driver is also available to user manifests. Home/providers does not load executable drivers.

<a name="стоимость"></a>

## Cost

CostEstimate contains optional usd and source(provider/estimated/unknown). Unknown pricing does not count as $0. The approximate rates of the old 0.6.0 are saved only for the exact official Anthropic claude-opus-5 (5/25 USD per million input/output) and claude-sonnet-5 (2/10); This is estimated, not billing API. Unknown models and other providers show unknown. These estimates do not take into account all cache discounts and rate changes.

Legacy totalCost stores a known subtotal for compatibility. When the price of at least part of the requests is unknown, UI/JSON/evals do not issue subtotal for the full total. Old non-zero totals remain estimated; legacy zero does not become proof of a free request.
