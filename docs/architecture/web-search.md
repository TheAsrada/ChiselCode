<a name="web-без-внутренних-квот"></a>

# Web without internal quotas

[Documentation](../en/README.md) · [Architecture](../architecture.md#native-web) · [User Help](../web.md) · [Tests](../contributors/reports/web-search.md)

Status: accepted, current sources after 0.6.35.

<a name="причина-и-решение"></a>

## Reason and solution

Previously, the Web counted tool calls and HTTP requests using two independent counters. The limit of 24 requests per turn also included MCP handshake, discovery and redirects. Several searches could exhaust the budget before completing the task. The general limiter added a limit of 120 HTTP requests per minute, a delay between starts and a separate parallel queue.

These mechanisms have been removed from provider and HTTP transport, including process maps and waiting for limiter tokens. Web uses a generic tool scheduler; connections are limited by the lifetime of the request and are canceled via AbortSignal. The old `maxRequestsPerTurn` and `maxConcurrent` are deleted by preprocess migration when reading user/project config and are not written back. The remaining fields undergo the same strict validation; permissions, credentials and unknown global settings are preserved.

<a name="поиск-из-коробки"></a>

## Search out of the box

Standard Auto uses fixed official services Exa and Parallel without registration; the configured Brave key adds it first. An empty successful response ends the search. If a service error occurs, the router can contact the next allowed candidate, no more than once for each and within the total timeout. The last successfully responding backend gets priority before the provider is recreated. If he refuses, the remaining candidates are available again. This is not a permanent blacklist or a repeat of an unsuccessful timer operation.

Eligibility is recalculated based on the issued executor capability. Changing the priority does not issue new permissions: deny, SSRF, HTTP 403 and cancel stop execution. Routing and actual provider are preserved as a result. The explicit choice of service remains explicit: Auto is not included instead of the custom Brave/Exa/Parallel and does not replace Ask/Deny.

Fixed public endpoints use the supported `initialize` through the official SDK in legacy negotiation mode. The speculative `server/discover`, to which both services responded with HTTP 400, is no longer sent. The general manager of custom MCP servers maintains its own protocol negotiation. Search client still closes after calling; the protocol and service responses do not become tools of the model.

<a name="сохранённые-границы"></a>

## Saved boundaries

External service quotas are determined by its owner. Auto switches the allowed service if there is a corresponding failure, but does not guarantee unlimited external access. No IP rotation, key rotation, or access failure bypass.

Saved TLS, public DNS/IP, checking each redirect, scoped credentials, permissions, final connection/request deadlines and response size limits/DOM. These checks protect reading and cleanup; They do not count the number of requests per turn. Large output and sources are preserved by the same artifacts and history mechanism.

<a name="чтение-страниц-и-диагностика--0639"></a>

## Page reading and diagnostics - 0.6.39

`SafeWebHttpClient` retains the previous HTTP error codes, `retryable` and Retry-After, adding a hostname and a clear explanation of the failure. Raw error body is not included in the message. Fetch does not automatically retry 401/403/451, does not change credentials or transport, and does not block the entire hostname after one path fails: another public page of the same site remains accessible.

Extractor distinguishes between size limitation and static content limitation. After removing scripts/navigation, it checks for text outside of headings and links. If the original HTML contains scripts, and only headers or links remain in the selected body, optional `WebDocument.warnings` gets `limited_static_content`. Short content pages are not rejected. The Provider stores the warning in the source metadata, cache and durable result and adds an explanation before the text. This is a conservative diagnostic and does not recognize any JS page or paywall.

The overall result normalization uses `utf8Prefix` from `utils/text`, and the short cause error shortcut uses `clipText`; byte/token budgets do not cut the code point. The previous helper export from `models/context` has been retained. Raw result, trust metadata and `read_tool_result` are not changed. [Reproduction and testing](../contributors/reports/web-fetch-diagnostics.md).

<a name="рассмотренные-варианты"></a>

## Options considered

Increasing the limit would leave the same refusal after more requests and ambiguity between the two counters. Disabling all protections along with quotas would open up a private network and unlimited data downloads. Custom scraping of search pages would add a dependency on HTML, CAPTCHA and custom cookies. Selected removal of internal quotas and official public API with verifiable failover.
