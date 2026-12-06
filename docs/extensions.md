<a name="установка-и-управление-расширениями"></a>

# Installing and managing extensions

[Documentation](en/README.md) · [For developer](extensions/README.md) · [Security](security.md)

The extension adds tools, commands, statuses, views and themes. Specify a local provisioned folder or ZIP. ChiselCode will check the content without running JavaScript and save a copy of itself; The source code is no longer needed after installation.

<a name="настройки--расширения"></a>

## Settings → Extensions

Open `/settings` and select **Extensions**. In OpenTUI 0.6.34, the directory shows the names, descriptions and states of packages. The search takes into account name, ID and description; the filter menu offers **All**, **Built-in**, **Installed**, **Requires attention** with actual meters. **Install extension** accepts the local package, **Update** rereads the directory.

Click on the extension or select it using the arrows and press Enter. A separate card will open in the same Settings area: description, current status and available actions. Here you can turn the package on or off, open its settings, update, select a saved version, or delete it. **Technical Details** reveal ID, source, compatibility, trust and complete SHA-256. The causes of the error, the limitation of the project and the need for a restart are immediately visible.

The mouse selects lines and buttons; **↑/↓** select a visible action, **Enter / Space** execute it. **Esc** returns to the previous screen: parameters → card → directory. After returning, the search, filter and selected extension are saved. **PgUp/PgDn** scroll through the information, Home/End select the first/last action. Tab switches Settings areas; Ctrl+F searches for the settings section. In the catalog, `/` also shifts focus to search. The alphabetic commands for install, enable, update, version and delete have been removed.

[Real OpenTUI frames and checks of the new section](contributors/reports/extensions-cards.md).

| Condition | Meaning |
| --- | --- |
| Saved | The setting is recorded; loading in the current session is not confirmed |
| Works | The current session has successfully activated this version |
| Off | The feature is disabled or prohibited by the project |
| Not trusted | The installed bytes have not yet been explicitly trusted |
| Error | The package, download, activation, or settings have not been verified; the reason is in the information |
| Need a restart | The saved selection or options are different from the loaded ones |

**Install** accepts the folder path or ZIP. Check the name, ID, version, compatibility, full SHA-256 and verified files. The trust checkbox is initially unchecked: you can install a disabled package without trust or explicitly trust the content and enable it. Cancel closes the review and clears the prepared candidate. Pressing it again does not create a second operation.

For **Update from file** you need a package with the same ID. The details show the previous and new versions/digest. Modified content requires separate trust. **Versions** opens the rollback being checked; incompatibility, damage, failure or conflict preserves the previous choice. If there is a conflict, re-read the list and prepare a new confirmation.

