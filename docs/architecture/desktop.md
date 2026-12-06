<a name="общее-ядро-для-терминала-и-desktop"></a>

# Common kernel for terminal and desktop

ChiselCode Desktop is located in [separate repository](https://github.com/TheAsrada/ChiselCodeDesktop). Terminal UI and desktop use the same AgentRuntime, tools, EditingService, PermissionPolicy, providers and storage.

<a name="граница-приложения"></a>

## Application boundary

`src/desktop/server.ts` - project and conversation management adapter. `src/desktop/entry.ts` compiles into standalone `chisel-engine`; the same interface is available via `chisel app-server`. Transport - JSON-RPC 2.0, JSONL via stdin/stdout; network listener does not open. Stdout is for the log only, stderr is not conversation history.

`src/desktop/protocol.ts` does not import runtime, Bun, OpenTUI or Electron. From it and `client.ts` the browser `@chiselcode/desktop-sdk` is assembled. Calls to `initialize` negotiate major protocol and report capabilities, engineVersion, and session format. Unknown method and incompatible major are rejected. Desktop does not import internal classes or mutable Session.

<a name="выполнение-и-владельцы"></a>

## Execution and owners

Application adapter holds one extension host, separate MCP managers for canonical root and the owner of each open conversation. One foreground turn per conversation; different conversations of the same process retain the existing WorkspaceCoordinator. The confirmation is addressed to requestId/sessionId/turnId and goes through the core ApprovalResolver. Cancel clears the pending permission. Restarting the process does not retry queries and tools.

Cross-process execution lease is tied to the canonical Git common directory or the root of a regular project. While one process is performing the task, another receives WORKSPACE_BUSY. One process uses legacy tool locks; linked worktrees conservatively divide tolerance between individual processes. A copy/separate clone has its own border. Lease persists until active helpers and background processes terminate. The lock metadata contains PID, hostname and one-time token; reclaim is only allowed for an owner who is known to be dead. A living or unknown owner is not considered stale by the timer.

Settings and credentials use a shared inter-process storage lock when patching. The sessions still belong to the core ProjectSessionStore, schemaVersion=3; desktop does not have a second implementation of migrations. Supported versions of CLI and desktop must use this tolerance. Old CLI to 0.6.28 do not respect the new execution lease: simultaneous changes to the same folder with them are not supported.

<a name="обновление"></a>

## Update

Desktop is still an experimental concept: updating and releasing CLI does not require it to be synchronized. Work on Desktop and its release are carried out only on a separate express order of the owner in accordance with [AGENTS.md](../../AGENTS.md). For such an order, the [order of joint development and release of](../contributors/desktop-sync.md) has been maintained.

A regular CLI release publishes four installers and an npm package; separate engine binaries, Desktop SDK, skills and manifest are not included in it. To work on the concept, the engine and SDK are assembled from the corresponding sources. A standalone Desktop delivery requires its own consistent set of artifacts and checks; the existing `engine.lock.json` describes such a set, but does not mean that it is available in the current CLI release.

Desktop runs its own embedded kernel, so the globally installed `chisel` cannot silently replace its version. Compatibility of engine, SDK and client is checked via handshake.

Adding runtime capability goes first through core tests, then through protocol/SDK and desktop acceptance. Engine changes with a compatible contract require a new lock, without copying the implementation. Changing the UI or a new typed method also requires a client change. The protocol major changes only when wire compatibility breaks.

<a name="проверка"></a>

## Check

`bun tests/fixtures/desktop-server.ts` checks the real process, SDK, provider, file write, diff, acknowledge, reject, cancel, inter-process tolerance and read history after restart. Pass the compiled binary path as the first argument to check the installation engine. Fixtures use a local scripted model, but production runtime/tools/storage.

Extensions run in the kernel with the same trust model; renderer receives data. This is not an arbitrary JS extension isolation or a new system sandbox. Side /btw and arbitrary UI contributions require a separate graphical implementation. The package directory and actual forms LSP/subagents/background are available through [extension management](extension-settings.md); runtime is not copied to renderer.
