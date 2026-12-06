<a name="подписка-chatgpt-как-стандартное-расширение"></a>

# ChatGPT subscription as a standard extension

[Architecture](../architecture.md) · [Providers](providers.md) · [Internal extensions](linked-extensions.md) · [Subscription connection](../providers.md#chatgpt-subscription)

<a name="решение"></a>

## Solution

In current sources, `builtin.chatgpt` is included in the standard composition. The extension owns the input, tokens, Responses adapter, model catalog and limit cache. The agent core receives the usual `ProviderAdapter`; settings use the common `ProviderConnection`. There are no checks for a specific provider ID in runtime and the connection form.

`ChiselExtension.providers` - optional application contributions of the internal linked contract: `definition`, `create(context)`, `connection`. These contributions are registered by `registerExtensionProviders` when building the catalog, before opening the project. `ProviderRegistry` saves source `{type: "extension", extensionId}`, checks driver definitions and conflicts. One application instance is used by the directory, login and workspace UI. Directory creation does not read tokens or make network requests.

This is an addition to the internal contract. External ESM SDK did not receive loading of executable providers: external packages retain the same trust/lifecycle and restrictions. SDK v1 is supplemented only by the projection of the selected model and the visibility of UI snapshots.

<a name="вход-и-профили"></a>

## Login and profiles

Checking ID, profile affiliation and cancellation before logging in is in the settings service; renderer receives a ready-made action without directly importing the config schema. This preserves the independent initialization of the compiled UI.

`ProviderDefinition.auth.type` is optional: absence means the same API key; `subscription` chooses `ProviderConnection`. The contract provides `status(profileId)`, `connect({profileId, signal, challenge})` and `disconnect(profileId)`. Challenge contains address, one-time code and deadline. The UI shows this data, allows you to cancel the wait, and only applies the result of its live operation.

ChatGPT uses device authorization via `auth.openai.com`: receiving a code, bounded polling for up to 15 minutes and exchanging authorization code with a verifier. Access token, refresh token, account ID and expiration date are stored in `CredentialStore` under `subscription:chatgpt:<profileId>`. The config contains provider/profile IDs, name and model. `OPENAI_API_KEY` does not participate in subscription login.

Refresh starts before the request if there is less than a minute left before the access token expires. Separate inter-process profile locking covers re-reading, sharing and writing, maintaining refresh token rotation. Disabling removes that profile's local entry; it does not unsubscribe from OpenAI. The data of the other profile remains independent.

The responses HTTP and SSE pass the service code and `Retry-After` to the common runtime when available. `usage_limit_reached` ends the turn, and `rate_limit_exceeded` allows a replay within the total time limit. [Repeat request](provider-streams.md#decision-to-retry-the-request).

The address API is fixed, redirects are prohibited. Subscription token is not sent to user `baseUrl`. The network uses a common `enterpriseFetch`, proxy and CA application. JSON and SSE frames are limited in size; errors HTTP do not include response bodies with credentials.

<a name="поток-ответов"></a>

## Flow of responses

The adapter requests the directory `/codex/models` from `client_version` of the Codex protocol. The version currently fixed is `0.166.0` regardless of the ChiselCode release number. The directory is linked to the account and skips hidden or damaged entries. No records available returns diagnostic. [Catalogue request in Codex](https://github.com/openai/codex/blob/rust-v0.166.0/codex-rs/codex-api/src/endpoint/models.rs).

The levels for `/effort` are taken from the `supported_reasoning_levels` visible entry of the selected model in the account catalog. If `default_reasoning_level` is included in the list, OpenTUI marks it. The adapter transmits an explicit choice as `reasoning.effort`. If Auto or the directory is unavailable, the field is omitted.

Request `/codex/responses` is sent with `stream: true` and `store: false`. The history is converted into messages, `function_call` and `function_call_output`. `call_id` and namespaced aliases of instruments are preserved. All calls are checked before executable `tool_call` is published.

For [GPT‑6.2 and its aliases](system-prompt.md#solution), the adapter passes the original `request.system` as the first message of `developer` to `input` so that the service can cache this prefix. The `instructions` field is omitted and the story elements follow in their original order. For other subscription models, the system prompt is sent to `instructions`. [Placing instructions in Responses API](https://developers.openai.com/api/docs/guides/latest-model#whats-new) · [Measuring request formats in OpenCode](https://github.com/anomalyco/opencode/pull/64542).

`response.completed` / `response.done` complete the turn only with a confirmed `status: completed`. Abort, incomplete response, invalid arguments, and failure remain errors. `input_tokens` already includes cached tokens. The adapter separately passes `input_tokens_details.cached_tokens` as `cacheReadTokens` when the service returns this counter. Tariff API does not apply to subscription costs.

The `max_output_tokens` parameter is not sent to the Codex backend. The limitations of auxiliary model requests in terms of time and volume are still ensured by their core service. Connecting a subscription does not add the usual OpenAI Responses driver for arbitrary API.

<a name="окно-контекста-модели"></a>

## Model Context Window

`builtin.chatgpt` defines the working window from the model entry in the account directory. The base is the positive `context_window`, and in its absence, `max_context_window` is used. The adapter multiplies the base by `effective_context_window_percent` and rounds down to whole tokens. The default share is 95%. For example, for a base window of 272,000 tokens, the working window is 258,400. [Calculation of the working window in Codex](https://github.com/openai/codex/blob/rust-v0.166.0/codex-rs/protocol/src/openai_models.rs#L522-L532).

From one record we get `ModelInfo` for the directory and `ModelCapabilities` for runtime. They are used by `/model`, the Context panel and query budget calculation. The compression threshold is determined by the ChiselCode settings. If the directory is not available or the entry does not report the window size, the adapter leaves it unknown. The public directory API is not applied to the subscription, even for a matching ID.

<a name="лимиты-в-боковой-панели"></a>

## Limits in the sidebar

The extension registers `context_section` and a separate details view with conversation scope. `UiBinding.read.ownerSummary().modelSelection` only contains `provider`, `profileId`, `model`. Credentials and mutable conversation state are not issued through this port. There is no projection for workspace scope.

The extension's domain subscription receives `/wham/usage` with a period of up to one request per minute per profile; response headers update the available values ​​after generation. Snapshot and page read cache only, no network or filesystem. When the owner changes or the subscription is closed, its background waiting is canceled and the timers are deleted.

Shows remaining percentages and reset time for windows returned by the service. Unknown data is not replaced by the full limit; an update error marks the stored values ​​as out of date. These are the subscription's Codex access limits, not a count of all messages on the ChatGPT site.

`UiSnapshot.visible: false` removes contribution from the general projection, keeping it subscription. If the provider/profile is different or the account is disabled, the subscription block is hidden. Additive capabilities `ui.modelSelection` and `ui.visibility` are available for authors of SDK; API version remains 1.

<a name="проверки-и-кадры"></a>

## Checks and personnel

`chatgpt.test.ts` checks device flow, cancellation, account separation, refresh, endpoint protection, terminal stream and limits. `chatgpt-runtime.test.ts` logs in via local HTTP fixture, encrypts credentials and writes real file via `AgentRuntime`. OpenTUI scripts check input, model selection, profiles, confirmations, sidebar and terminal dimensions.

![Connection profiles](../assets/connections/obsidian-profiles-120x40.png)

![Login using code](../assets/connections/paper-login-120x40.png)

![Remaining limits in the context panel](../assets/connections/obsidian-limits-120x40.png)

[Narrow window 32×10](../assets/connections/obsidian-profiles-32x10.png) · [Window 80×24](../assets/connections/obsidian-profiles-80x24.png). The frames are received by a real OpenTUI renderer; The account data and codes in them are test. Local fixtures do not confirm access for a specific paid subscription to the OpenAI service.
