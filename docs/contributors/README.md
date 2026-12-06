<a name="материалы-для-участников-проекта"></a>

# Materials for project participants

[Documentation](../en/README.md) · [Development](../development.md) · [Architecture map](../architecture.md)

Reports document the implementation and testing of the specified source. Their results do not automatically apply to subsequent changes. User actions are described in the help, current technical contracts are described in the architecture.

<a name="разработка-и-правила"></a>

## Development and rules

- [Environment and assembly](../development.md).
- [Check procedure and CI](testing.md).
- [Checks of individual capabilities](feature-checks.md).
- [Rules of operation and documentation](../../AGENTS.md).
- [Collaboration with the Desktop concept](desktop-sync.md) - only with a separate order for Desktop.

<a name="выпуски"></a>

## Issues

| Issue | Materials |
| --- | --- |
| [CLI 0.6.59](reports/release-0.6.59.md) | Profile GPT‑6.2, checks of three operating systems and checksums |
| [CLI 0.6.56](reports/release-0.6.56.md) | Working copy manager at request time, three OS checks and checksums |
| [CLI 0.6.55](reports/release-0.6.55.md) | Depth of reasoning, three OS checks and checksums |
| [CLI 0.6.54](reports/release-0.6.54.md) | Release of resources after GNU `timeout`, checking three OS and checksums |
| [CLI 0.6.53](reports/release-0.6.53.md) | Accurate run_shell diagnostics, three OS checks, SDK and checksums |
| [CLI 0.6.52](reports/release-0.6.52.md) | Arch and Fedora packages, installation channels, CI and checksums |
| [CLI 0.6.51](reports/release-0.6.51.md) | Waiting for the model, preparing LSP, connecting ChatGPT, CI and checksums |
| [CLI 0.6.50](reports/release-0.6.50.md) | Saving a model, selecting a folder, restoring commands, native CI and checksums |
| [CLI 0.6.49](reports/release-0.6.49.md) | Menu navigation, tool reliability, full native CI and checksums |
| [CLI 0.6.48](reports/release-0.6.48.md) | Single menu LSP, switches, native CI and checksums |
| [CLI 0.6.47](reports/release-0.6.47.md) | General `/resume`, history window, Native validation and checksums |
| [CLI 0.6.46](reports/release-0.6.46.md) | Fix `/compact`, model limits, compact main, CI and checksums |
| [CLI 0.6.45](reports/release-0.6.45.md) | Context compression, command sanitization, Native validation and checksums |
| [CLI 0.6.44](reports/release-0.6.44.md) | Running without a project, path tolerance, agent context, CI and checksums |
| [CLI 0.6.43](reports/release-0.6.43.md) | Fixes for skill installation, source clearance and checksums |
| [CLI 0.6.42](reports/release-0.6.42.md) | Installing skills, documentation structure, CI and checksums |
| [CLI 0.6.41](reports/release-0.6.41.md) | Decoration, spark, clean main, CI and checksums |
| [CLI 0.6.40](reports/release-0.6.40.md) | Working copy manager, provider patches and delivery verification |
| [CLI 0.6.39](reports/release-0.6.39.md) | Source permission and published files |
| [CLI 0.6.38](reports/release-0.6.38.md) | Interactive extensions and agent events |
| [CLI 0.6.37](reports/release-0.6.37.md) | Stream responses and delivery verification |

