<a name="установка-и-обновление"></a>

# Installation and update

[Documentation](en/README.md) · [Home](../README.md)

<a name="готовые-установщики"></a>

## Prebuilt installers

Download packages from [GitHub Releases](https://github.com/TheAsrada/ChiselCode/releases/latest). Check the downloaded files against `SHA256SUMS` from the same release, starting with 0.6.52. Substitute the release number for `<version>`.

[The latest stable release](https://github.com/TheAsrada/ChiselCode/releases/latest) contains installers and `SHA256SUMS`. After installation, follow [quick start](getting-started.md).

| System | File | Where is the program installed? |
| --- | --- | --- |
| Windows x64 | `ChiselCode-Setup-<version>.exe` | `%LOCALAPPDATA%\ChiselCode` |
| macOS Apple Silicon | `ChiselCode-Setup-<version>-macos-arm64.pkg` | `/usr/local/bin/chisel` |
| macOS Intel | `ChiselCode-Setup-<version>-macos-x64.pkg` | `/usr/local/bin/chisel` |
| Debian/Ubuntu x64 | `ChiselCode-Setup-<version>-linux-amd64.deb` | `/usr/bin/chisel` |
| Fedora x64 | `ChiselCode-Setup-<version>-linux-x86_64.rpm` | `/usr/bin/chisel` |
| Arch Linux x64 | `ChiselCode-Setup-<version>-linux-x86_64.pkg.tar.zst` | `/usr/bin/chisel` |

### Windows

Starting with CLI 0.6.44, shortcuts and the launch option on the final NSIS installer page pass `--launcher` and open the home screen without a project. An older shortcut with the installation directory as its working directory also opens the folder picker. An update restores the previous validated project and session ID when available. Restarting without a project opens the home screen.

Run EXE. The installation does not require administrator rights, adds `chisel` to the user PATH and creates a shortcut in the Start menu. The desktop shortcut is an optional component. After installation, open a new PowerShell session and run `chisel`.

For an unsigned EXE, Windows may show SmartScreen. Check the file source and release name before running.

### macOS

Select the package for your processor and open it with the system installer. If the system blocks an unsigned package, check the source and use the system launch permission settings. After installation, run `chisel` in the terminal.

<a name="linux-x64-с-glibc"></a>

### Linux x64 with glibc

From the directory with the downloaded file, run the command for your distribution, replacing `VERSION` with the release number.

| Distribution | Installation or update | Removal |
| --- | --- | --- |
| Debian / Ubuntu | `sudo apt install ./ChiselCode-Setup-VERSION-linux-amd64.deb` | `sudo apt remove chiselcode` |
| Fedora | `sudo dnf install ./ChiselCode-Setup-VERSION-linux-x86_64.rpm` | `sudo dnf remove chiselcode` |
| Arch Linux | `sudo pacman -U ./ChiselCode-Setup-VERSION-linux-x86_64.pkg.tar.zst` | `sudo pacman -R chiselcode` |

After installation, run `chisel --version`. For manual installation, unpack `ChiselCode-<version>-linux-x64.tar.gz` into a separate directory and run `chisel` from there. Keep the `skills` folder next to the binary. For other architectures and systems with musl, [assembly from source](development.md) is available.

<a name="установка-через-curl"></a>

### Installation via curl

On Linux x64 with glibc, the script uses `curl`, Bash and standard GNU utilities. Download the latest stable release script and run it.

```bash
curl -fsSLo install.sh https://github.com/TheAsrada/ChiselCode/releases/latest/download/install.sh
bash install.sh
export PATH="$HOME/.local/bin:$PATH"
chisel --version
```

If necessary, add the line with `export PATH` to your shell settings. The script downloads the archive of its version, checks SHA-256 and runs a version check before switching `~/.local/bin/chisel`. To update, repeat the same commands. Installed versions are stored in `${XDG_DATA_HOME:-$HOME/.local/share}/chiselcode-cli/releases`. To remove this installation, delete its link `~/.local/bin/chisel` and directory `chiselcode-cli`.

<a name="npm-и-bun"></a>

### npm and Bun

Install the `chiselcode-<version>.tgz` archive published on GitHub. It contains CLI and SDK extensions. To run CLI in both cases you need a Bun in PATH.

```bash
archive=https://github.com/TheAsrada/ChiselCode/releases/download/v0.6.59/chiselcode-0.6.59.tgz
npm install -g "$archive"
# or
bun add -g "$archive"
chisel --version
```

To update, install the archive of the new version using the same manager. For SDK without global CLI, install the archive as a project dependency. [Using SDK](extensions/quickstart.md).

<a name="рецепты-homebrew-и-aur"></a>

### Homebrew and AUR Recipes

Files `chiselcode.rb` and `chiselcode-<version>-aur.tar.gz` are available in GitHub Release. Both recipes use a portable Linux x64 archive of a specific tag and pinned SHA-256. The formula can be added to your own Homebrew tap. For Arch, extract the recipe, check out `PKGBUILD` and run `makepkg -si` in its directory as a normal user. `chiselcode-bin` occupies the same path as the ready-made pacman package. To switch between them, remove the old system package before installing the new one.

<a name="внешние-инструменты"></a>

## External tools

Bun is not needed to run the compiled program from the installer. For faster searching, **ripgrep (`rg`)** is recommended. If it is not there, `grep` uses the built-in search. For Git tools you need **Git** to PATH. Project installers do not include these additional programs.

```bash
chisel --version
rg --version
git --version
```

<a name="обновление"></a>

## Update

| Method | Behavior |
| --- | --- |
| `chisel update` | Check latest version and show installer link |
| `chisel update --json` | Get the test result in JSON, without installation |
| `/update` in chat | Open the update window: check the version, download the file of the selected channel or show manager actions |
| Installation from source | Update sources according to the development manual |

When launched, ChiselCode checks for new versions in the background; The finished update is marked on the main page. Notification or `/update` opens a window with the installed and new versions. The “Download” button starts downloading with the real percentage and volume; Esc or “Cancel” interrupts it and deletes the incomplete file. Before installation, the size and SHA-256 are checked from the GitHub Release metadata. If the release files are still being compiled, you can repeat the check later.

After preparing the update on Windows, select “Restart”: the current process will end, the installer will silently replace the files and return the application to the selected project and saved session. “Later” allows you to continue working and return to the prepared update without downloading again. Restart is not available while the request or queue is running. On macOS and Linux, the window shows the command for the downloaded file or instructions for the channel. After installation, restart ChiselCode. User skills, sessions and settings are stored separately from replaced files.

Starting with 0.6.35, the update exit skips waiting for Enter after saving the data. The installer waits for the ChiselCode to exit; if the file is occupied by another window or blocked by an antivirus, the previous EXE is retained. The reason is recorded in `update.log` next to the program and is visible the next time it is started in `/update`. Close the remaining ChiselCode windows and repeat the installation. [If the already installed old client](troubleshooting.md#restart-hangs-after-update) freezes.

<a name="удаление"></a>

## Removal

- Windows: Use the installed application uninstaller.
- Linux: Use the uninstall command from the section of your installation method. For a portable archive, delete the unpacking directory.
- macOS: `sudo rm /usr/local/bin/chisel` deletes the executable file. The package also installs built-in skills in `/usr/local/bin/skills/bundled`; delete them only after checking that they belong to the ChiselCode.

User sessions, configuration and keys may remain after the program is uninstalled. Their location is described in [configuration](configuration.md); deletion of this data is irreversible.

Next: [first launch](getting-started.md).

<a name="встроенный-навык-создания-расширений"></a>

## Built-in extension creation skill

From 0.6.33 `/extension-creator` is supplied together with `/skill-creator` and `/code-review`. The installers and npm package include their `SKILL.md`. In the current source code, along with `extension-creator`, the `references/package-layout.md` reference book is supplied. The library updates the built-in instructions and reference in `skills/bundled` while maintaining `skills/user`. [Creating and enabling a UI extension](ui-mods.md).

<a name="браузер-для-frontend-qa"></a>

## Browser for frontend QA

Built-in [Browser](browser.md) installs Playwright and Chromium using the action **Install Chromium** in `/browser` or using the `/browser install` command. To open pages, Linux x64 with enabled unprivileged user namespaces, `/usr/bin/bwrap` (package `bubblewrap`), `/usr/bin/python3` and Chromium system libraries is required. To unpack you need `/usr/bin/unzip`. On Arch/Omarchy the package names for these utilities are `bubblewrap`, `python` and `unzip`.

The cache takes up several hundred MiB and is located in `$XDG_DATA_HOME/chiselcode/cache/browser`, by default in `~/.local/share/chiselcode/cache/browser`. The normal launch of ChiselCode and autocompletion work without loading the browser.
