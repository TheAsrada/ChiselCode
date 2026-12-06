<a name="скачивание-файлов"></a>

# Downloading files

[Documentation](en/README.md) · [Internet](web.md) · [Permissions](permissions.md)

In Build, ask the agent to find and save the file, or specify the public HTTP(S) link. The built-in kernel tool `web_download` downloads the file directly, without shell command. JavaScript from the page and the downloaded file are not executed.

The download preserves the original server bytes. The name `.txt` does not turn HTML into article text. The tool does not record the agent's retelling and does not accept `data:` or local URL; the usual `write_file` writes the created text inside the project. There is no separate tool yet for exporting your own text directly to your desktop.

To save PDF use `web_download`. To verify the information without writing a file, ask the agent to look for [, the available text version of](web.md#what-the-agent-and-chat-see).

```text
Найди официальный логотип Python. Помощнику поручи поиск,
а сам сохрани PNG на мой рабочий стол и проверь файл.
```

<a name="куда-сохраняется-файл"></a>

## Where is the file saved?

For desktop and downloads, the agent specifies `directory: "desktop"` or `"downloads"` and the file name. The path is determined by ChiselCode based on OS settings: Windows takes into account redirection of known folders, including OneDrive; macOS uses custom system directories; Linux reads XDG `user-dirs.dirs`, including localized paths. If the XDG setting is not available, the standard `~/Desktop` and `~/Downloads` are used. A disabled or inaccessible system directory gives an error rather than being replaced by the project folder.

Inside the project you can specify `path`; The same design and ignored path restrictions apply. Parent directories are created only after writability is enabled. The result contains the actual absolute path, size in bytes, MIME response type and SHA-256 of the saved file. Binary data is not supplied to the model context.

<a name="разрешения-и-перезапись"></a>

## Permissions and Overwriting

Downloading requires both Web Fetch and write permission to be enabled. Allow for reading public pages does not in itself allow you to save the file. Recording is not available in Plan and the readonly helper. The Coding Assistant can download the file inside its own working copy; saving to the desktop is performed by the main agent.

The existing file is not changed by default. The agent must choose a different name or explicitly request `overwrite: true`. When overwriting, the kernel checks that the destination has not changed since preparation: the competing write stops the operation and saves others' changes.

While the network is running, the data goes to a private temporary kernel directory, without changing the project files. The kernel then takes the destination lock, transfers the data to a file next to it, and checks the size and SHA-256 before atomically publishing. This also works for different storage and destination disks. Temporary files are deleted on failure and cancellation. Regular shell commands retain the same file and Git locks; downloading a file does not mean bypassing the running process that is occupying the destination.

<a name="ход-операции-и-ошибки"></a>

## Operation progress and errors

The chat shows the bytes received and the percentage when the server reports the total size. Ctrl+C cancels the request and the incomplete save. By default, downloads are limited to 128 MiB and two minutes for all connections, replays and saving. The call can further reduce `maxBytes`; global settings - `web.limits.maxDownloadBytes` and `downloadTimeoutMs`.

For HTTP 429 and temporary network/server errors, a maximum of three attempts are allowed within the total time limit. `Retry-After` complied with; if the server requires waiting longer than the remaining time, the agent receives a reason and must choose another source. The abort starts the next attempt with a clean temporary file. Permanent failure, write error, oversize, and unsafe address do not trigger infinite retries.

Each redirect goes through the same checks of DNS, public addresses, TLS and domain bans. Local addresses, metadata, credentials in URL and non-standard ports are not allowed by downloading. The tool does not accept cookies, login and arbitrary HTTP headers. For atomic creation without rewriting, a file system that supports hard links is needed; an unsupported filesystem will return an error without replacing the destination.

The opportunity is available starting from CLI [0.6.31](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.31); 0.6.30 does not have it.
