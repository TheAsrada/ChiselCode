<a name="первая-задача-за-несколько-шагов"></a>

# First task in a few steps

[Documentation](en/README.md) · [Home](../README.md)

<a name="1-установите-и-запустите"></a>

## 1. Install and run

Choose the [installer for your platform](installation.md) and open a new terminal.

```bash
chisel
```

On a clean interactive launch, press a key when the startup prompt appears. If Claude Code, Codex CLI, or OpenCode data is found, the [Transfer Center](migration.md) will open. You can import data or go directly to Connections. Keys during the splash screen are ignored. With the `ui.motion = "reduced"` setting, the logo and tooltip appear immediately.

1. Select the imported profile or press Enter on **Add connection** («Добавить подключение»). Find the service you need, select it with the arrows and press Enter.
2. Confirm the proposed profile ID with the Enter key. Enter the API address if the service has no default. Then enter your API key or sign in to ChatGPT using the displayed code. The button with an eye next to the field shows and hides the entered key. From the keyboard, select it via Tab and press Enter. Shift+Tab will return focus to the field.
3. Select a model from the catalog or open **Enter manually...** («Ввести вручную...») and enter the exact ID. Enter confirms the selection or entry.
4. When **Connection ready** («Подключение готово») appears, press Enter on the highlighted **Use connection** («Использовать подключение») button. The home screen opens with focus in the task field. For a separate network check, select **Test connection** («Проверить подключение») using the arrows in the row of buttons.

The settings are saved automatically. The key is hidden when leaving the field and is stored locally in an encrypted file. Esc returns to the previous screen or closes the form. **Set up later** («Настроить позже») opens the main page. The next time you start CLI you will be prompted to continue from the saved step. If saving fails, fix the error shown and try again. You can also continue setting up via `chisel setup`. Parameters are available via `/settings`. [Connecting provider](providers.md).

<a name="2-выберите-проект"></a>

## 2. Select a project

After launching from the shortcut (`--launcher`), the home screen opens without a project. Write the task and press Enter to select the folder. You can also open the selection via `/cwd`. When running `chisel` from a regular terminal, its current folder is used. Git is optional.

To specify the path directly, run:

```text
/cwd "C:\path\to\project"
```

On macOS/Linux:

```text
/cwd /home/user/project
```

The path must exist. `/cwd` accepts a folder or file (then its folder is selected); the relative path is calculated from the current project, and without it - from the user's home folder. `/cwd` without arguments opens a selection window. In current sources, the list of folders is updated when the path changes; an unqualified name, such as `C:\Users\doo`, shows matching folders in the parent directory. Recent projects are not displayed in this window; conversations are available via `/resume`.

Tab moves focus from path to list to actions. Enter in a field moves focus to the list, Enter on a folder, or click moves inside it. Select the action **Open folder** to use the shown directory for the task. On the small screen, actions are selected using arrows in the “Actions: …” line. Esc or Ctrl+C cancels the selection. The task text is saved and not sent: send it with the following Enter. The executed command `/cwd` is cleared. The model is selected via `/model`, the connection is configured via `/settings`.

<a name="3-начните-с-изучения"></a>

## 3. Start by studying

```text
Explain the project structure. Find the entry point and the commands for running tests.
```

Then refine the task:

```text
Find the cause of the email validation error. Propose a fix before editing.
```

The more precise the expected result and the verification method, the easier it is to evaluate the assistant’s work.

<a name="4-проверьте-изменение"></a>

## 4. Check the change

When prompted to write, diff will appear; for a command - its text and working folder. **y** allows the action, **n / Esc** rejects. Ask to run the required test and show the final diff.

An authorized shell is not isolated from the system. Read the command before confirming; details - in [safety model](security.md).

A screenshot of the error can be added to the message using the **F10** key or pasted from the system buffer directly into the editor. [Photo in messages](interactive.md#photos-in-messages).

<a name="5-вернитесь-к-разговору"></a>

## 5. Get back to the conversation

`/resume` opens conversations of all projects, including those without a selected folder. Find the conversation you want and press Enter: ChiselCode will check and open the original project. `/clear` saves the current conversation and starts a new one, Ctrl+G returns to the home screen, and `/exit` closes the application.

Next: [commands and keys](interactive.md) · [if something doesn’t work](troubleshooting.md).

For the second account, use “Add connection” in `/settings` → “Connections” or `chisel setup --provider openai --profile openai-personal`. The settings are saved automatically; “Use connection” separately selects the profile for the conversation. When starting, select an account via `--profile`. [Connection management](providers.md#manage-connections); your own manifest is automatically added to the search for providers.
