<a name="архитектурное-решение--встроенный-браузер"></a>

# Architectural solution - built-in browser

[Architecture](../architecture.md) · [Manual](../browser.md) · [Checks](../contributors/testing.md)

<a name="активация-и-владение"></a>

## Activation and Ownership

`builtin.browser` is registered via Extension Host. The extension contains tool diagrams, command `/browser`, service and `pane/sidebar`. OpenTUI switches the visibility of the panel through the activated extension service and the conversation owner signal. To open the panel, the interface state is enough. Installation, navigation and other actions with live Chromium still go through `ToolExecutor` with guards, preview and live recheck. OpenTUI shows their results, including errors before running the tool, in the panel. `status` and `diagnostics` read the observation cache. Navigation, viewport, interactions and working with a living document require Build and appropriate confirmation.

The Scope of the canonical workspace stores the service. The page state is tied to the ID and signal of the live owner of the conversation. This allows tabs to be saved between queries and cleared when the ChiselCode tab is closed. Headless transmits a signal with a call lifetime. As a result, `resume` raises a new generation only when there is an active call. Closing a Chromium tab and disabling the extension removes its element references. An unconfirmed cleanup blocks the conflicting launch and is marked in the workspace activation directory. Tabs are created in an ephemeral Chromium context with restrictions on the number of owners, tabs, and pending actions.

<a name="поставка"></a>

## Delivery

The basic CLI contains the service code and schema. By explicit action, two attached archives Playwright 1.65.1 and Chrome Headless Shell 159.0.815.4.6 are downloaded. The installer checks them SHA-512 and SHA-256, unpacks them into a temporary directory and renames it under the storage lock. In source, npm and compiled runtime use the same private cache. Playwright is loaded using an absolute path from the cache via Bun. Chromium is installed for Linux x64, and runs using system Bubblewrap and Python 3. To unpack, you need `unzip`.

<a name="исходящие-соединения"></a>

## Outgoing connections

Bubblewrap runs Chromium and local relay in separate Linux user, PID and network namespaces. Chromium has its own sandbox enabled. The profile is ephemeral, the environment is assembled from resolved variables, user directories and ChiselCode tokens are not mounted. Relay listens to the loopback inside the namespace and transfers bytes to a private Unix socket. The host HTTP proxy opens a connection only to the assigned numeric loopback and port, checks the actual peer and configuration before each request. DNS is not used for local assignments. For CONNECT, a strictly limited WebSocket upgrade to the same address is allowed. When access is revoked, previously opened threads are also closed. Service workers, QUIC, external protocols, downloads, file transfers, issuing device permissions and arbitrary JS/CDP tools are excluded from the available script.

Public viewing is closed until a separate check of the DNS policy and the assignment of public IPs to all routes. Headed requires a separate check for secure access to the graphical session. Available verification uses local servers with actual hit measurements.

<a name="снимки"></a>

## Pictures

Playwright masks fields, `[data-private]` elements and additional areas upon request. PNG is written with owner rights, retained for up to 15 minutes, and deleted upon normal owner exit. The text result contains file URI, size and transfer status. The preview has its own cache/renderer limits SDK.

For subscription connections with an explicit user opt-in and declared image support model, there is a separate in-memory port. It transfers one PNG of up to 256 KiB in size separately from the JSON contents of the tool result. The model receives PNG only with the closest matching result. Before sending, the profile, working origin and extension activity are checked again. ChatGPT subscription adapter encodes bytes at the transport edge. History, checkpoints, result logs and SDK hooks of the model receive text. Subscription serialization is checked separately. Public OpenAI Responses API and real vision inference check require separate checks.
