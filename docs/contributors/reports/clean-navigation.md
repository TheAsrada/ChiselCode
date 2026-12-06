<a name="чистая-главная-горячие-клавиши-и-автоматическая-панель"></a>

# Clean home, hotkeys and automatic panel

[Participant Content](../README.md) · [Interactive Mode](../../interactive.md) · [Keys](../../keybindings.md) · [Panel Design](../../design/sidebar.md)

The change was included in [CLI 0.6.36](https://github.com/TheAsrada/ChiselCode/releases/tag/v0.6.36), published on October 19, 2026. Work done in `main`; original HEAD - `52392c5`.

<a name="изменение"></a>

## Change

The general input line no longer projects `status` contributions into the Background, LSP, Agents, and More buttons. This is one change for the main and all conversations, without filtering the text by title. Sources, counters, errors, revision and actions are available through the compact window F9 and **Menu → Service status**. External packages retain their SDK and previous actions.

F7 opens the assistant tree, F8 opens the existing owned navigation `/tasks`, F9 opens the list of services. F8 uses the same subscription/action revision and `ExtensionUiBinding` as the menu; The hotkey does not clear the draft and does not create a model/tool ​​query. Confirmations, settings, side responses, and other active windows retain input priority.

The reason for the lack of the right panel was in the global `sidebarMode`: the closure was transferred between screens and recorded in the settings. The visibility now belongs to the current `OpenTuiScreen`. Each time you enter a conversation, Auto is applied again, without intercepting input; on the main panel is hidden until explicitly opened. The selected section and conversation data retain its original owner. With a width of 120 columns, the panel is placed on the right; on a narrow terminal, an explicit Ctrl+B/F7 opens the drawer/fullscreen, keeping the chat visible during normal login.

The old `ui.sidebarMode` is compatible read and deleted when saving. Subject, accent, future fields, profiles and credentials are saved. The legacy input type is left as deprecated; the setting is no longer used by the application.

<a name="настоящие-кадры"></a>

## Real footage

![Home Obsidian without service buttons](../../assets/clean-navigation/obsidian-home.png)

![Paper chat with automatically opened panel](../../assets/clean-navigation/paper-chat.png)

All eight frames, their TXT/JSON and origin: [gallery](../../assets/clean-navigation/README.md). PNG - export native spans, without finishing the interface.

<a name="проверки"></a>

## Checks

- Linux, Bun 1.4.3: 62 pass in six files layout/config/navigation/sidebar; 15 pass in six files owner bindings, tabs, confirmations, side query, subagents, composition and production navigation. Additional isolation assertions F8/F9 in settings/side query passed in 10 tests of two files.
- Quick profile: 360 pass, 0 fail. Typecheck and lint passed; existing warnings were not disabled.
- Normal `runOpenTuiAgent` in Obsidian and Paper: clean home, F9, menu, external details, normal approval, real file entry, checkpoint and disposal. Separately, we went through the ordinary background fixture with F8 during busy main and F9 with the active command counter; external loader with saving draft/focus and executing the standard tool.
- CLI/SDK compiled and compiled UI harness of a regular application; native slots, F9, navigation, approval, file and checkpoint checked.

The first local run of LSP config stopped due to missing pinned test dependencies; After preparing `typescript-language-server@6.0.1` and `typescript@6.0.3`, the file passed through entirely. The two new checks initially looked at the dialog ID without the `-popup` suffix; IDs have been corrected. The external fixture used the wrong mock key name `escape`; replaced with the standard `ESCAPE` and added waiting for the window to close. Assertions were not skipped, production timeout did not change.

<a name="native-ci-перед-выпуском"></a>

## Native CI before release

Release source - `94dc1d18b394bf967e8271fa45eccdac8ac520c0`. [Quick CI](https://github.com/TheAsrada/ChiselCode/actions/runs/39230661133) and all four jobs [Native validation](https://github.com/TheAsrada/ChiselCode/actions/runs/39230683616) passed on the first run, without repetitions, changing deadlines or missing assertions. Native CI uses Bun 1.4.2.

| Check | Actual result | Job duration |
| --- | --- | ---: |
| Full source, Ubuntu | 1257 pass, 3 skip, 0 fail in 164 files; tests 327.52 s; typecheck/lint and 14 eval are successful | 380 s |
| Native Ubuntu | Installed npm package, compiled CLI and OpenTUI, MCP/skills in Settings, external UI extensions | 127 s |
| Native macOS | 312 pass, 3 skip, 0 fail in 40 files, 76.82 sec; installed/compiled smoke | 201 s |
| Native Windows | 314 pass, 1 skip, 0 fail in 40 files, 202.25 s; real NSIS updater and installed/compiled smoke | 632 s |

636 s passed from the start of Native workflow to the completion of the last job. This is the measured wait time, not the sum of runner minutes. The complete source set is completed once on Linux; Windows/macOS checked entire platform files and actual processes/delivery. Local native footage and compiled harness were filmed on Linux; Interactive operation in physical Windows/macOS terminals has not been manually tested.

Production `verify-release-ci.ts` confirmed all four jobs on the exact source before creating and sending the annotated tag `v0.6.36`. The tag and published assets were not overwritten.

<a name="выпуск-cli-0636"></a>

## Release CLI 0.6.36

[Release workflow](https://github.com/TheAsrada/ChiselCode/actions/runs/39232052168) rechecked the exact source tolerance and completed all six jobs successfully. Annotated tag `v0.6.36` points to `94dc1d18b394bf967e8271fa45eccdac8ac520c0`; GitHub API has verified its object. The release is published as latest, not draft/prerelease, with four installers and npm archive CLI/SDK.

All five published files have been downloaded. Dimensions and SHA-256 matched GitHub API; EXE/PKG/DEB/tgz formats have been checked using file signatures.

| Asset | Size, bytes | SHA-256 |
| --- | ---: | --- |
| `ChiselCode-Setup-0.6.36-linux-amd64.deb` | 37003622 | `870d660de8918d86e38e85d8dd6caf2e9d32d4b90d86c451fd66b95951372980` |
| `ChiselCode-Setup-0.6.36-macos-arm64.pkg` | 33357972 | `d55787a29831ee11e3303e1cb79dac41ee6f464aeb73874199a98c45679fb4fd` |
| `ChiselCode-Setup-0.6.36-macos-x64.pkg` | 35943470 | `91c9504c78ede223ee2132efd47aa43f56546edcabd3fffc9a3478a291cd434a` |
| `ChiselCode-Setup-0.6.36.exe` | 38727365 | `ea337a0baf56aba8a552c520f6146d7ad1488614ca36068e683701929dcb5cf6` |
| `chiselcode-0.6.36.tgz` | 5862100 | `7cca75a156dbb430dc9e2a60baa3366395514ea2d47079f4b9fb88de3bbb840a` |

The extracted published DEB and CLI, installed from the published npm archive into a separate temporary prefix, showed `0.6.36` and passed the real manifest/model/tool/persistence smoke with a local provider. `update --json` of the published binary received the current public release `0.6.36`, all five assets with SHA-256 and `updateAvailable: false`. Public SDK is imported separately (`API_VERSION=1`), declarations are present. All three bundled skills in DEB/npm matched the tag source byte byte.

npm installation under Node 24.19.0 completed with OpenTUI dependency engine warning about Node ≥26.4; launch and smoke are performed under the supported Bun 1.4.3. npm archive published in GitHub Release.

Release tested the launch of Windows x64, Linux x64 and macOS ARM64. macOS x64 is built, running on Intel has not been tested. Windows/macOS installers are not signed; GUI full installation wizard and physical terminals were not manually checked. These results were added as a separate documentation commit to `main`, without changing the release source, tag and assets.
