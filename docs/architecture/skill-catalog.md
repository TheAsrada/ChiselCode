<a name="каталог-локальных-навыков"></a>

# Local Skills Catalog

[Documentation](../en/README.md) · [Architecture](../architecture.md) · [Manual](../skills.md)

The status is accepted in the current sources.

<a name="загрузка-и-проекции-каталога"></a>

## Catalog downloads and projections

`src/skills/skills.ts` checks all directory entries `skills/user` and `skills/bundled`. For `SKILL.md`, file name, type, and file size boundaries are preserved. The `frontmatter.ts` module uses the YAML parser with checking for duplicate keys and limiting link disclosure. Local files without a header retain the same output of the folder name and description from the first line. A damaged header is diagnosed before the entry is published. Loading, creating, and installing all use the same metadata parsing.

Built-in files are transferred from the delivery to `skills/bundled` according to an explicit list. It includes `SKILL.md` and `extension-creator/references/package-layout.md`. Regular files up to 64 KiB are copied, replacement is performed atomically. To read the directory, use the standard `load_skill` with the relative `path`.

In OpenTUI, the complete library supports searching, browsing and selecting skills. The command projection uses `user-invocable`. Model projection and search use `disable-model-invocation`. The `catalog.ts` module forms a `<available_skills>` block of up to 8 KiB over the actual UTF-8 after escaping and limits each description to 240 bytes before escaping. Built-in skills have initial display priority. The model receives the remaining records available to it through `search_skills` with a limit of 12 records per page. The search matches the filter with the full description from the library and returns a short excerpt.

<a name="доступ-по-явному-вызову"></a>

## Access by explicit call

When sending `/имя`, OpenTUI selects an entry from the current projection of manual commands and passes it to the runtime composition along with the expanded message. Runtime enables access to files when preparing the first call to the model, after processing unfinished calls from the previous history. While this request is running, `load_skill({name, path})` checks the name, source, and directory of the selected skill against the current library entry. Common relative path, symlink, size, and UTF-8 checks apply. Assigned skills and the text of saved messages do not provide this access.

`search_skills` and `load_skill` use the standard read-only executor. The subagent policy allows the original built-in handlers once attested. See the [runtime](runtime.md) for rules governing Plan mode, permissions, installation, and writes. MCP follows the [resource contract](mcp-skills.md).
