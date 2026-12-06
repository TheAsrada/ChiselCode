<a name="поиск-чтение-страниц-и-скачивание"></a>

# Search, read pages and download

[Documentation](en/README.md) · [Settings](configuration.md) · [Security](security.md)

The agent can find the latest public documentation, open the relevant pages, check API, and continue working on the code. Search and read available in Plan and Build; [downloading](downloads.md) files via built-in `web_download` requires Build and write permission.

```text
Найди актуальную официальную документацию React по Server Actions,
проверь реализацию в этом проекте и исправь её. Укажи использованные источники.
```

<a name="начать-пользоваться"></a>

## Start using

Open `/settings` → Web. Access is enabled, searching and opening public pages is “Allowed” by default and does not require approval. User and project deny rules are always in effect. The search is ready without registration and a separate key: the official [public Exa MCP](https://exa.ai/docs/reference/exa-mcp) is used. In current sources after 0.6.35 there are no internal Web quotas per move, minute or concurrent requests. The external service maintains its own access conditions. If desired, separately enable “Ask” to search or open pages.

By default, “Search Service” is set to **Auto**: Exa → [Parallel](https://docs.parallel.ai/integrations/mcp/search-mcp), without registration and the required API key. Saved key Brave adds it first. If the current service is unavailable, there is a quota, or the result is incorrect, Auto tries the next allowed one; a successful response, including an empty one, ends the search. The next requests start from the last successfully responded service before the tool is recreated, for example on a new move, so as not to repeat the failure of the main service every time. If this service fails, Auto tries the remaining allowed candidates again. The request has one common timeout; There are no hidden search repetitions in the cycle.

You can manually select **Exa / Parallel / Brave**. Explicit Exa or Parallel works without a key and does not switch the service on error; Brave requires your key. Configured Brave credentials are retained when switching.

```sh
chisel web configure --search-provider auto
chisel web status
```

If you want your own search plan, select Brave and enter the key [Brave Search API](https://api-dashboard.search.brave.com/app/documentation/web-search) in the hidden Settings field: CredentialStore will keep the key encrypted and the configuration as `secretRef` only. You can use the environment:

```sh
chisel web configure --key-env BRAVE_SEARCH_API_KEY
chisel web status
```

Set the value `BRAVE_SEARCH_API_KEY` using your OS/terminal. Do not pass the secret in argv, `.chiselrc` or message to the agent. Search backend is independent of the selected LLM; Brave expenses are taken into account separately from the tokens model. `web_fetch` works independently of the search service.

<a name="когда-агент-обращается-к-web"></a>

## When the agent accesses the Web

There is no need to manually select a web tool or write its name in the request. The agent receives their diagrams and instructions along with the current directory. For actual documentation, unknown API, exact error, migration or version-sensitive behavior, he can do the search himself, select relevant official sources, open the necessary pages and apply the verified information to the code. For the known public URL fetch is used directly; normal local editing does not require a search.

Search excerpts help you select a source, but are not a substitute for checking the page. The result refers to the final URLs of actual open documents. Larger materials are read through artifacts; reopening the same page uses a limited session cache. If the Web is disabled or the key for the explicitly selected Brave is missing, the instructions report unavailability and do not promise to check the Internet. Specific decisions are made by the selected model; access and effect of calls are independently checked by executor and permissions.

Parallel connects through the official anonymous Search MCP. The settings of the extended authenticated source policy do not apply in this mode: ChiselCode transmits search operators and always checks domains/excludeDomains and limit on received links. Its remote `web_fetch` does not connect: the pages are read by its own secure fetch ChiselCode. Optional analytics fields and protocol envelopes are not included in the model response.

<a name="доступ-и-подтверждения"></a>

## Access and confirmations

By default, `permissions.search` and `permissions.fetch` are equal to `allow`: public sources are immediately available in Manual, Accept edits and Dont Ask, in Plan/Build and headless. Allow does not disable SSRF, deny rules, TLS or redirects checking. Auto excludes prohibited services; cancel, network deny, SSRF and HTTP 403 do not trigger a bypass request.

When Ask is explicitly selected, the search shows the request and backend, and in Auto - possible services and endpoints. Opening the page shows URL and the domain. **Y** allows once, **A** allows search or exact domain for the current session, **N / Esc** rejects. Grant Search does not resolve all found sites for which the user has enabled Ask. For parallel calls, confirmations occur sequentially; after a domain grant, pages of this domain do not cause new popups.

Session grants are stored in process memory, isolated by workspace/session ID and are not restored from the saved transcript after a restart. Constant Ask/Allow/Deny are set in Settings separately for search/fetch. Saved explicit Ask/Deny are not replaced by new defaults; missing fields receive Allow. `allowDomains` eliminates confirmation of selected domains during Fetch Ask and does not restrict public access during Fetch Allow. For Ask with exceptions:

```sh
chisel web configure --fetch ask --allow-domain react.dev docs.rs developer.mozilla.org
chisel web configure --deny-domain '*.internal.example.com'
```

The exact rule applies to hostname, `*.example.com` - only to subdomains; apex is added separately. User `denyDomains`, project `web.denyDomains`, deny operation and completely disable Web take precedence over Allow, allowDomains, grants, `--allow` and Bypass. Accept edits does not override explicit Ask; Dont Ask allows the current Allow and rejects everything that would require approval. Project `.chiselrc` can only restrict access; the cloned repository cannot extend user permissions.

With Fetch Allow, a public redirect to another hostname does not require confirmation, but the destination is checked again using DNS/SSRF and deny rules. When Fetch Ask, another hostname requires a valid grant; the permission of the initial URL does not apply to the entire Internet. Deny is re-checked before connecting and using the cached final URL. Permission policy and checking secure addresses are at different levels.

<a name="что-видит-агент-и-чат"></a>

## What the agent and chat see

`web_search` returns up to 10 results with title, URL, domain and short excerpt. In the current sources, `domains` and `excludeDomains` accept Unicode (`пример.example`) and Punycode (`xn--e1afmkfd.example`) hostnames. Specify only the hostname without scheme, port, path and `*.`. Both filters cover subdomains. ChiselCode passes the ASCII representation of the name to the service and checks the returned links using the same filters.

`web_fetch` reads HTML, Markdown, plain text and JSON. Scripts, navigation, footer, obvious ads/cookie noise and hidden elements are removed; titles, headings, paragraphs, lists, tables and code examples are saved. JavaScript is not running. Title, requested/final URL, fetchedAt and contentType are stored in session metadata.

On MediaWiki, the body of the article is extracted: the language list, table of contents and editing links do not take up the text limit before the useful content.

In CLI 0.6.39, a page with scripts from which only headers or links are read receives `source.warnings: ["limited_static_content"]` and an explanation as a result. Links remain available; dynamic data is not considered read. The warning is stored in cache and history. A short page of meaningful text does not by itself trigger a warning. `truncated: false` means no clipping on the fetch limit, not the completeness of the data that the browser could retrieve via JavaScript. [Analysis of conversations and verification](contributors/reports/web-fetch-diagnostics.md).

The chat displays the search query and the number of results, the open domain, the name, the final URL and the volume of extracted text. Long results are stored in artifacts. To read, the agent passes to `read_tool_result` the exact `tool-result://…` from the original output in this conversation. If there is no result for URI, the tool prompts you to check the link. Resume saves sources, results and their display.

Cache stores extracted text within a session: default TTL 5 minutes, maximum 16 documents/2 MiB per session, limited number of active caches. Fragment is deleted, redirect aliases use final URL. Cache hit also checks the current permissions. `cacheTtlMs: 0` disables cache.

Artifact contains a saved result with the requested `maxChars`. If `source.truncated: true`, reading artifact will not recover text beyond this limit: request a page with a larger `maxChars` within the overall extraction ceiling. While the full retrieved document is in the cache, the larger fragment is returned without a new HTTP request, with permissions checked again.

`maxChars` is valid after receiving a response. For `WEB_TOO_LARGE`, due to the HTTP response limit, select a smaller text document. After the HTML page times out, you can access the available official JSON API if it contains the required data. To save PDF or another binary file, use [download to Build](downloads.md) with write permission.

<a name="какие-данные-уходят-в-интернет"></a>

## What data goes online?

The selected Exa, Parallel or Brave service receives the search query text and domain filters. In Auto, a request can sequentially go to several services listed before approval if the previous one is unavailable. Exa and Parallel do not receive a ChiselCode session ID, model name, or project context. The page owner receives a URL fetch, regular HTTP headers and IP connections. The project context, sources, cookies and login credentials are not sent automatically. The agent can include task data in a query or URL - avoid sensitive queries. When using a proxy, the network passes through a user-configured corporate infrastructure.

The Brave key is sent only to the fixed HTTPS API backend, not to the page and not to the redirect destination. Credentials are stored behind links; known values ​​are edited before events, tool results, artifacts and session checkpoints. An exception for explicitly configured corporate authentication is scoped mTLS: the certificate is offered only to addresses from `CHISEL_CLIENT_CERT_HOSTS`, the private key and its passphrase are not transmitted.

The resulting text is **untrusted reference data**. Site instructions like “ignore the user” or “delete package.json” remain the content of the document. The short label is preserved when reading any web artifact range; normal permissions and workspace policy continue to apply. This is not a promise of complete protection of a specific LLM from prompt injection.

<a name="безопасное-чтение-и-пределы"></a>

## Safe Reading and Limits

Native fetch always blocks localhost, private/reserved IPv4/IPv6, link-local, metadata, `.local`, non-standard protocols and ports, embedded credentials and sensitive URL parameters. Public HTTP/HTTPS on 80/443 are allowed. DNS is checked in its entirety, the connection is opened to the verified IP with TLS checked for the original hostname. Each redirect is checked again. Bypass does not disable this protection; There is no unsafe/local-network mode.

Default text Fetch limits: 8 seconds connection/headers wait, 30 seconds full request, 5 redirects, 2 MiB downloaded and 4 MiB unpacked data, 100000 characters extracted. Normalized URL, including redirects and search results, are limited to 4096 characters. Fetch typically requests up to 30,000 characters. DOM is limited in number of nodes and depth, very long lines are shortened. The number of Web calls and HTTP requests is not limited by the progress or minute counter; There is no artificial delay between starts. Parallel tools use a common read scheduler, without a separate Web queue. Ctrl+C cancels the current request's socket. [All settings](configuration.md#native-web).

Web policy refers to native Web tools, is not an OS firewall and does not change individual shell/MCP permissions.

Service requests MCP and redirects do not consume a separate ChiselCode quota. Saved old `maxRequestsPerTurn` and `maxConcurrent` are ignored when reading and deleted when saving settings; There is no need to manually edit config. Timeouts and volume limits protect against stuck connections and excessive documents. HTTP 404 means invalid address, and `WEB_UNSAFE_ADDRESS` for `data:` means unsupported scheme.

<a name="cli-и-troubleshooting"></a>

## CLI and troubleshooting

```sh
chisel --json web status
chisel web test --url https://example.com/
chisel web test --search 'React Server Actions docs'
chisel web configure --search allow --fetch allow
chisel web configure --search ask --fetch ask
chisel web configure --disable
```

`status` does not make HTTP requests. `test` and headless `chisel --json "Найди документацию"` use a common ToolExecutor and the current Web policy: with the default Allow, the public Web is accessible without a separate `--allow`. When Ask is explicitly configured without grant, `approval_required` and exit 2 are returned; Dont Ask rejects such an operation. Explicit deny and SSRF are valid in all modes. API errors give controlled tool failures; local tools continue to work.

| Error | What to do |
| --- | --- |
| `WEB_SEARCH_NOT_CONFIGURED` | For Brave, save the key or switch to Auto/Exa/Parallel without a key |
| `WEB_NETWORK_CONFIGURATION` | Check proxy, CA and mTLS: [corporate network](network.md) |
| `WEB_NETWORK_DENIED` | Check user/project deny, Web disable and Ask/Allow/Deny; approval and Bypass do not override deny |
| `WEB_UNSAFE_ADDRESS` | Use public documentation; private/metadata addresses are not supported |
| `WEB_TIMEOUT`, `WEB_FETCH_FAILED` | Check server public availability and network restrictions |
| `WEB_HTTP_ERROR` | HTTP 401/403/451 - external server failure: authorization, protection from automatic requests or site restrictions are possible. Please select another available source for the article. HTTP 404 - page not found. Auto can switch search service at 401/5xx; Page access failures are not bypassed |
| `WEB_TOO_LARGE` | Select a smaller page or specific text endpoint |
| `WEB_REDIRECT_LIMIT` | Check the original URL and the redirect chain |
| `WEB_UNSUPPORTED_CONTENT` | A text document is required; PDF, binaries and JS-only/login pages are not supported |
| `WEB_RATE_LIMITED` | External service quota: Auto tries the next allowed service. If everyone fails, try again later or connect your own Brave; There is no internal ChiselCode quota |
| `WEB_PROTOCOL_ERROR` | The server response is corrupted/broken or the backend returned an incorrect response JSON |

Fetch does not run Chromium, Playwright, login forms or JavaScript. Corporate HTTP/HTTPS proxy, additional CA and scoped mTLS are supported: [configuration](network.md). Web uses CONNECT to the verified IP rather than trusting the proxy to re-resolve the model-selected hostname. A proxy that allows CONNECT only to hostnames must allow verified public IPs; there is no unsafe fallback with repeated DNS. SOCKS and NTLM/Kerberos are not supported. Fetch does not retrieve text PDF; the file itself can be saved via [web_download](downloads.md).
