<a name="браузер-для-проверки-интерфейса"></a>

# Browser to test the interface

[Documentation](en/README.md) · [Permissions](permissions.md) · [Browser device](architecture/browser.md)

Embedded `builtin.browser` is available with CLI 0.6.59 on Linux x64. After installation or update, the extension is enabled unless you have previously disabled it explicitly. Chromium is only needed for actions on the live page.

<a name="открыть-локальное-приложение"></a>

## Open local application

1. Run the dev server on a loopback, for example on `127.0.0.1:5173`.
2. Add the address to the custom `config.json` (usually `~/.config/chiselcode/config.json` on Linux). Save the remaining fields of the file. The `browser.origins` list allows specific HTTP origins with a port.

   ```json
   {
     "schemaVersion": 2,
     "profiles": {},
     "browser": { "origins": ["http://127.0.0.1:5173"] }
   }
   ```

3. Open the project and execute `/browser` in OpenTUI. If Chromium is missing, switch to Build, select **Install Chromium** and confirm download. The command `/browser install` performs the same operation. [Linux requirements and cache](installation.md#browser-for-frontend-qa).
4. Enter URL in the **AAddress** field. **Open** shows the permission request with origin and action. You can also run `/browser open http://127.0.0.1:5173/`. The address `localhost` is normalized to `127.0.0.1`. For IPv6 use `http://[::1]:<порт>`.

In current sources, `/browser` immediately opens the panel even while the agent is responding. On a wide terminal, the panel is located to the right of the chat. On a narrow one, it is moved above the input and scrolled. `/browser open` and `/browser install` expand the panel and are executed in the queue of their tab. Action status, errors, and a link to the saved snapshot appear inside the panel.

Mouse or **Alt+U** moves focus to a panel element, **Tab / Shift+Tab** switches elements, **Esc** returns to chat. Repeated `/browser` or button **Hide** hides the panel. Button **Close** closes the selected Chromium tab. The browser closes the profile after the last tab, when closing a conversation, disabling an extension, or logging out. `/resume` opens history with a new browser profile on the first call.

The switch is located in **Settings → Extensions → Browser → Disable**. In the same card, select **Enable** to return. In `.chiselrc` you can specify `"browser": {"enabled": false}` or narrow the list to `browser.origins`. Removing an address from the allowed list closes the active profile for that address.

[Wide terminal 146 × 42](assets/browser/wide.png) · [Narrow terminal 72 × 34](assets/browser/narrow.png) · [Access error in panel](assets/browser/error.png).

<a name="проверить-и-повторить-сценарий"></a>

## Check and repeat the script

```text
Открой разрешённый локальный адрес. На телефоне и десктопе
заполни форму и отправь её. Проверь горизонтальное переполнение,
Console и Сеть. Исправь в проекте причину дефекта, обнови вкладку
и повтори тот же сценарий на обеих ширинах. Сравни наблюдения.
```

- Presets **Phone** (390 × 844), **Tablet** (768 × 1024), **Desktop** (1280 × 800) change viewport sizes in Chromium. The tool also takes on explicit dimensions.
- An accessibility snapshot shows items and current links to targets. When you change a document or update a photo, you will receive new links. A strict CSS selector must find one element.
- The **Console** and **Network** tabs show the latest events. The agent can read limited cursor logs, look for JS errors, and analyze computed styles, element borders, and overflow.
- **Snapshot** saves masked PNG. Viewport, element area or page within 1600 × 1200 are available. Preview appears if PNG fits within the panel limit. URI points to a private local file for up to 15 minutes or until the conversation is closed, whichever comes first.
- The profile supports tabs from one allowed origin. To change to another port, close the tabs of the current address. Subresources and WebSockets of another origin are blocked.
- Collected states and logs are available in Plan. In Build, active actions go through the usual confirmations. Headless uses the same tools, profiles and rules. [Permission modes](permissions.md).

<a name="передать-снимок-модели"></a>

## Send a photo to the model

By default the tool returns text and local PNG. If you want to allow snapshot transfer to the ChatGPT subscription model, add the desired connection ID to `browser.imageProfiles` in the custom `config.json`. The agent must request `modelImage: true` and the model catalog must declare support for `image`. Use `mask` with CSS selector for additional sensitive areas. In the response, `modelImage: "unavailable"` means that the model will receive a text result. Transmitting images via public Responses API is not enabled here.

Public addresses, HTTPS, headed Chromium and macOS/Windows are not yet available. In this mode, the page executes its JavaScript and can change the state of the allowed dev server. Open a test application with suitable data.
