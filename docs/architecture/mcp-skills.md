<a name="навыки-из-mcp"></a>

# Skills from MCP

[Documentation](../en/README.md) · [Architecture](../architecture.md) · [Manual](../skills.md#skills-from-mcp)

Status: accepted, current sources.

<a name="решение"></a>

## Solution

The connected MCP server publishes its instructions according to the [Skills standard over MCP](https://modelcontextprotocol.io/extensions/skills/overview). ChiselCode adds metadata to the current command projection and library. The ID from the configuration forms the name `сервер:навык`, and URI associates the entry with a specific resource for this connection.

Network discovery and file inspection are separate from local installation. The server skill is not copied to ChiselCode Home and does not have access to edit or pin operations. The manual call applies instructions only to the current request. Help files are read through `load_skill` as part of this call.

<a name="модули"></a>

## Modules

| Module | Responsibility |
| --- | --- |
| `src/mcp/skills.ts` | Extension schemes, manifest verification, relative path resolution, file integrity, and YAML header compliance. |
| `src/mcp/transports.ts` | Coordination of capability and transmission of `skills/list`, `skills/get`, `resources/read` through SDK. |
| `src/mcp/manager.ts` | Metadata for the duration of the connection, names by server ID, cancellation of waiting and owner control when reading. |
| `src/skills/mcp.ts` | Directory entry projection, command parsing, and origin marking in user message. |
| `src/ui/workspace-commands.ts`, `src/ui/opentui-skills.tsx` | General command projection, directory change response, and on-demand instruction viewing. |
| `src/app/tool-runtime.ts`, `src/tools/local/skills.ts` | Loads the skill on startup and reads the help files from that call's manifest. |

<a name="жизненный-цикл"></a>

## Life cycle

Once connected, the manager begins a time-limited reading of the list. A directory failure is reflected in the server log and does not change the state of its tools. Concurrent directory queries use a common operation. When a connection is disconnected or changed, entries are deleted and responses from the old connection are not published in the new directory.

When called, the client refines the manifest via `skills/get` and reads `SKILL.md` via the original connection. For each requested file, the original bytes are checked. Only files from a committed manifest and relative paths within a skill are supported. The content is attached to the user's message indicating the origin. Preparing a command and viewing the text does not create a model query.

Shell, Git writing and delegation after using a server skill require confirmation as part of this conversation. Plan and existing bans remain. [Security Policy](../security.md#mcp).
