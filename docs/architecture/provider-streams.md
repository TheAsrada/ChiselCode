<a name="потоковые-ответы-провайдеров"></a>

# Streaming provider responses

[Documentation](../en/README.md) · [Architecture](../architecture.md#provider-architecture) · [Model connection](../providers.md) · [Problem solving](../troubleshooting.md#error-chunkchoices0-or-incorrect-provider-event)

The fix was included in [CLI 0.6.37](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.37). [Verification of release and published files](../contributors/reports/release-0.6.37.md).

<a name="причина-сбоя"></a>

## Cause of failure

`OpenAIProtocolAdapter` received type `ChatCompletionChunk` from SDK and read `chunk.choices[0]` without checking. SDK parses SSE and JSON, but does not check whether the object matches the TypeScript type. A compatible service can send a separate usage without `choices`. Even after a correct response and `finish_reason`, such a packet called `undefined is not an object (evaluating 'chunk.choices[0]')` verbatim and turned the entire request into an error `unknown`.

Minimum stream played through real SDK before fix:

```text
data: {"choices":[{"index":0,"delta":{"content":"Привет"}}]}

data: {"choices":[{"index":0,"delta":{},"finish_reason":"stop"}]}

data: {"usage":{"prompt_tokens":19,"completion_tokens":7}}

data: [DONE]
```

The second reproduced crash is `choice.delta.refusal` on a termination event without `delta`. In the Anthropic driver, similar assumptions existed for `message`, `usage`, `content_block` and `delta`. Checking only for the presence of `choices` did not protect the remaining hits and could have hidden the response of another API.

<a name="граница-протокола"></a>

## Protocol boundary

`src/providers/stream-validation.ts` accepts `unknown` and checks the consumed structure via Zod. Schemes are created once when the module is loaded. SDK remains responsible for HTTP, SSE, UTF-8, cancellation and API errors; The driver is responsible for the form and sequence of events, assembly of text, counters and instruments. `TurnRunner`, history, interface and permissions receive verified driver events.

| Incoming package | Processing |
| --- | --- |
| OpenAI usage with missing/null `choices` | Update counters, continue flow |
| OpenAI `choices: []`, including `usage: null` | Service package, without accessing array element |
| OpenAI `finish_reason` without/null `delta` | Empty terminal delta; save accumulated text and tools |
| JSON heartbeat `{ "type": "ping" }` or `{ "type": "heartbeat" }` | Continue without changing the answer; additional content fields are not ignored |
| Partial usage | Complete previous numeric counters; do not reset missing fields |
| Anthropic `message_delta` without usage | Save previous usage and accept stop reason |
| Additional metadata fields | Maintain compatibility; don't project them to core |
| Unknown Anthropic block/delta types | Leave opaque; do not convert to text or tool call |
| Invalid types of `choices`, `delta`, text, arguments or counters | Error `transport` before response completed |
| Content event of another API without expected structure | Compatibility error; don't miss it like heartbeat |

The structure diagnostic contains the protocol name and the path to the field. The original response values ​​are not substituted into it. The invalid JSON is also normalized to `transport`. API errors preserve the message and the existing service classification; form validation does not declare them a successful response and does not create additional requests.

<a name="завершение-и-инструменты"></a>

## Completion and Tools

The driver collects tool calls in a temporary state. It issues them only after the end of the stream, checking the terminal marker, names/IDs and the full JSON arguments. Damage to any subsequent event cancels the entire pending response; the previously prepared fragment does not reach the scheduler.

OpenAI requires `finish_reason`; `[DONE]` by itself does not replace it. After finish, service usage/heartbeat is allowed, but new text, reasoning, refusal and tool fragments are rejected. Anthropic requires `message_start` and `message_stop`, prohibits re-start, data after terminal and delta for an unknown or explicitly closed block. These checks apply to regular agent and extension requests.

After the iteration completes, AbortSignal is re-checked: SDK can end the iterator on abort without throwing an exception. This situation remains `cancelled`; it does not become a successful response or a missing marker error. The last correct usage is retained even if the request fails.

In the agent loop, `TurnRunner` limits the wait for each content event to 60 seconds, including the wait for headers and the first fragment. Text, reasoning and the arrival of tool arguments give progress. Heartbeat and empty deltas do not reset the limit. When the timeout occurs, the client cancels the flow and reports whether the response has started. The successful tool from the previous step remains in the saved history. Partial arguments are not passed to interface events, and execution still requires a complete response. The timer does not run during confirmations, local instruments, and context preparation.

<a name="решение-о-повторе-запроса"></a>

## Decision to retry the request

`retryProviderStream` applies a single budget of three physical attempts to the agent request. SDK receives `maxRetries: 0`. Compatibility replays of OpenAI-compatible gateways reserve an attempt from the same budget. Summary requests use the same mechanism with a total duration of 60 seconds. For agent requests, the total time limit is ten minutes, including waiting for a response and pause. In the absence of `Retry-After`, the first pause is 500 ms, the second is 1 s. If it is no longer possible to wait until the deadline specified by the server, runtime terminates the request with `timeout` and stores the available failure source code.

The drivers transmit the normalized `code`, `retryable`, HTTP `status`, `upstreamCode` and `retryAfterMs` when the service reports them. HTTP 408, 5xx, temporary rate limit, network break and timeout can be repeated. Login errors, quota exhaustion, cancellation, and invalid flow structure terminate the request. For ChatGPT HTTP 429 without a code is interpreted as a subscription limit. Explicit `rate_limit_exceeded` allows replay, and `usage_limit_reached` completes the move.

Runtime retransmits one prepared `ProviderRequest`, including the results of the tools and their images, if any. Attempts publish the progress of reflection and preparation of the instrument. Completing consumers receive the content after the attempt is completed. OpenTUI shows the text during the stream and clears the draft by `provider_response_recovery` before replaying. The assistant panel also removes the text of the aborted attempt before retrying. Only the completed response is included in the model history. `provider_request_retrying` transmits the pause time and available usage of the failed attempt. Cancellation interrupts the wait via the same `AbortSignal`.

<a name="исходящие-запросы-и-непрозрачные-http-ошибки"></a>

## Outgoing requests and opaque HTTP errors

In the current sources, `openai-chat` does not send empty `tools` and `tool_calls`: the strict Chat Completions endpoint can reject an empty array. The assistant message without tools is transmitted with text only. In a mixed user message, the results of the tools are serialized before the user text, so that no other role appears between calls to the assistant and all corresponding `role: tool`. The original history and errors of the tools are preserved.

HTTP 400 with body only `data: [DONE]` is recognized separately in diagnostics. It remains `bad_request` with status 400; SDK does not pass such a body to a successful SSE parser. The client does not know the hidden reason for the failure and does not guess the parameters for retry. Compatible replays for `stream_options` or token limit still require the corresponding parameter to be specified in the error. `[DONE]` in a HTTP error and the absence of `finish_reason` in a successful HTTP flow are different failures.

These changes were included in [CLI 0.6.40](../contributors/reports/release-0.6.40.md). [Talk parsing](../contributors/reports/provider-client-diagnostics.md) contains replay of client errors and gateway inference limitations.

<a name="проверки"></a>

## Checks

In the current sources, the matrix in `tests/unit/provider-stream-events.test.ts` and `tests/unit/chatgpt.test.ts` checks for transient failures, input and quota on HTTP and SSE for all three drivers. `tests/integration/chatgpt-runtime.test.ts` passes the login by code and file through the local HTTP subscription endpoint. `tests/unit/provider-tool-recovery.test.ts` tests the same scenario through OpenAI SDK and local endpoint, cancel during pause, exhaustion of attempts, failure by deadline and total budget with retry compatibility. `tests/fixtures/tui-interrupt.ts` tests on real OpenTUI cancellation during live stream and draft replacement after temporary failure.

`tests/unit/provider-stream-events.test.ts` uses real OpenAI/Anthropic SDK with SSE Response broken into seven-byte chunks, including UTF-8. Both initial failures, service packets, damaged subfields, tool fragments, partial usage, unknown metadata, API errors, JSON, terminal and cancellation on EOF are checked. The file is included in the fast profile without servers and child processes.

There, a strict test endpoint rejects empty arrays and out of order tool results. `tests/unit/provider-tool-recovery.test.ts` additionally executes the present loop runtime → OpenAI SDK → `write_file` → HTTP 400 → continuation: the file is saved, the completed tool is not run again. The actual Git checkouts of the subfolder and repository without commits are in `tests/unit/tools.test.ts` and are not added to the quick profile.

`tests/fixtures/manifest-cli.ts` uses the real local HTTP endpoint and the regular CLI. A successful script goes through heartbeat, finish without delta and usage without choices before executing the standard tool and saving the checkpoint. `--malformed-stream` confirms one HTTP attempt, no completed tools and saved reason `transport`. Fixture is used for source, installed npm package and compiled CLI; its source assertions are in `tests/integration/extension-tools-cli.test.ts`.

```bash
bun test tests/unit/provider-stream-events.test.ts tests/integration/extension-tools-cli.test.ts
bun tests/fixtures/manifest-cli.ts bun dist/cli.js
bun tests/fixtures/manifest-cli.ts bun dist/cli.js --malformed-stream
```

Locally on Linux, Bun 1.4.3: fast profile - 415 pass in 41 files, no errors; 111 runtime/protocol/recovery checks in five files and 34 compatibility checks, HTTP and side issues in six files also passed. Typecheck, lint and CLI/SDK build are successful; existing lint warnings were not disabled. Both fixture scripts passed in source CLI, installed local npm package and compiled CLI. The numbers of different sets do not add up: their coverage overlaps.

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39358289282) took place on the exact source `17fc326f91c8b29451fce728c7cf21c70ebbf363`: 415 pass, typecheck, lint, CLI/SDK build and launch of the assembled CLI under Bun 1.4.2. Before the fix, two regression tests reproduced bugs `chunk.choices[0]` and `choice.delta.refusal` verbatim; after the correction they went away.

When preparing the fix, Linux was checked separately. Native validation checks for the release and publication results are shown in the [report CLI 0.6.37](../contributors/reports/release-0.6.37.md). The change does not require updating the session schema, user settings or SDK extensions.