The history of the remaining versions is in [CHANGELOG](../../CHANGELOG.md) and [GitHub Releases](https://github.com/TheAsrada/ChiselCode/releases).

<a name="реализация"></a>

## Implementation

<a name="интерфейс-и-работа-в-чате"></a>

### Interface and chat work

| Region | Report |
| --- | --- |
| Navigation and menu keys | [Named actions, dimensions and frames](reports/menu-keybindings.md) |
| Select folder `/cwd` | [Single-column window: real footage and playback](../assets/folder-picker/README.md) |
| General Design and OpenCode Research | [Interface design](reports/interface-design.md) |
| Spark and request states | [AActivity animation](reports/request-activity.md) |
| Response pauses and startup errors HTML LSP | [Session analysis and frame OpenTUI](reports/provider-wait-and-lsp.md) |
| Teams on the main page | [Main without service tape](reports/home-commands.md) |
| Main and automatic panel | [Navigation](reports/clean-navigation.md) |
| Home without project, clearance and agent context | [Implementation of startup and verification](reports/project-startup.md) |
| OpenTUI Graphics | [Deleting ASCII and checking the design](reports/opentui-graphics.md) |
| Agent actions and skills | [Tool Summaries](reports/tool-actions.md) [Initial Skill Creation Check](reports/skill-creator.md) |
| Opportunity statuses | [UI contributions](reports/ui-contributions.md) |
| MCP and skills settings | [Embedding in Settings](reports/settings-tools.md) |
| Code analysis and servers | [Single menu LSP, personnel and checks](reports/lsp-menu.md) |

<a name="расширения"></a>

### Extensions

| Region | Report |
| --- | --- |
| External packages and SDK | [Loading and trust](reports/external-extension-loader.md) |
| Installation and versions | [Batch Transactions](reports/extension-packages.md) |
| Catalog and cards | [Control interface](reports/extensions-cards.md) |
| Settings | [Fields and saving](reports/extension-settings.md) |
| Topics | [Connecting palettes](reports/extension-themes.md) |
| Interface composition | [Creation and live UI](reports/ui-composition.md) |
| Interactive elements and middleware | [Forms, panels and events](reports/extension-widgets.md) |

<a name="runtime-и-инструменты"></a>

### Runtime and tools

| Region | Report |
| --- | --- |
| Assistants | [Implementation and testing](reports/subagents.md) |
| Background tasks | [Process Ownership](reports/background-tasks.md) |
| Side questions | [Model requests](reports/model-requests.md) |
| Working copies | [Git Service](reports/worktrees.md) · [Graphic Manager](reports/worktree-manager-0.6.40.md) |
| Web Search | [Search services](reports/web-search.md) |
| Downloading and context of helpers | [Internet and child tasks](reports/internet-subagents.md) |
| Windows Update | [Replace EXE and restart](reports/windows-update.md) |

<a name="диагностика-и-исследования"></a>

## Diagnostics and research

- [ChiselCode and Codex CLI on Omarchy, November 26, 2026](../benchmarks/chiselcode-vs-codex-omarchy-20261126T134028Z/README.md) - paired measurement GPT-6.2 Sol High, tests and logs.
- [ChiselCode and Codex on Codex Cloud: Pre-Chisel GPT-6.2 Sol](../benchmarks/chiselcode-vs-codex-2026-11-17.md).
- [Live A/B of the general system prompt: results and quota restrictions](reports/system-prompt-live.md).

- [Tool loop stability: arguments, repetitions and termination](reports/tool-cycle-reliability.md).
- [Provider failures and client errors](reports/provider-client-diagnostics.md).
- [Session with working copies](reports/worktree-session-review.md).
- [Saved conversations and removing assistant quotas](reports/conversation-diagnostics.md).
- [Failures and results of Web Fetch](reports/web-fetch-diagnostics.md).
- [CI and time measurement](reports/ci-efficiency.md).
- [Completeness of CI and mandatory checks before publication](reports/release-ci-completeness.md).
- [History of the transition to provider profiles](reports/provider-migration.md).

<a name="планы"></a>

## Plans

- [System prompt: audit and rework plan](plans/system-prompt.md) - problems of the current build, comparison of public harnesses, candidate general text and verification matrix on models; [implemented contract](../architecture/system-prompt.md) describes the current sources.
- [Simplification of hotkeys in the menu](plans/menu-keybindings.md) - original plan; [implementation report](reports/menu-keybindings.md) contains navigation changes, frames and checks of current sources.
- [Unified menu LSP and server management](plans/lsp-menu.md) - initial requirements; [accepted solution](../architecture/lsp-menu.md) and [implementation checks](reports/lsp-menu.md) describe the current sources.
- [Agent context and Markdown](plans/agent-environment.md) - initial plan for identity query, OpenTUI snapshot and transfers in tables; implementation released in [CLI 0.6.44](reports/release-0.6.44.md).
- [Launch, project selection and application context](plans/project-startup.md) - initial plan for separating ChiselCode Home and working folder; [accepted solution](../architecture/project-startup.md) describes the implementation released in CLI 0.6.44.
- [Working Copy Manager Initial Plan](plans/worktree-manager.md); the state of implementation is in the reports above.

Plans and studies maintain the context of decision making. Having a plan does not mean publishing an opportunity.

<a name="связанные-справочники"></a>

## Related Directories

- [OpenTUI](../opentui-compatibility.md) Compatible [Terminal Matrix](../opentui-terminal-matrix.md).
- [Side panel design](../design/sidebar.md).
- [View file changes](../file-edit-ux.md).