> Extension sections in general navigation and Settings search are available from CLI 0.6.56. For CLI 0.6.55 installed, see [Manage Extensions in this release](https://github.com/TheAsrada/ChiselCode/blob/v0.6.55/docs/extensions.md#настройки--расширения).

Cards [LSP](lsp.md), subagents and background tasks remain in **Extensions**. Enable the option in the card so that its form appears in **Tools** and in the Settings search. If the feature is disabled only for the current project, **Enable** in its card returns inheritance. ChatGPT adds a subscription to the general **Connections**.

A trusted, enabled package that the project allows appears under **Package settings** and in the Settings search if it declares a settings section. The **Settings** action reads boolean, string, number, and enum fields from the manifest. The core validates and saves values automatically. If saving fails, the form keeps your input and **Retry** writes it again. **Restore defaults** resets known fields. Unknown fields survive updates and are listed separately. The form masks secret input and keeps stored values out of the form. Extensions without a schema show “This extension has no settings.”

Starting with 0.6.33, UI packages with `kind: "ui"` are enabled, disabled and apply settings in OpenTUI without restarting. They can be created [through the built-in skill](ui-mods.md). When turned off in OpenTUI, the section disappears from navigation and search, the open page is closed, and new calls to commands, tools, and interface actions are blocked. ChiselCode clears registrations and frees up activation resources. Settings and secrets are saved. To load the standard package and completely free the already loaded code, a restart is required, as indicated by the card. Wait for tasks or stop them and background processes, then close the application. OpenTUI stores the unsubmitted draft in secure storage; the conversation's draft is restored when it is opened/`--resume`. Desktop offers an explicit restart and saves the selected conversation and draft. There is no automatic restart and unloading of JavaScript modules. Live UI removes its registrations and Disposables. Occupied files after deletion are held until confirmed release; user data and history remain.

The same scenario is in [Desktop](https://github.com/TheAsrada/ChiselCodeDesktop/blob/main/docs/extensions.md) settings: the source is selected by the system dialog. Catalog browsing, review, and package management do not invoke a model or run a package for the sake of browsing. In CLI the section is available from 0.6.30; Desktop is developed separately; the previous CLI commands remain available.

<a name="установка"></a>

## Installation

```sh
chisel extensions inspect ./my-extension.zip --json
chisel extensions install ./my-extension.zip --json
```

In ZIP manifest `chisel-extension.json` there is **at the root of**, next to the finished `.mjs` and assets. STORE/DEFLATE supported; TAR/TGZ/RAR/7z, ZIP64, encrypted ZIP and website addresses are not supported. Application Tarball/SDK `chiselcode-…tgz` is not an expansion pack.

The default installation is **disabled and untrusted**. The result shows id, digest and installed location. Factory, activation, model, network, dependencies or install scripts do not run.

<a name="проверка-и-доверие"></a>

## Verification and trust

Check the name, id, version, compatibility, final path and full SHA-256. Confirm exactly the installed content:

```sh
chisel extensions approve INSTALLED_LOCATION --id author.feature --digest SHA256_ИЗ_INSPECT --enable
```

A confirmation will appear in the terminal. Without TTY add `--ack-process-access`; for a trust without inclusion, use `--disabled` instead of `--enable`. Also available are `install SOURCE --trust --enable` with interactive confirmation or `install SOURCE --digest SHA256 --ack-process-access --enable` without stdin.

Trusted JavaScript runs inside an application, with process access to files, the network, and running programs. This is **not OS sandbox**. SHA-256 binds bytes, but does not certify the author. Permissions of standard tools are checked separately for each action.

Trust is tied to id/version/API/entry, the final canonical location and all content, including assets. It is not transferred hidden from the original folder. The changed installed package is not fixed by re-approving: prepare a new source and use update.

<a name="обновление-и-сохранённые-версии"></a>

## Update and saved versions

```sh
chisel extensions inspect ./new-package.zip --json
chisel extensions update author.feature ./new-package.zip --digest НОВЫЙ_SHA256 --ack-process-access --json
chisel extensions versions author.feature
chisel extensions rollback author.feature СОХРАНЁННЫЙ_DIGEST --json
```

Update accepts the same id and requires a new exact trust even if the version string is the same. By default, the user's login status is preserved; a previously disabled package does not turn on itself. Check, untrust, cancel and stale conflict keep the previously selected package. For intentional downgrade from a new source, you need `--allow-downgrade`; rollback explicitly selects the saved version and rechecks its receipt.

The card shows the active and latest working versions. A change to the standard package awaits the next run of ChiselCode. OpenTUI prepares a new live UI activation and switches contributions after verification. If there is an error in loading, activation, or settings compatibility, the kernel reverts to an available working version with exact trust in effect. For manual return use **Version** or `extensions rollback`.

In the current sources, the result of UI package activation is visible in the “Now” line. If the update is rolled back, the card shows the working version and why the new version failed in the current work session. The corrected package with the same ID can be selected via **Update from file** and confirm trust in the new SHA-256. [Frequent registration errors](extensions/testing.md#activation-error-in-opentui).

Up to four unused previous versions are saved automatically. Selected, last working, used and unknown recovery versions are protected. If the same digest matches multiple legacy locations, select the exact key from `versions`.

<a name="автоматизации"></a>

## Automation

In the expansion card, open **Automation**. For each schedule, the next start time in UTC, manual pause and the last result are visible. Turning off an extension pauses schedules, cancels pending confirmations, and only stops background tasks that activate it. Settings, secrets and history are saved. [Schedule and processing of passes](extensions/automations.md) · [Active schedule in OpenTUI](assets/extension-automations/automation-active-120x36.png) · [Pause in OpenTUI](assets/extension-automations/automation-paused-120x36.png).

<a name="включение-выключение-и-удаление"></a>

## Enable, disable and delete

```sh
chisel extensions enable author.feature
chisel extensions disable author.feature
chisel extensions remove author.feature --json
```

Enable requires an immutable compatible package with trust already issued. Disable preserves the package, data, and trust. Remove removes the connection and then only the unused bytes that are verified to belong to the manager. A running OpenTUI monitors shutdown, deletion, and trust revocation. Installation and version selection from an external process is applied by the next launch. Physical deletion of the busy version is delayed. Unknown owner also protects files.

Conversations, artifacts, worktrees, tool results, user files, desired theme and accent are saved. Manually prepared legacy folders are not deleted: only the connection is removed, the path is shown as a result. Remove does not stop background tasks and does not promise to unload arbitrary JS.

<a name="запуск-статусы-и-восстановление"></a>

## Startup, statuses and recovery

After changing the code, trust, or selected standard package version, restart the application. The following commands are available to diagnose packages:

```sh
chisel extensions status --json
chisel extensions recover --json
chisel --no-external-extensions
```

Status shows desired state and separately known version uses. It doesn't import the package or declare someone else's workspace active. Recovery checks journals, removes proven owned abandoned staging and safe unused versions. After a crash, unknown use records save bytes; dead PID by itself does not allow erasing them. There is no automatic replay/import/trust.

`--no-external-extensions` leaves built-in capabilities and eliminates external imports. Help/version/doctor and package-management commands also do not execute custom code and do not require the API key. An incorrect/future registry is not replaced with an empty one.

A changed or disappeared extension theme after restart gives the built-in Obsidian with a notification. Desired theme and accent are not overwritten. While the application is running, its directory and actions belong to the downloaded version.

The project only narrows the user choice in `.chiselrc`:

```json
{"externalExtensions":{"disabledIds":["author.feature"]}}
```

`disabled: true` disables all external packages for the project. Project does not install the code, does not select the source/version, and does not issue trust.

<a name="доступность-и-границы"></a>

## Availability and boundaries

Loader/SDK are published in [0.6.25](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.25), themes - in [0.6.26](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.26). Local folder installation/ZIP, upgrade, version control, enable and remove are available with [0.6.27](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.27).

No marketplace, download from npm/GitHub/URL, install scripts, runtime TS/JSX, native dependency resolver or sandbox sandboxed JS. Regular JS packages require a restart; UI packages use a separate live mount, described above. Memory and the transfer of all external UI contributions to Desktop are not included in this release.

Related topics: [interface themes](themes.md), [statuses and panels](interface-contributions.md), [permissions](permissions.md), [packaging and lifecycle](extensions/package-management.md), [bugs launch](troubleshooting.md).
