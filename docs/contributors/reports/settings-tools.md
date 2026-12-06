<a name="разделы-mcp-и-навыков-в-settings"></a>

# MCP and skills sections in Settings

[Materials for participants](../README.md) · [User: MCP](../../mcp.md) · [Skills](../../skills.md) · [Architectural solution](../../architecture/settings-tools.md)

The implementation refers to Unreleased after 0.6.33. The general Settings shell, its size, search and navigation are preserved. MCP and skills open in the selected section area; commands `/mcp` and `/skills` save independent windows. The remaining sections are checked for the absence of such a transition.

<a name="основания-интерфейса"></a>

## Interface bases

The official OpenTUI materials have been studied: [focus control and mouse events](https://opentui.com/docs/core-concepts/interaction/), [Scrollbox](https://opentui.com/docs/components/scrollbox/), [Tab Select](https://opentui.com/docs/components/tab-select/) and [React API](https://opentui.com/docs/api/react/). The project includes OpenTUI 0.5.12; applied props are checked against installed types, and interactions are checked by runtime-fixture. Searching in Settings should not compete with entering secrets in a hidden panel.

The official [settings page of VS Code](https://code.visualstudio.com/docs/configure/settings) and its [frame of settings groups](https://code.visualstudio.com/assets/docs/configure/settings/settings-groups.png) were used as a reference for the sections: the selected section saves the context, related actions and explanations are nearby. For a single command call, the behavior [OpenCode TUI](https://opencode.ai/docs/tui/) is mapped. These references are used for the content of the sections; The common ChiselCode shell was retained at the request of the owner.

<a name="кадры-opentui"></a>

## OpenTUI frames

The footage was taken from a real `runOpenTuiAgent` with a native renderer. MCP in fixture - local Streamable HTTP server with real handshake, tools directory and writing rules in isolated config. To demonstrate the error, a separate endpoint responds with HTTP 418. There is no user data and external model in the script.

| Scenario | Obsidian | Paper |
| --- | --- | --- |
| Servers in Settings | [Frame](../../assets/settings-tools/obsidian-mcp-list.png) | [Frame](../../assets/settings-tools/paper-mcp-list.png) |
| Connected MCP | [Frame](../../assets/settings-tools/obsidian-mcp-connected.png) | [Frame](../../assets/settings-tools/paper-mcp-connected.png) |
| Connection error | [Frame](../../assets/settings-tools/obsidian-mcp-error.png) | [Frame](../../assets/settings-tools/paper-mcp-error.png) |
| Skills Library | [Frame](../../assets/settings-tools/obsidian-skills-library.png) | [Frame](../../assets/settings-tools/paper-skills-library.png) |
| Consolidation | [Frame](../../assets/settings-tools/obsidian-skills-pins.png) | [Frame](../../assets/settings-tools/paper-skills-pins.png) |
| Instructions and source | [Frame](../../assets/settings-tools/obsidian-skills-instructions.png) | [Frame](../../assets/settings-tools/paper-skills-instructions.png) |
| Saved MCP-draft | [Frame](../../assets/settings-tools/obsidian-mcp-draft-restored.png) | [Frame](../../assets/settings-tools/paper-mcp-draft-restored.png) |
| 80×24 | [Frame](../../assets/settings-tools/obsidian-skills-80x24.png) | [Frame](../../assets/settings-tools/paper-skills-80x24.png) |
| 40×16 | [Frame](../../assets/settings-tools/obsidian-skills-40x16.png) | [Frame](../../assets/settings-tools/paper-skills-40x16.png) |
| 24×8 | [Frame](../../assets/settings-tools/obsidian-skills-24x8.png) | [Frame](../../assets/settings-tools/paper-skills-24x8.png) |

`.txt` and `.json` with symbols and renderer colors are saved nearby. At 24x8, the compact list and keyboard actions remain; Detailed control is more convenient with larger size.

<a name="проверки"></a>

## Checks

`tests/integration/settings-tools-runtime.test.ts` runs a production script in two themes: one shell for all sections, real MCP handshake, connection error, individual permission entry, token mask, global search, pinning, instructions, resize, save form on transition, protect unsaved changes, return draft and separate command dialogs. Browsing does not call MCP tools.

`settings-shell.test.tsx` additionally checks the cancellation of the deferred skill selection after “Stay” and the prohibition of recording in the replaced generation conversation. The previous full MCP and skills tests maintain standalone coverage of windows and resolutions.

Locally on Linux we passed a quick profile (356 tests), 54 Settings/MCP/skills and production-fixture checks in two themes, 7 shell and conversation security checks, TypeScript, lint and CLI/SDK build. After clarifying the saving of credentials, we re-passed all 26 MCP/skill tests. Lint completed without errors, with existing warnings/info. Compiled smoke successfully connected the real MCP, read the bundled skills and returned the draft.

The first compiled run of fixture revealed a conflict in the Zod initialization order when statically combining the server SDK with the client runtime. Fixture loads its test server SDK dynamically after the application is initialized; production CLI does not import this dev SDK. The check is saved in CI. The tiny background fix is ​​also verified by previous cursor and draft assertions: changing the transparency does not change the structure of the native inputs.

The first native run [38915223491](https://github.com/TheAsrada/ChiselCode/actions/runs/38915223491) on `1ac8978` ended with a successful Linux source (1237 passed, 3 skipped; 1240 tests in 162 files), Linux smoke and macOS smoke (246 passed, 3 skipped; 249 tests in 33 files). Windows found two failures: `EPERM` when atomically replacing config during parallel reading, and a timeout of an existing shell test with `EBUSY` during cleanup. First crash fixed by general limited atomic replace for config/MCP/session; reading from disk and checking the saved rule in the fixture are saved. Shell test, its deadline and assertions are not changed; In the final run, the entire file ran on Windows, the script itself took 1.56 seconds. The original timeout was not reproduced in this run. Locally, after the fix, 20 tests were passed: atomic storage, MCP storage and provider config.

Final source: `ec0eada7e84d5278fa61585f717e6ca60373209c`. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/38916337889) and all four jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/38916348393) completed successfully.

| Check | Actual result |
| --- | --- |
| Full source Linux | 1237 passed, 3 skipped, 0 failed; 1240 tests in 162 files |
| macOS ARM64: platform/UI/storage | 246 passed, 3 skipped, 0 failed; 249 tests in 33 files |
| Windows x64: platform/UI/storage | 248 passed, 1 skipped, 0 failed; 249 tests in 33 files; MCP in two themes and full shell file successful |
| Installed/compiled Linux, macOS ARM64, Windows x64 | CLI/SDK, real runtime, OpenTUI and new compiled Settings smoke are successful |
| TypeScript, lint, eval | Successful; 14/14 eval, lint with warnings/info |

In source, the complete script is tested once on Linux; Windows/macOS executes the entire affected test files. The new compiled smoke is limited to loading UI, bundled skills, MCP handshake and returning a draft. It does not repeat the full matrix of shapes and sizes. Documentation and links have been checked separately; published 0.6.33 is not modified. Physical terminals, conhost/SSH fonts, and running on macOS Intel were not tested here.

Playback:

```bash
CHISEL_SETTINGS_TOOL_CAPTURES=docs/assets/settings-tools bun test tests/integration/settings-tools-runtime.test.ts
python3 scripts/render-terminal-captures.py docs/assets/settings-tools
```
