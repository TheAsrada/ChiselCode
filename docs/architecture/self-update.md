<a name="каналы-обновления-и-перезапуск-windows"></a>

# Update channels and restarting Windows

[Documentation](../en/README.md) · [Architecture](../architecture.md) · [Installation](../installation.md) · [Checks](../contributors/reports/windows-update.md)

Status: Windows restart accepted in 0.6.35, channel selection and new Linux payload accepted in 0.6.52.

<a name="выбор-канала"></a>

## Channel selection

`checkForUpdates` reads stable GitHub Release metadata. The format and exit code `chisel update --json` remain the result of this check. Text CLI and controller `/update` use `planSelfUpdate`. On Linux, the channel of a system binary is determined by the owner of the file in the dpkg, rpm or pacman database. The local script leaves a marker next to the binary, Homebrew is determined along the path in Cellar, npm and Bun along the JS entry point path. The portable binary receives the portable archive. For package and source managers, the dialog shows the actions of the corresponding channel.

Linux x64 DEB, RPM, Arch and the portable archive use one glibc binary and one built-in skills directory. System packages place skills in `/usr/share/chiselcode/skills/bundled`. The old DEB is supported through a directory search next to the binary. The portable archive preserves this layout. `install.sh` expands the verified archive into a separate directory and replaces the link in PATH with one rename. The previous directory is available to running processes until it is deleted. Installers operate separately from the user repository.

<a name="перезапуск-windows"></a>

## Restarting Windows

<a name="причина-и-решение"></a>

### Reason and solution

Previously, `/update` would run NSIS until the application finished. After cleanup, the common CLI path could expect Enter: an explicitly specified `--pause` or launch through Explorer. The executable file remained busy, the installer exhausted 20 attempts at 500 ms and proceeded to uninstall on reboot. Pausing on the client side and repeating the file replacement did not form a consistent protocol.

`runOpenTuiAgent` returns `InteractiveExitReason`. The value `update` appears only after successful transmission to the installer and completion of all application/extension/terminal cleanups. CLI calls `completeInteractiveExit`: to update, terminates the process with code 0, freeing EXE and the remaining handles; for normal exit, maintains the same pause policy. If launch fails, reason `update` is not issued: the checked file is left for retry. The cleanup error is also not masked by a successful exit.

<a name="контракт-установщика"></a>

### Installer contract

The client passes `/S`, the project, an optional saved session ID, PID of the current process, and the actual directory of the installed EXE. `spawn` runs without shell. The values ​​of NSIS are of the form `key="value"`; `/D=` comes last without quotes, as required by NSIS. Path metacharacters do not become shell commands.

The generic `installer/update.nsh` is used by the main installer and standalone Windows regression. The installer opens one process handle and waits for up to 60 seconds to exit. A process that has already completed is acceptable; Access error and timeout stop the installation. Killing other instances and deleting EXE on reboot are not used.

The new EXE is first extracted to a file next to the target one. `ReplaceFileW` replaces the previous backup file; in case of sharing violation, the previous EXE is retained. The previous replacement repetition limit was 20 attempts with 500 ms between each attempt. In case of failure, the temporary file is deleted, the disappeared target is restored from backup. Failure returns a non-zero exit code and does not run the old copy as a result of the update.

After successful installation, `ExecShell` opens the console application via Windows Shell. The new process gets its own terminal instead of the installer's ignored stdio. The project and session are transferred separately; `\.` at the end of the path saves Windows root and trailing backslash when parsing argv.

<a name="диагностика-и-границы"></a>

### Diagnosis and boundaries

`update.log` next to the installed EXE stores the version and stages `waiting`, `installed`, `success` or the short reason `failed`. Format - UTF-16LE, read size limited to 64 KiB. The next time you run Windows installed CLI, the old failure is visible in the notification and `/update`, regardless of the success of the GitHub check. Secrets, session text and API requests are not recorded in the log.

Checking release metadata, SHA-256, streaming download, canceling and prohibiting restart with an active request/queue are saved. macOS and Linux leave the installation command to the user. The client that was already installed before the patch continues to execute the old pause logic; To migrate from a frozen release, you need to manually run the new installer once.
