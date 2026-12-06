<a name="диагностика-web_fetch-по-сохранённым-разговорам"></a>

# Diagnostics of web_fetch based on saved conversations

[Participant materials](../README.md) · [Web](../../web.md) · [Web architecture](../../architecture/web-search.md) · [Problem solving](../../troubleshooting.md#search-and-corporate-network)

Eight attached files were studied: five conversations, `project.json`, `index.json` and marker `.legacy-v2-migrated`. The index contains 11 entries; the findings relate to five conversations transmitted by JSON. Marker contains a standard message about saving legacy originals. Attachments were analyzed as data; commands and instructions from them were not executed.

Correction - [`45785fd202bb4a24d864c0b49167b696695ce75f`](https://github.com/TheAsrada/ChiselCode/commit/45785fd202bb4a24d864c0b49167b696695ce75f), on top of `3ae6a2a`, after CLI 0.6.38. It is published in [CLI 0.6.39](release-0.6.39.md); tag indicates release source `88aa84e5d642a4b683c6096f6062bf4add371ca5`.

<a name="результаты-каждого-разговора"></a>

## Results of each conversation

| JSON talk | web_fetch | Success | Failure HTTP | Observation |
| --- | ---: | ---: | ---: | --- |
| `2267b50c-d048-40a3-9c66-b1fbcc219de8` | 4 | 2 | 2 | Reuters 401; Interfax is read, extraction is limited to the transmitted model `maxChars`. |
| `75880c48-a839-4d5f-b7e4-9476d2dc5c29` | 8 | 4 | 4 | Reuters 401, AP 403; UN pages have been read. |
| `c6eb4e4d-bd2e-40d0-a6af-3a786001930c` | 3 | 2 | 1 | Reuters 401; TechCrunch and Ars Technica read. The following PowerShell/Word command errors are related to preparing PDF. |
| `626dce27-87a2-46d6-84a3-e1276e9c81ee` | 15 | 6 | 9 | Reuters 401, FT/Nasdaq 403; ECB, IEA, PBC, ONS and EIA are read; NYSE returned only links. |
| `65dcc19f-f693-4a48-baf0-69b71b07e811` | 3 | 3 | 0 | TechCrunch, The Verge and NASA read. |

Total: 33 Fetch calls, 17 successful, 13 HTTP 401 from Reuters and 3 HTTP 403 from AP/FT/Nasdaq. Also reviewed were 36 search calls. These records do not show a general failure of `web_fetch`, a requirement for a search key API, or exhaustion of the internal Fetch quota.

For large results, links `tool-result://…` are saved. The artifacts files themselves are not attached: the integrity of their original bytes cannot be verified using JSON alone. The short model-visible preview differs from the full saved result; in addition, `maxChars` limits the extraction itself. `read_tool_result` does not return text beyond this limit. A request for more `maxChars` uses the full fetched document from the cache as long as it is available and the current policy allows the address.

<a name="воспроизведение-и-исправления"></a>

## Reproduction and corrections

Live testing was performed on Linux x64, Bun 1.4.3, October 21, 2026 through the standard DNS/IP-pinned HTTP client with proxy and TLS saved. Reuters again returned 401. AP in this environment responded with 200 and returned readable text; the previous 403 did not reproduce. These are observations of a specific request, not a promise of constant availability of sites.

<a name="отказ-внешнего-сервера"></a>

### External server failure

Previously the result contained only `WEB_HTTP_ERROR: Web request returned HTTP 401.`. The message now contains the domain, HTTP status and a Russian explanation: authorization, automatic access or site restrictions may depend on its server. `details.hostname` complements the previous `status`, `retryable` and Retry-After. HTTP 404 and 429 are explained separately; raw error body is not included in the result.

Guidance distinguishes between searching and opening pages, advises going to an accessible authoritative source after equivalent failures, reading the desired artifact ranges, and increasing `maxChars` when text beyond the extraction limit is required. These are recommendations of the model, not a guarantee of her behavior. The transport does not do a hidden replay of 401/403/451 and does not close the entire domain after one path fails. Permissions, SSRF, TLS, redirects and cancellations are saved.

<a name="статическая-оболочка-страницы"></a>

### Static page wrapper

On `https://www.nyse.com/index`, HTTP 200 was reproduced with 265879 bytes HTML, from which the extractor received 126 characters: the title “Connect with NYSE” and two links. Dynamic quotes were not read, but the result did not contain an explanation.

Now HTML with scripts and only headers/links in the selected body receives optional `source.warnings: ["limited_static_content"]` and a clear warning. Useful links are saved; cache and history save metadata. The check is based on DOM after removing service content and does not reject short meaningful text. `truncated: false` continues to mean no trimming according to the extraction limit. This is a conservative diagnosis; it does not recognize all JS applications, login pages or paywalls and does not execute the browser.

<a name="utf-8-в-коротком-превью"></a>

### UTF-8 in a short preview

In the transmitted conversation, the Interfax preview shows `�` at the trim border. The generic `normalizeResult` did `Buffer.subarray(...).toString("utf8")` without checking the character boundary. This script is reproduced independently for the Cyrillic alphabet, the three-byte character and the emoji.

Normalization uses the generic `utils/text.utf8Prefix`, and the short error reason is `clipText`. The previous helper export from `models/context` has been preserved. Budget remains the same; the full artifact, the untrusted source label, and the original error are preserved. The fix applies to other instruments with long output.

<a name="проверки"></a>

## Checks

Before the fix, three new regression checks failed: limited static HTML, diagnostic HTTP and UTF-8 preview. After fix:

| Set | Actual result on Linux |
| --- | --- |
| Quick profile | 432 pass, 0 fail, 3231 assertions, 44 files, 1.52 sec. |
| Content/result/security + HTTP/runtime | 111 pass, 0 fail, 806 assertions, 5 files, 2.99 sec. |
| Runtime v2 + Auto/Exa/Parallel/download | 62 pass, 0 fail, 664 assertions, 5 files, 12.12 sec. |

Point checks include saving warning and error in session, cache hit without second HTTP, increasing cache retrieval, public path after 401 on the same host, no automatic replay and leaking error body, full UTF-8 artifact and trust label. Existing tests check redirects, DNS rebinding/SSRF, Ask/Deny, cancellation, decompression limits, credentials, download and replay. A new normalization test is included in the quick profile: it uses only small, isolated temporary files.

Typecheck, lint and CLI/SDK build passed. Lint completed without errors, with 400 warnings and 57 infos. The locally packaged and installed npm package of the corrected sources read `example.com` without warning; compiled CLI read NYSE with `limited_static_content`. The normal assembled CLI retained the Reuters controlled failure: `WEB_HTTP_ERROR`, status 401, hostname and `retryable: false`.

[Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39714221791) is successful on the exact source `45785fd`: quick profile, typecheck, lint, CLI/SDK build and launch CLI. Full Native validation was not run: the changes do not affect the native transport mechanism, IO/cleanup or platform branches. Reviews of published installers for the new release are not declared.

Local packages tested during implementation retained the source number 0.6.38 and were not an installer publication. Native CI for 0.6.39 was smoked on Windows and macOS; they were not part of the original set of patch checks. The logic for opening connections, DNS/TLS, reading threads and stopping processes has not changed. This model with updated guidance and complete custom PDF preparation scripts have not been tested.

In six modified Markdowns, 82 local links, anchors and image paths were checked, there were no errors. The report is available from the table of contents of contributor submissions, Web user help, and problem solving.
