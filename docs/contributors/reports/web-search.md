<a name="поиск-web-без-внутренних-квот-реализация-и-проверки"></a>

# Web Search Without Internal Quotas: Implementation and Testing

[Materials for participants](../README.md) · [Web Help](../../web.md) · [Architectural solution](../../architecture/web-search.md)

Date: 2026-10-19. Change of current sources after 0.6.35; A separate release is not published in this task. Before the change, the original `main` is `7eafd07`.

<a name="подтверждённые-причины"></a>

## Confirmed reasons

The provider counted tool calls, and a separate process limiter counted each HTTP exchange in the same task. The limit of 24 HTTP requests included MCP handshake, discovery and redirects. Additionally, there were 120 requests per minute, an interval of 250 ms, and a separate concurrency queue. They have been removed along with the meter cards; Helpers' quotas are also not restored from captured config.

On real public endpoints Exa and Parallel, the request `server/discover` returned HTTP 400, after which SDK successfully executed `initialize`. Fixed hosted search endpoints now use legacy negotiation via SDK immediately. Endpoint transmission, search tool, TLS and network checks remain the same; custom MCP servers are not affected.

Auto previously restarted each search from the failed primary service. Now the last successful backend gets priority in the lifetime provider. If it fails, the remaining allowed services are available again; deny is recalculated before calling. No background replay or endless retry.

<a name="настройки-и-данные"></a>

## Settings and data

The `maxRequestsPerTurn` and `maxConcurrent` fields in the old user/project config are read compatible and removed when saving. Settings are not overwritten when simply read. Checking the actual config store confirms that Brave's secret reference, explicit Ask/Deny, domain list, timeout, and extraneous global field are saved. Other unknown Web fields are rejected.

The general read scheduler, permissions, SSRF/DNS, TLS, cancel socket and cleanup, response sizes/DOM, artifacts and replay sources are saved. External HTTP 429 remain real service failures; Auto uses another allowed backend when available. Free access conditions are determined by Exa/Parallel; unlimited external service is not promised.

<a name="настоящий-публичный-поиск"></a>

## True public search

Linux, Bun 1.4.3, network environment with custom proxy and regular CA check. There is no API search key, registration or own search server. Temporary Home and project are isolated from user data. Launching `--json web test --search 'TypeScript handbook narrowing official documentation'` used the regular ToolExecutor and the standard Auto.

| Delivery | Actual service | Routing | Time per request |
| --- | --- | --- | --- |
| Original CLI | Parallel | Exa → Parallel | 12867 ms |
| Bundle `dist/cli.js` | Exa | Exa | 12913 ms |
| Local tarball installed via npm | Exa | Exa | 11889 ms |
| Compiled CLI | Parallel | Exa → Parallel | 13157 ms |

In all four cases, a non-empty result was obtained with the official `https://www.typescriptlang.org/docs/handbook/2/narrowing.html`, exit 0, without `--allow` and no Web config changes. Time depends on external service and network; these observations are not a guarantee of latency or a measurement of acceleration.

A separate check of both real MCP endpoints returned two results: `initialize` 200, notification 202, `tools/list` and `tools/call` 200. The speculative `server/discover` no longer exists. Before the change, the same endpoints were successfully searched after an extra 400. Service device sources: [Exa MCP](https://exa.ai/docs/reference/exa-mcp), [Parallel Search MCP](https://docs.parallel.ai/integrations/mcp/search-mcp).

<a name="локальные-проверки"></a>

## Local checks

- 171 pass, 0 fail in 13 Web files: Auto, Exa, Parallel, CLI, Fetch/Download, HTTP, settings/security, extraction/compaction and OpenTUI Web. Included are the current MCP fixture, re-selection of a working service, its failure and restoration of another, current deny and cancellation.
- 145 real Fetch through one executor in one move without cache successfully went beyond the previous 24 per move and 120 per minute. Saved quotas `1` did not stop execution; the server confirmed 145 requests. Three simultaneously pending requests went through the read scheduler with the old `maxConcurrent: 1`.
- `bun run test:fast`: 360 pass, 0 fail; `tool-guidance`: 4 pass; `subagents-runtime`: 4 pass. The fast profile was not expanded with network fixtures.
- `bun run typecheck`, `bun run lint`, `bun run build`, compiled CLI assembly and tarball installation completed. Lint completed without errors with existing repository warnings.

<a name="ci-и-диагностика-сбоев"></a>

## CI and fault diagnosis

First source: `1731c8af9d75fe26844fbd9f27ff618f185b7c10`. The production source did not change after this commit; subsequent edits affect only the Windows fixture and the report. This also applies to supplies from the public lookup table.

- [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39202572568) completed successfully.
- [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/39202573903): full Linux source - 1255 pass, 3 skip, 0 fail, 1258 tests in 164 files, 315.35 s. Typecheck, lint, eval and source UI fixtures passed. Native smoke Linux and macOS passed, including installed/compiled; macOS platform set - 310 pass, 3 skip, 0 fail.
- First Windows job: 311 pass, 1 skip, one timeout and associated process terminated error. Unmodified test `production parent delegates two coding tasks through real Git, protocol driver, executor and stores` was stopped at 45 seconds during reapply. The previous successful Windows run of this test was 24.98 s; There was no functional assertion failure before the shutdown. One repetition of only Windows job on the same source was completed according to the rules AGENTS.md; the test, its assertions and timeout did not change. With a single repetition, this test was completed in 36.60 s, platform set - 312 pass, 1 skip, 0 fail. The next step confirmed all the functional assertions of the real NSIS update, but the job failed with error `EPERM` when finally deleting the temporary directory. The reason is localized in the cleanup fixture after the completion of owned processes: a replay of the actual `rm` limited to 12 seconds has been added for `EPERM`/`EBUSY`/`ENOTEMPTY`, with the persistent blocking error persisting. After cleanup, `ENOENT` is checked through `lstat`; A success message is only displayed after deletion. Production updater and its deadlines have not changed.

Intermediate source `7f406be` stopped at lint: explicit throw in finally and cleanup fixture import format. Bugs have been fixed, helper has been removed from finally; intermediate Native run cancelled. Local typecheck and lint were performed again after the fix.

<a name="итоговый-source"></a>

### Final source

`c48c47da360f4fe8b3768a1b9bd1e2f0f715ec07`:

- [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39203997454) passed.
- [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/39203998142): all four jobs are successful. Full Linux source - 1255 pass, 3 skip, 0 fail; 1258 tests in 164 files in 316.69 s. Typecheck, lint, eval and source UI fixtures passed. Native smoke Linux passed.
- Windows: 312 pass, 1 skip, 0 fail in 40 files, 198.93 sec. The real NSIS fixture passed all assertions and deleted temporary data; installed and compiled smoke passed, including Web download with public URL policy, proxy, streaming and SHA-256.
- macOS: first job - 309 pass, 3 skip, 1 fail. The unchanged fixture Settings tried to click `mcp-row-unavailable`, which was missing in this frame; paper script and the previous full macOS run have passed. The only repetition of this separate job on the same source passed: 310 pass, 3 skip, 0 fail in 40 files, 77.31 s; installed/compiled smoke also passed. UI assertions, Settings code and expectations did not change. Other successful jobs were not re-executed.

Checked relative links and anchors of eight modified Markdowns: 139 targets. JSON Native Web example is verified by a real production schema. The public live queries above are tested on Linux; This is not a live check of external services on Windows/macOS. The UI has not changed, there are no new OpenTUI frames.
