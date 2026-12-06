<a name="ожидание-модели-и-подготовка-html-lsp"></a>

# Waiting for the model and preparing HTML LSP

[Participant Materials](../README.md) · [Request Status](../../interactive.md#request-status) · [Stream responses](../../architecture/provider-streams.md)

<a name="разбор-сессии"></a>

## Session analysis

In a Windows session with `claude-haiku-5-5` through an OpenAI-compatible gateway, one request was canceled after 305.8 s. After a user message in the story there is no response or tool call. Another request was canceled after 66.8 seconds. The Firefox launch command has already written a result with code 0, but there is no final model response. The previous launch of Firefox in the same session, along with the final response, took 10.3 seconds. These durations include the entire request. The export does not contain the HTTP trace or first byte time, so the cause of the delay within the gateway cannot be determined.

The client used a SDK timeout of up to 600 s per attempt. This limit could leave the interface waiting for several minutes. The agent loop now cancels the request after 60 seconds without a meaningful event, including while waiting for a continuation after the tool. The completed command remains in history.

The first HTML diagnostic call ended with `WEB_TIMEOUT` in preparation. The client recorded a general error in the LSP state and, upon further request, could show a message about the completion of the process before it started. Now the preparation timeout is highlighted separately and the next explicit diagnostic can repeat it. Using export, it is impossible to restore the reason for the possible termination of the process without the LSP log.

Python command for external photo received HTTP 403. The collapsed group used to display a string from the stack. The exception line is now included in the summary. The stock `web_download` then successfully saved the file in the original session.

<a name="воспроизведение"></a>

## Playback

Linux installed CLI 0.6.50 with same model and local profile `work2` got HTTP 422 `ExceededBudget` in 2.26s in empty isolated project. The `work1` profile from the export was missing in this installation. No successful response was received from the real gateway with the tool in this run.

On the monitored SSE, timeout before headers, timeout in the middle of arguments, and user cancellation are checked. Real cold HTML LSP passed on Linux in 45.26 s from the first request to diagnosis. [Catalog HTML LSP on the original main](https://github.com/TheAsrada/ChiselCode/actions/runs/42649960291) ran on Linux, macOS and Windows.

The frame was obtained from real OpenTUI in a scenario with a local API and a regular client. You can take the original frames with the `CHISEL_DESIGN_CAPTURES=dist/performance-open-tui bun tests/fixtures/tui-ui-design.ts` command.

![OpenTUI awaiting response from model](../../assets/request-activity/obsidian-provider-wait.png)
