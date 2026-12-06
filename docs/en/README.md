# ChiselCode documentation

[Home](../../README.md) · **English** · [Русский](../ru/README.md) · [Download the latest release](https://github.com/TheAsrada/ChiselCode/releases/latest)

These guides describe the current source on `main`. Run `chisel --version` to check your installed version. For version-specific instructions, open `docs/README.md` at the matching [release tag](https://github.com/TheAsrada/ChiselCode/releases). See the [CLI 0.6.59 documentation](https://github.com/TheAsrada/ChiselCode/blob/v0.6.59/docs/README.md) for the latest published release.

## Get started

| Task | Guide |
| --- | --- |
| Install or update the CLI | [Installation](../installation.md) |
| Run your first task | [Quick start](../getting-started.md) |
| Connect an API or a ChatGPT subscription | [Providers](../providers.md) |
| Choose a model, account, or reasoning effort | [Model picker](../model-picker.md) · [Reasoning effort](../model-picker.md#depth-of-reasoning) |
| Connect a custom API or local server | [Custom providers](../custom-providers.md) |
| Import history, skills, and connections from another coding agent | [Import](../migration.md) |
| Update older settings | [Provider data migration](../provider-migration.md) |

## Everyday work

| Task | Guide |
| --- | --- |
| Use chat, commands, and tabs | [Interactive mode](../interactive.md) · [Keyboard shortcuts](../keybindings.md) |
| Explore a project before making edits | [Plan and Build](../agent-modes.md) |
| Inspect actions, tool output, and diffs | [Agent actions](../agent-actions.md) · [File changes](../file-edit-ux.md) |
| Attach a photo or screenshot | [Image attachments](../interactive.md#photos-in-messages) |
| Find or resume a conversation | [Sessions and history](../sessions.md) |
| Ask a question during another task | [Side questions](../side-questions.md) |
| Delegate a separate task | [Subagents](../subagents.md) |
| Work in a separate copy of the project | [Worktrees](../worktrees.md) |
| Draft and rerun temporary scripts | [Scratch Workspace](../scratch-workspace.md) |
| Run long-lived commands | [Background tasks](../background-tasks.md) |
| Check a local web app | [Browser](../browser.md) |
| Find sources or download a file | [Web](../web.md) · [Downloads](../downloads.md) |
| Run tasks from scripts | [CLI and automation](../cli.md) |

## Configuration

| Task | Guide |
| --- | --- |
| Set project rules and locate user data | [Configuration](../configuration.md) |
| Customize appearance and animations | [Themes](../themes.md) |
| Set confirmations and permission mode | [Permissions](../permissions.md) |
| Understand access boundaries | [Security](../security.md) |
| Enable code intelligence and select language servers | [LSP](../lsp.md) |
| Inspect tool and service status | [Status and panels](../interface-contributions.md) |
| Configure proxies, certificates, and corporate networks | [Networking](../network.md) |

## Extend ChiselCode

- [MCP](../mcp.md) covers external tools, server skills, and permissions.
- [Skills](../skills.md) provide reusable task instructions.
- [Extension packages](../extensions.md) covers installation, trust, and version management.
- [UI mods](../ui-mods.md) shows how to ask ChiselCode to build a UI extension.
- [Extension development](../extensions/README.md) covers the public SDK and examples.

## Troubleshooting

The [troubleshooting guide](../troubleshooting.md) covers startup, connections, updates, input, and data recovery.

## For contributors

- [Development](../development.md) covers setup, builds, and workflow.
- [Testing and releases](../contributors/testing.md) covers test selection, CI, and releases.
- [Architecture](../architecture.md) describes the components and their contracts.
- [Contributor resources](../contributors/README.md) links to release reports, implementation notes, diagnostics, and plans.
- [Contributing](../../CONTRIBUTING.md) · [Vulnerability reporting](../../SECURITY.md) · [Changelog](../../CHANGELOG.md)
