<a name="перенос-из-другого-помощника"></a>

# Transfer from another assistant

[Documentation](en/README.md) [Quick start](getting-started.md)

Starting with CLI 0.6.59, ChiselCode searches for local Claude Code, Codex CLI, and OpenCode data on its first interactive run. If there is data, the **Transfer Center** opens after the splash screen. To open it later, enter `/import` on the main page or in a conversation.

1. Leave **All found** or select one assistant. The numbers on the right show how many original entries were found for each category.
2. Select categories and click **Import**. The mouse works on lines and buttons. From the keyboard, use Tab or arrows to navigate, Space to toggle, and Enter to confirm. **Skip** or Esc on the first launch opens “Connections”.
3. Check the total by category. In Connections, select the imported profile, check the service and model, and click **Use connection**. History is available via `/resume`, library via `/skills`, servers via `/mcp`.

![Transfer Center in OpenTUI. Data selection, wave with percentages and import total](assets/migration.gif)

In the “Smooth” mode, after confirmation there is a wave of particles for five seconds. The percentage in the center shows the animation time. If the recording is still in progress, the transfer status is then visible. In the “Minimum” mode, the window shows the total immediately after recording is completed. [Animations](themes.md#animations-and-smoothness).

<a name="что-читается-из-источников"></a>

## What is read from the sources

| Data | Claude Code | Codex CLI | OpenCode |
| --- | --- | --- | --- |
| Sessions | JSONL to `projects/` | JSONL to `sessions/` and `archived_sessions/` | `opencode.db` with tables `session` or `session_v2`, and for older installations JSON in `storage/` |
| User instructions | `CLAUDE.md` | `AGENTS.override.md` or `AGENTS.md` | `AGENTS.md` |
| Skills | `skills/` | `skills/` and `~/.agents/skills/` | `skills/`, `skill/` and `~/.agents/skills/` |
| MCP | Custom `mcpServers` to `.claude.json` | `mcp_servers` to `config.toml` | `mcp` in global `opencode.json` or `opencode.jsonc` |
| API-keys | `ANTHROPIC_API_KEY` from `settings.json` or saved `primaryApiKey` | `OPENAI_API_KEY` to `auth.json` | Keys of supported providers in table `credential`, old `auth.json` or in user provider configuration |

ChiselCode looks for data in `~/.claude` and `~/.codex`, and also considers `CLAUDE_CONFIG_DIR` and `CODEX_HOME`. For OpenCode, `$XDG_CONFIG_HOME/opencode` and `$XDG_DATA_HOME/opencode` are used, with the usual defaults `~/.config/opencode` and `~/.local/share/opencode`. `OPENCODE_CONFIG_DIR` and `OPENCODE_CONFIG` are taken into account. You can copy the keys of Anthropic, OpenAI, AgentRouter, OpenRouter and gateways explicitly configured with `@ai-sdk/openai-compatible` and address.

- **History.** The text of the correspondence, the name, time and path of the project are transferred. Inaccessible project sessions, attachments, tool calls, permission states, and pending actions are skipped. When continuing the session, you can select a profile via `/model`.
- **Instructions and Skills.** Custom Markdown instructions are stored in `instructions/` inside ChiselCode Home and are applied along with project rules. The skills are copied with the local package files. Symbolic links and conflicting packages are skipped or flagged as errors. [Configuration](configuration.md#user-instructions)·[Skills](skills.md).
- **MCP and keys.** Global stdio and Streamable HTTP settings are supported. Imported servers are added disabled. Please check the parameters before inserting into `/mcp`. Keys and values ​​of MCP headers and variables are stored via ChiselCode encrypted local storage. For OAuth, subscriptions and system keychain, authenticate with ChiselCode. [Providers](providers.md) · [MCP](mcp.md).

Re-import skips already saved recordings, including edited conversations. The source files of other assistants are preserved. If some of the data is not available, correct the path or format in the source and open `/import` again.
