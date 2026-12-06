<a name="побочные-вопросы-отчёт-о-реализации"></a>

# Side issues: implementation report

[Participant Materials](../README.md) · [User Help](../../side-questions.md) · [Internal API](../../architecture.md#model-queries-and-side-questions)

Stage P1.4. The information and results of implementation checks for release 0.6.19 are stored below.

Implementation base: main `55feb46b29370b2f01c6c863c50b5f2ee23b5b62`, version 0.6.18. The work continued with the published LSP and the automatic configuration of servers. Changes are made directly in main; new branches, worktrees for development and PR were not created. Release v0.6.19 added by separate order of the owner.

<a name="поведение"></a>

## Behavior

`builtin.btw` registers `/btw <вопрос>` through the existing API extension commands. The main operations remain in their queue, `side_query` receives a separate operation and bounded context with a port of the model without `tools`. A regular extension command can also use a lazy port of the model; commands without reference to the model still do not require the API key.

The context, profile, model and address of API are recorded upon submission. Core reads a live Session through a narrow bridge, including an already accepted request before the model's first response; incomplete protocol blocks are not transmitted. Late creation of a private conversation session does not replace the new owner. During a network request, the project lock is not held and the MCP binding or second AgentRuntime is not created.

The floating window belongs to the original conversation: Esc/"Hide" hides the view, F6/"Open" brings it back; Without the F-key, Tab → entry → Enter are available. "Stop Reply" only cancels the side request. Ctrl+C saves the cancellation of the main task and its queue. Draft, cursor position, highlighting, and scrolling belong to the side response view. The main operation's confirmation temporarily receives sole input while the side request continues to operate. The response is not added to main messages, history compression, or context population.

<a name="ограничения-и-сохранение"></a>

## Limitations and preservation

Limits: question - 8 KiB UTF-8, history snapshot - 64 KiB, entire input - 16,000 evaluation tokens, answer - 2048 tokens and 64 KiB, total period - 120 seconds. One active request per conversation and four per application are allowed. Known model limits further reduce the budget. Unknown limits, prices and consumption remain unknown.

SDK replays and backup call are disabled for compatibility. Core makes no more than three HTTP response attempts, only after an explicit 429/5xx before the text; There is no automatic repetition after a text fragment or an unknown outcome. Native `count_tokens` uses the existing limited repeat-free transport SDK. Timeout, manual cancellation, model failure, empty response, missing or duplicate final message, suggested tool, and trimming have separate statuses. Secrets shared between stream fragments are sanitized with limited output delay to observers, UI, and storage.

Session saves `schemaVersion: 3`: optional typed `sideQueries/mainSpend/sideQuerySpend` passes existing migration and validation. The main save under the index lock merges the fresh side fields; a side entry only changes its operation and expense accounting. The old full snapshot of the main task does not erase the answer or expense. Accounting is assigned according to `operationId` and is recalculated from the main total and the register of incidental expenses, and is not added again. Resume marks pending side entries as `interrupted` without opening the window or asking again.

The last 50 completed text entries and all active entries are saved. Compact information about the costs of old operations remains for the grand total and a one-time accounting of recent usage. The full snapshot of the conversation is not duplicated in the side post. The save error clearly states that the answer is currently only available in the current window.

Trusted software-enabled JavaScript runs within the application process; this is not a sandbox. A callback that ignores cancellation cannot be forced to stop via readonly API; core locks the late text and releases the owner upon expiration, and SDK receives abort. The later observed flow only updates the original operation. Subagents, background jobs, UI slots and external SDK are not implemented at this stage.

<a name="проверки"></a>

## Checks

Linux, Bun 1.4.2, Node 24.19.0; package and compiled CLI 0.6.18, then final assemblies 0.6.19:

| Team | Result |
| --- | --- |
| `bun run typecheck` | successfully |
| `bun test` | 1056 successful, 1 existing native OS clipboard pass, 0 errors; 117 files |
| `bun run lint` | successfully |
| `bun run eval --category all` | all 14 reproducible scenarios are successful |
| `bun run build` | successfully; builtin command included in build |
| `bun run compile` and `dist/chisel --version` | successful, 0.6.19 |
| `bun run opentui:compile` / `dist/opentui-spike --smoke` | native OpenTUI and terminal history of 10,000 entries verified |
| `bun tests/fixtures/command-packaging.ts` | installed package and compiled TUI: commands, /btw and LSP settings checked |
| Regular `npm pack` / `npm install` (0.6.19) | --version/doctor, manifest and LSP in the model request, /btw via installed cli.js checked |
| `side-query-cli.ts` with the usual compiled CLI | both drivers, native providers without a key, three real HTTP attempts, authorization/protocol errors, partial response, tools and limit exceeded verified |
| `manifest-cli.ts` / `lsp-cli.ts` with compiled CLI | successfully; real TypeScript and Python servers |

Regressions LSP use external typescript-language-server 6.0.1 / TypeScript 6.0.3 and Pyright 1.1.414, Node 24.19.0. TypeScript from ChiselCode development dependencies is not substituted for the server. The installed package does not include autoloading of test extensions or hidden flags.

Integration of the present TUI holds the main HTTP request at the managed barrier. The side request produces text before the main operation is released, continues to run, and is saved during the write_file commit. Acknowledgment takes precedence over the window, failure returns the side view, and the main agent continues with the tools. Tested single Session creation, two independent threads, empty side request toolbox, total flow without doubling, hide/unhide without network, separate draft, resize and resume. CLI uses both real SDK drivers and local endpoint; no paid model required.

<a name="реальные-кадры"></a>

## Real footage

Frames received by `captureCharFrame()` and `captureSpans()` installed OpenTUI 0.5.12; PNG will rasterize the same terminal cells as RGBA. The original TXT/JSON are kept nearby; No in-browser layouts or image generation were used. The tests check 120x40, 100x30, 80x24, 60x20, 40x12 and 24x8; Obsidian/Paper, ASCII/Unicode; receiving and completing a response, partial error, action focus, draft, hidden window, scroll above new text, and confirmation.

![Parallel side response, 120×40](../../assets/btw/parallel-dark.png)

[Light theme, ASCII](../../assets/btw/completed-paper.png) · [24×8](../../assets/btw/tiny-24x8.png) · [Confirmation](../../assets/btw/approval.png) · [New question](../../assets/btw/draft.png) · [Focus entry with keyboard](../../assets/btw/keyboard-record.png)

Reused Palette/Dialog/Markdown/Scrollbox and clipboard: size up to 76x20, almost full-screen layout on a small terminal, non-scrolling actions, focus marker and statuses in words. Landmarks - [OpenTUI Interaction](https://opentui.com/docs/core-concepts/interaction/), [Layout](https://opentui.com/docs/core-concepts/layout/) and API installed version; library and themes were not updated. Frames are manually reviewed: text and actions do not overlap, reading and keyboard actions are accessible on a small screen, Paper maintains readability. `/help` not returned; hotkeys on the main page are saved.

<a name="воспроизведение-кадров-и-ui-проверок"></a>

## Playing frames and UI checks

```sh
CHISEL_CAPTURE_DIR=/absolute/captures bun tests/fixtures/tui-side-query.ts
CHISEL_CAPTURE_DIR=/absolute/captures bun test tests/unit/opentui-side-query.test.tsx
```

These variables are used only by tests. Packaging check launches the built-in window /btw from the installed package and compiled assembly. Regular CLI tests use the same command manager, without the test loader in the application. The CI matrix preserves Windows/macOS/Linux and regressions of real pinned servers LSP.

Reused OpenTuiDialog/DialogAction/Palette, native textarea, FormattedMessage and TerminalScrollbox. Explicit interception of the keyboard owner before global handlers is supplemented with focus parameters. API OpenTUI 0.5.12 `KeyHandler.emitWithPriority`, `preventDefault/stopPropagation` and `prependListener` are directly tested; debug colors and a separate design system were not transferred. Checks without an external model cover real HTTP attempts with SDK replays disabled, native keyless providers, protocol/authorization errors and partial responses, limits, late flow, shared secrets, simultaneous save merging, and storage of aborted responses.
