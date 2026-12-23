import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  type BoxRenderable,
  RGBA,
  ScrollBoxRenderable,
  type TextareaRenderable,
} from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import { act } from "react";
import { extensionRecords } from "../../src/extensions/external/registry.js";
import { PackageManagementService } from "../../src/extensions/packages/service.js";
import { projectSessionStore } from "../../src/sessions/project-store.js";
import { THEME_TOKENS } from "../../src/themes/contracts.js";
import { THEMES } from "../../src/themes/palettes.js";
import { runOpenTuiAgent } from "../../src/ui/opentui-agent.js";
import { asciiTerminal } from "../../src/ui/theme-animation.js";
import {
  lastChatMessage,
  observedChatHistory,
} from "./observed-chat-history.js";

const directory = await mkdtemp(join(tmpdir(), "chisel-ui-creator-"));
for (const name of [
  "XDG_DATA_HOME",
  "XDG_CONFIG_HOME",
  "LOCALAPPDATA",
  "APPDATA",
])
  process.env[name] = join(directory, "home");
process.env.OPENAI_API_KEY = "ui-creator-fixture";
process.env.CHISEL_UI_IMPORTS = join(directory, "imports.txt");
const root = join(directory, "workspace");
await mkdir(root);
const winter = process.argv[2] === "winter";
const aurora = process.argv[2] === "aurora";
const composer = process.argv[2] === "composer";
const diagnostics = process.argv[2] === "diagnostics";
const originalPackage = composer
  ? process.env.CHISEL_ORIGINAL_COMPOSER
  : undefined;
const example = winter
  ? "winter"
  : aurora
    ? "aurora"
    : composer
      ? "refined-composer"
      : "workbench";
const archivedFiles = originalPackage
  ? ((await Bun.file(originalPackage).json()) as Record<string, string>)
  : undefined;
const manifest = JSON.parse(
  archivedFiles?.["chisel-extension.json"] ??
    (await readFile(
      resolve("examples/extensions", example, "chisel-extension.json"),
      "utf8",
    )),
);
if (diagnostics)
  Object.assign(manifest, {
    id: "personal.activation-diagnostics",
    displayName: "Проверка активации UI",
    description: "Кнопка и счётчик в каждой беседе",
    requires: ["ui.controls"],
    settings: {
      fields: [
        {
          name: "palette",
          type: "enum",
          label: "Палитра счётчика",
          default: "base",
          options: [
            { value: "base", label: "Базовая" },
            { value: "mint", label: "Мятная" },
          ],
        },
      ],
    },
  });
const moduleSource =
  archivedFiles?.["index.mjs"] ??
  (await readFile(
    resolve("examples/extensions", example, "index.mjs"),
    "utf8",
  ));
const importMarker = `import { appendFileSync } from "node:fs"; appendFileSync(process.env.CHISEL_UI_IMPORTS, "import\\n");\n`;
const instrumented = importMarker + moduleSource;
const module = composer
  ? instrumented
  : instrumented
      .replace(
        "const settings = await sdk.settings.read();",
        "const settings = await sdk.settings.read(); if (!settings.compact) ctx.ui.register({id:'fault',slot:'render',surfaces:['SidebarMenu'],scope:'workspace',title:'Сбой виджета',source:{snapshot(){throw Error('private fixture source failure')}}});",
      )
      .replace(
        "const actions = [",
        'ctx.tools.register(sdk.defineTool({ name: "save_note", description: "Сохранить заметку", effect: "workspace_write", inputSchema: {type:"object",properties:{},additionalProperties:false}, prepare(invocation) { return invocation.plan.writeText("mod-note.txt", "Заметка через UI расширения\\n"); }, execute(invocation) { return invocation.effects.run(); } }));\n    const actions = [{ id: "save", label: "Сохранить заметку", type: "tool", tool: "save_note" }, ',
      )
      .replace(
        '{ type: "button", label: "Сведения", action: { id: "details" } },',
        '{ type: "button", label: "Сведения", action: { id: "details" } }, { type: "button", label: "Сохранить заметку", action: { id: "save" } },',
      );
const files: Record<string, string> = archivedFiles ?? {
  "chisel-extension.json": JSON.stringify(manifest),
  "index.mjs": module,
};
if (aurora)
  files["lights.mjs"] = await readFile(
    resolve("examples/extensions", example, "lights.mjs"),
    "utf8",
  );
const composerDraft = "Привет, Composer!";
const diagnosticsDraft = "Черновик после отключения";
let firstDraft = "",
  finalDraft = "";
if (winter)
  files["theme.json"] = await readFile(
    resolve("examples/extensions/winter/theme.json"),
    "utf8",
  );
let adviceModule = "";
let calls = 0,
  failure: unknown;
const tool = (id: string, name: string, input: object) => ({
  index: 0,
  id,
  type: "function",
  function: { name, arguments: JSON.stringify(input) },
});
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  async fetch(request) {
    if (new URL(request.url).pathname.endsWith("/models"))
      return Response.json({
        data: [
          {
            id: "creator",
            context_window: winter ? 196608 : 65536,
            max_output_tokens: winter ? 32768 : 8192,
          },
        ],
      });
    try {
      const body = (await request.json()) as {
        messages: { role: string; content?: string }[];
      };
      const history = observedChatHistory(body.messages, "opentui");
      ++calls;
      const step = aurora && calls >= 3 ? calls - 1 : calls;
      let delta: object;
      if (step === 1) {
        assert.ok(
          JSON.stringify(body.messages).includes(
            "<name>extension-creator</name>",
          ),
        );
        delta = {
          tool_calls: [
            tool("load-creator", "load_skill", { name: "extension-creator" }),
          ],
        };
      } else if (winter && step === 2) {
        const skill =
          lastChatMessage(history, "tool", "load-creator").content ?? "";
        assert.match(skill, /draftDigest/);
        delta = {
          tool_calls: [
            tool("winter-draft", "create_extension", {
              operation: "preview",
              files,
              frame: { width: 130, height: 58 },
            }),
          ],
        };
      } else if (winter && (step === 3 || step === 4)) {
        const output =
          lastChatMessage(
            history,
            "tool",
            step === 3 ? "winter-draft" : "winter-revision",
          ).content ?? "";
        assert.match(output, /OpenTUI · theme.json/, output.slice(0, 300));
        assert.match(output, /через 512 мс: [1-9]/);
        assert.match(output, /Опишите задачу/);
        const draftDigest = output.match(/draftDigest: ([a-f0-9]{64})/)?.[1];
        assert.ok(draftDigest);
        assert.equal(
          await Bun.file(process.env.CHISEL_UI_IMPORTS!).exists(),
          false,
        );
        assert.equal((await extensionRecords()).length, 0);
        if (step === 3) {
          firstDraft = draftDigest;
          delta = {
            tool_calls: [
              tool("winter-revision", "create_extension", {
                operation: "preview",
                draftDigest,
                edits: [
                  { path: "theme.json", before: "#ff6788", after: "#ff4585" },
                ],
                frame: { width: 100, height: 32, atMs: 900 },
              }),
            ],
          };
        } else {
          finalDraft = draftDigest;
          assert.notEqual(finalDraft, firstDraft);
          assert.match(output, /100×32 · 900 мс/);
          delta = {
            tool_calls: [
              tool("create-extension", "create_extension", {
                operation: "install",
                draftDigest,
              }),
            ],
          };
        }
      } else if (winter && step === 5) {
        assert.ok(
          lastChatMessage(
            history,
            "tool",
            "create-extension",
          ).content?.includes(finalDraft),
        );
        delta = {
          content: "Расширение готово. Откройте Настройки → Расширения.",
        };
      } else if (aurora && calls === 3) {
        assert.match(
          lastChatMessage(history, "tool", "read-sdk").content ?? "",
          /interface ThemeAnimation/,
        );
        delta = {
          tool_calls: [tool("create-extension", "create_extension", { files })],
        };
      } else if (step === 2) {
        const skill = lastChatMessage(history, "tool", "load-creator").content;
        assert.ok(skill?.includes("# Extension Creator"));
        if (diagnostics) {
          // Run the documented package, with only the historical SDK mistakes introduced.
          const sample = skill?.match(/```js\n(export default [\s\S]+?)\n```/);
          assert.ok(sample, "No executable SDK example in the loaded skill");
          adviceModule = sample[1]!;
          files["README.md"] = "# Проверка активации UI\n";
          files["index.mjs"] =
            importMarker +
            adviceModule
              .replaceAll("counter-next", "oracle.next")
              .replace(
                'eventId: "oracle.next"',
                'eventId: "oracle.next", hotkey: "alt+o"',
              );
        }
        assert.ok(skill?.includes("themes.appearance"));
        delta = {
          tool_calls: aurora
            ? [
                tool("read-sdk", "load_skill", {
                  name: "extension-creator",
                  path: "references/sdk/themes",
                }),
              ]
            : [tool("create-extension", "create_extension", { files })],
        };
      } else if (step === 3) {
        const output =
          lastChatMessage(history, "tool", "create-extension").content ?? "";
        assert.ok(output.includes("установлено выключенным"));
        if (diagnostics)
          assert.match(output, /регистрации SDK.+source\.snapshot/s);
        delta = {
          content: "Расширение готово. Откройте Настройки → Расширения.",
        };
      } else if (aurora && step === 4) {
        assert.match(
          lastChatMessage(history, "user").content ?? "",
          /Обнови Аврору/,
        );
        delta = {
          tool_calls: [
            tool("update-extension", "create_extension", {
              operation: "update",
              id: manifest.id,
              baseDigest: (await extensionRecords()).find(
                (row) => row.id === manifest.id,
              )!.digest,
              files: {
                ...files,
                "chisel-extension.json": JSON.stringify({
                  ...manifest,
                  version: "1.1.0",
                }),
                "lights.mjs": files["lights.mjs"]!.replace(
                  "Северное сияние",
                  "Полярная звезда",
                ),
              },
            }),
          ],
        };
      } else if (aurora && step === 5) {
        assert.match(
          lastChatMessage(history, "tool", "update-extension").content ?? "",
          /Подготовлено обновление/,
        );
        delta = { content: "Обновление подготовлено." };
      } else {
        assert.ok(
          (diagnostics || (composer && !originalPackage)) && step === 4,
        );
        assert.equal(
          lastChatMessage(history, "user").content,
          diagnostics ? "Вторая беседа" : composerDraft,
        );
        delta = { content: "Проверочный текст получен." };
      }
      return new Response(
        `data: ${JSON.stringify({ id: "creator", choices: [{ index: 0, delta, finish_reason: !("tool_calls" in delta) ? "stop" : "tool_calls" }] })}\n\ndata: [DONE]\n\n`,
        { headers: { "Content-Type": "text/event-stream" } },
      );
    } catch (error) {
      failure = error;
      return Response.json(
        { error: { message: "Fixture assertion" } },
        { status: 500 },
      );
    }
  },
});
const configPath = join(directory, "config.json");
await writeFile(
  configPath,
  JSON.stringify({
    schemaVersion: 2,
    defaultProfileId: "fixture",
    profiles: {
      fixture: {
        providerId: "openai-compatible",
        defaultModel: "creator",
        baseUrl: `http://127.0.0.1:${server.port}/v1`,
      },
    },
    ui: {
      theme: process.env.CHISEL_CAPTURE_THEME ?? "obsidian",
    },
    lsp: { mode: "off", servers: {} },
    web: { enabled: false },
  }),
);
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const ui = await createTestRenderer({
  width: 130,
  height: 44,
  exitOnCtrlC: false,
});
let application: ReturnType<typeof runOpenTuiAgent> | undefined;
async function until(ready: () => boolean, label: string) {
  const deadline = Date.now() + 12000;
  while (Date.now() < deadline) {
    if (failure) throw failure;
    await act(async () => {
      await Bun.sleep(10);
      await ui.renderOnce();
    });
    if (ready()) return;
  }
  throw Error(`${label}\n${ui.captureCharFrame()}`);
}
async function key(
  name: string,
  modifiers?: { ctrl?: boolean; meta?: boolean },
) {
  await act(async () => ui.mockInput.pressKey(name, modifiers));
}
async function click(id: string) {
  await until(() => !!ui.renderer.root.findDescendantById(id), `Missing ${id}`);
  const node = ui.renderer.root.findDescendantById(id)!;
  let parent = node.parent;
  while (parent) {
    if (parent instanceof ScrollBoxRenderable) {
      const scroll = parent;
      await act(async () => {
        scroll.scrollChildIntoView(id);
        await ui.renderOnce();
      });
    }
    parent = parent.parent;
  }
  await until(() => {
    let ancestor = node.parent;
    while (ancestor) {
      if (
        ancestor instanceof ScrollBoxRenderable &&
        (node.y < ancestor.viewport.y ||
          node.y >= ancestor.viewport.y + ancestor.viewport.height)
      ) {
        ancestor.scrollChildIntoView(id);
        return false;
      }
      ancestor = ancestor.parent;
    }
    return (
      node.width > 0 &&
      node.height > 0 &&
      node.y >= 0 &&
      node.y < ui.renderer.height
    );
  }, `Target is not visible: ${id}`);
  await act(async () => {
    await ui.renderOnce();
    await ui.mockMouse.click(node.x + Math.min(1, node.width - 1), node.y);
  });
}
async function send(text: string) {
  await until(() => !!ui.renderer.currentFocusedEditor, "No editor");
  await act(async () => {
    await ui.mockInput.typeText(text);
    ui.mockInput.pressEnter();
  });
}
async function capture(name: string) {
  const output = process.env.CHISEL_CAPTURE_DIR;
  if (!output) return;
  await act(async () => ui.renderOnce());
  await mkdir(output, { recursive: true });
  await writeFile(join(output, `${name}.txt`), ui.captureCharFrame());
  const spans = ui.captureSpans();
  await writeFile(
    join(output, `${name}.json`),
    JSON.stringify({
      ...spans,
      lines: spans.lines.map((line) => ({
        spans: line.spans.map((span) => ({
          ...span,
          fg: span.fg.toInts(),
          bg: span.bg.toInts(),
        })),
      })),
    }),
  );
}
async function settings() {
  await key("t", { ctrl: true });
  await click("settings-route-extensions");
  await click(`extensions-item-${manifest.id}`);
}
async function prepareSource(path: string) {
  const editor = () => ui.renderer.currentFocusedEditor;
  await until(
    () => editor()?.id === "extensions-source",
    "Source field is not focused",
  );
  await act(async () => ui.mockInput.typeText(path));
  // The field scrolls horizontally when the path spans more terminal cells.
  await until(
    () => editor()?.plainText === path,
    "Source field did not receive the full path",
  );
  await click("extensions-prepare");
}
async function closeSettings() {
  for (
    let tries = 0;
    tries < 4 && ui.renderer.root.findDescendantById("settings-popup");
    tries++
  ) {
    await key("ESCAPE");
    await until(
      () => !ui.captureCharFrame().includes("Выполняется"),
      "Settings busy",
    );
    await act(async () => {
      await Bun.sleep(125);
      await ui.renderOnce();
    });
  }
  await until(
    () => !ui.renderer.root.findDescendantById("settings-popup"),
    "Settings still open",
  );
}
async function action(index: number) {
  await key("u", { meta: true });
  await until(
    () =>
      !!ui.renderer.root.findDescendantById("ui-composition-controls-popup"),
    "No UI action picker",
  );
  for (let i = 0; i < index; i++) await key("ARROW_DOWN");
  await key("RETURN");
}
async function verifyWinter() {
  await key("t", { ctrl: true });
  await click("settings-theme-extension:example.winter:hearth");
  await until(
    () => ui.captureCharFrame().includes("Тема сохранена"),
    "Тема не применена",
  );
  await closeSettings();
  await key("g", { ctrl: true });
  await act(async () => ui.renderer.resize(130, 58));
  const sky = () => ui.captureCharFrame().split("\n").slice(3, 12).join("");
  const ready = () =>
    !!ui.renderer.currentFocusedEditor &&
    !!ui.renderer.root.findDescendantById("home-backdrop") &&
    (asciiTerminal() ? /[#_^]/ : /[▘▝▀▖▌▞▛]/).test(sky());
  await until(ready, "Сцена не появилась после активации");
  assert.doesNotMatch(sky(), /ChiselCode/);
  function checkMask() {
    const field = ui.renderer.root.findDescendantById("home-backdrop")!;
    const content = ui.renderer.root.findDescendantById("home-content")!;
    const lines = (
      field as import("@opentui/core").TextRenderable
    ).plainText.split("\n");
    for (
      let row = content.y - field.y;
      row < content.y - field.y + content.height;
      row++
    ) {
      const left = content.x - field.x;
      assert.equal(
        lines[row]?.slice(left, left + content.width).trim(),
        "",
        "Сцена пересекает основное содержимое",
      );
    }
  }
  checkMask();
  const before = sky();
  await capture("winter-home");
  await until(() => ready() && before !== sky(), "Зимняя сцена не движется");
  await capture("winter-next");
  await act(async () => ui.mockInput.pasteBracketedText("Зимний черновик"));
  await act(async () => ui.renderer.resize(48, 22));
  await until(
    () =>
      !ui.renderer.root.findDescendantById("home-backdrop") &&
      ui.captureCharFrame().includes("<i> ChiselCode") &&
      ui.renderer.currentFocusedEditor?.plainText === "Зимний черновик",
    "Нет компактной главной с черновиком",
  );
  await act(async () => ui.renderer.resize(120, 40));
  await until(ready, "Фон не восстановился");
  assert.equal(ui.renderer.currentFocusedEditor?.plainText, "Зимний черновик");
  checkMask();
  await capture("winter-compact");
}
async function verifyAurora() {
  const frame = ui.captureCharFrame;
  const theme = "extension:" + manifest.id + ":north";
  await until(() => frame().includes("Помощники: 0/0"), "Панель не подключена");
  await action(0);
  await until(
    () => frame().includes("Фон: 0 · запросов: 0"),
    "Кнопка не работает",
  );
  await capture("aurora-panel");
  await key("t", { ctrl: true });
  await click("settings-theme-" + theme);
  await until(() => frame().includes("Тема сохранена"), "Тема не применена");
  assert.equal(JSON.parse(await readFile(configPath, "utf8")).ui.theme, theme);
  await capture("aurora-themes");
  await closeSettings();
  await key("g", { ctrl: true });
  const decoration = () =>
    ui.renderer.root.findDescendantById("theme-decoration");
  await until(
    () =>
      !!decoration() && !!ui.renderer.root.findDescendantById("welcome-logo"),
    "Логотип не отрисован",
  );
  const phase = () => frame().split("\n")[decoration()?.y ?? -1]?.trim();
  assert.equal(
    frame()
      .split("\n")
      .filter((line) => line.includes("ChiselCode")).length,
    1,
    "Повтор названия над логотипом",
  );
  assert.doesNotMatch(phase() ?? "", /ChiselCode/);
  await until(() => !!phase(), "Нет первого кадра");
  const sky = () => frame().split("\n").slice(2, 10).join("\n");
  const curtains = () => (asciiTerminal() ? /[#|+]/ : /[░▒▓┊]/).test(sky());
  await until(curtains, "Нет авторского фона");
  const skyColors = new Set(
    ui
      .captureSpans()
      .lines.slice(2, 10)
      .flatMap((line) =>
        line.spans
          .filter((span) => /[░▒▓┊#|+:]/.test(span.text))
          .map((span) => span.fg.toInts().join(",")),
      ),
  );
  assert.ok(skyColors.size > 3, "Занавеси должны содержать градиент");
  const before = phase(),
    initialSky = sky();
  await capture("aurora-home");
  await until(
    () => !!phase() && phase() !== before && curtains() && sky() !== initialSky,
    "Анимация остановилась",
  );
  assert.doesNotMatch(sky(), /[\u2801-\u28ff]/u);
  assert.match(frame(), /Опишите задачу/);
  await capture("aurora-next");
  await act(async () => ui.renderer.resize(46, 25));
  await until(
    () =>
      !ui.renderer.root.findDescendantById("home-backdrop") &&
      frame().includes("ChiselCode") &&
      !!ui.renderer.currentFocusedEditor,
    "Маленькое окно потеряло ввод",
  );
  await act(async () => ui.renderer.resize(130, 44));
  await until(curtains, "Фон не восстановлен");
  await key("ARROW_RIGHT", { meta: true });
  await until(
    () =>
      !decoration() &&
      (frame().includes("Помощники:") ||
        frame().includes("Фон: 0 · запросов:")),
    "Беседа не восстановлена",
  );
  await settings();
  await click("extensions-action-settings");
  await click("extensions-setting-calm");
  await until(() => frame().includes("Сохранено"), "Не сохранена настройка");
  await closeSettings();
  await until(
    () => frame().includes("Аврора · тихо"),
    "Новая ревизия не активирована",
  );
  await send("Обнови Аврору, переименуй тему в Полярную звезду");
  await until(
    () =>
      calls === 6 &&
      frame().includes("Обновление подготовлено.") &&
      !ui.renderer.root.findDescendantById("request-status"),
    "Нет ответа агента",
  );
  const packages = new PackageManagementService();
  assert.equal((await packages.status(manifest.id)).selected?.version, "1.0.0");
  await settings();
  await click("extensions-action-update");
  await until(
    () =>
      ui.renderer.currentFocusedEditor?.id === "extensions-source" &&
      !!ui.renderer.currentFocusedEditor.plainText.endsWith(".zip"),
    "Не предложен новый ZIP",
  );
  await click("extensions-prepare");
  await until(
    () => frame().includes("Новое содержимое"),
    "Нет проверки обновления",
  );
  await capture("aurora-review");
  await click("extensions-trust");
  await click("extensions-commit");
  await until(
    () =>
      frame().includes("Сейчас: Работает") &&
      frame().includes("1.1.0") &&
      !frame().includes("Выполняется"),
    "Обновление не применилось",
  );
  await closeSettings();
  await until(() => frame().includes("Аврора · тихо"), "Настройки потеряны");
  await key("t", { ctrl: true });
  await until(() => frame().includes("Полярная звезда"), "Тема не обновилась");
  await closeSettings();
  await send("/aurora");
  await until(
    () => frame().includes("Аврора · запросов в проекте"),
    "Команда не зарегистрирована",
  );
  await capture("aurora-command");
  await key("RETURN");
  await until(
    () => !ui.renderer.root.findDescendantById("command-feedback-popup"),
    "Не закрыт результат команды",
  );
  await settings();
  await click("extensions-action-disable");
  await until(
    () => frame().includes("Сейчас: Выключено"),
    "Отключение не выполнено",
  );
  await closeSettings();
  await key("g", { ctrl: true });
  await until(
    () =>
      !!ui.renderer.root.findDescendantById("welcome") &&
      !decoration() &&
      !frame().includes("Аврора · тихо"),
    "Не очищена тема",
  );
  const builtin = () => /[\u2801-\u28ff]/u.test(sky());
  await until(builtin, "Не восстановлен встроенный фон");
  const oldSky = sky();
  await until(() => builtin() && sky() !== oldSky, "Встроенный фон остановлен");
  await capture("aurora-fallback");
  assert.equal(JSON.parse(await readFile(configPath, "utf8")).ui.theme, theme);
}
async function verifyWorkbench() {
  const feedback = () =>
    ui.renderer.root.findDescendantById("command-feedback-popup");
  const closeFeedback = async () => {
    await key("RETURN");
    await until(() => !feedback(), "Окно результата не закрылось");
  };
  await until(
    () =>
      ui.captureCharFrame().includes("Фон: 0") &&
      ui.captureCharFrame().includes("Ответ агента"),
    "Custom surfaces absent",
  );
  await capture("live-workbench");
  await key("g", { ctrl: true });
  await until(
    () =>
      !!ui.renderer.root.findDescendantById("welcome") &&
      ui.captureCharFrame().includes("[i] Мой рабочий стол"),
    "Custom home logo absent",
  );
  assert.ok(ui.captureCharFrame().includes("ChiselCode"));
  await capture("custom-home");
  await key("ARROW_RIGHT", { meta: true });
  await until(
    () =>
      !ui.renderer.root.findDescendantById("welcome") &&
      ui.captureCharFrame().includes("Фон: 0"),
    "Conversation not restored",
  );
  await action(0);
  await until(
    () => ui.captureCharFrame().includes("включено без перезапуска"),
    "View button failed",
  );
  await key("ESCAPE");
  await until(
    () => !ui.renderer.root.findDescendantById("extension-details-popup"),
    "View not closed",
  );
  await action(1);
  await until(
    () => !!ui.renderer.root.findDescendantById("approval-popup"),
    "UI write bypassed approval",
  );
  await capture("protected-approval");
  await click("approval-deny");
  await until(
    () => !!feedback() && ui.captureCharFrame().includes("PERMISSION_DENIED"),
    "Denied action did not settle",
  );
  assert.equal(await Bun.file(join(root, "mod-note.txt")).exists(), false);
  await closeFeedback();
  assert.doesNotMatch(ui.captureCharFrame(), /PERMISSION_DENIED/);
  await action(1);
  await until(
    () => !!ui.renderer.root.findDescendantById("approval-popup"),
    "No repeat approval",
  );
  await click("approval-approve");
  await until(
    () => !!feedback() && ui.captureCharFrame().includes("Результат команды"),
    "Approved action did not settle",
  );
  assert.equal(
    await readFile(join(root, "mod-note.txt"), "utf8"),
    "Заметка через UI расширения\n",
  );
  await closeFeedback();
  assert.equal(calls, 3);
  await act(async () => {
    ui.renderer.resize(46, 25);
    await ui.renderOnce();
  });
  await capture("narrow-workbench");
  await act(async () => {
    ui.renderer.resize(130, 44);
    await ui.renderOnce();
  });
  await settings();
  await click("extensions-action-settings");
  await until(
    () => !!ui.renderer.root.findDescendantById("extensions-setting-title"),
    "No mod settings",
  );
  // The existing boolean field persists and updates the mounted UI automatically.
  await click("extensions-setting-compact");
  await until(
    () => ui.captureCharFrame().includes("Сохранено"),
    "Settings require restart",
  );
  await closeSettings();
  await until(
    () =>
      !ui.captureCharFrame().includes("Ответ агента") &&
      ui.captureCharFrame().includes("Фон: 0"),
    "Fresh settings snapshot not used",
  );
  assert.equal(
    await readFile(process.env.CHISEL_UI_IMPORTS!, "utf8"),
    "import\n",
    "ESM module evaluated once",
  );
  await until(
    () => ui.captureCharFrame().includes("сохранён стандартный вид"),
    "Provider fallback invisible",
  );
  await capture("provider-fallback");
  await settings();
  await click("extensions-action-disable");
  await closeSettings();
  await until(
    () => !ui.captureCharFrame().includes("Фон: 0"),
    "Disable did not restore native UI",
  );
  await capture("disabled-restored");
  assert.equal(calls, 3);
}
async function verifyComposer() {
  const editor = () =>
    ui.renderer.root.findDescendantById("prompt-editor") as
      | TextareaRenderable
      | undefined;
  const focused = () =>
    !!editor() && ui.renderer.currentFocusedEditor === editor();
  if (originalPackage) {
    await until(
      () =>
        ui.captureCharFrame().includes("composer-wrapper · Composer · SDK:") &&
        focused(),
      "Original package did not fall back to the standard composer",
    );
    assert.ok(ui.captureCharFrame().includes("style.padding"));
    assert.ok(ui.captureCharFrame().includes("style.border"));
    assert.ok(
      ui.captureCharFrame().includes("PromptHints · SDK: style.padding"),
    );
    assert.ok(ui.captureCharFrame().includes("Опишите задачу"));
    await capture("original-fallback");
    return;
  }
  await until(
    () =>
      ui.captureCharFrame().includes("Refined Composer") &&
      ui.captureCharFrame().includes("С чем помочь?") &&
      focused(),
    "Native Composer styling or focus did not apply",
  );
  assert.match(ui.captureCharFrame(), /╭[^\n]*Refined Composer/);
  assert.ok(!ui.captureCharFrame().includes("сохранён стандартный вид"));
  await capture("composer-enabled");
  await act(async () => ui.renderer.resize(46, 25));
  await until(
    () => ui.captureCharFrame().includes("С чем помочь?") && focused(),
    "Composer styling or focus disappeared on a narrow terminal",
  );
  await capture("composer-narrow");
  await act(async () => ui.renderer.resize(130, 44));
  await act(async () => {
    ui.mockInput.typeText("Привет, Compose!");
    ui.mockInput.pressArrow("left");
    ui.mockInput.typeText("r");
  });
  await until(
    () => editor()?.plainText === composerDraft,
    "Native cursor edit failed",
  );
  await key("RETURN");
  await until(
    () =>
      calls === 4 &&
      ui.captureCharFrame().includes("Проверочный текст получен.") &&
      focused(),
    "Native Composer failed to send the exact text",
  );
  await act(async () => {
    ui.mockInput.typeText("Черновик");
    ui.mockInput.pressArrow("left");
  });
  await until(() => editor()?.plainText === "Черновик", "No draft to preserve");
  const cursor = editor()!.cursorOffset;
  await settings();
  await click("extensions-action-disable");
  await closeSettings();
  await until(
    () =>
      /╭[^\n]*Черновик/.test(ui.captureCharFrame()) &&
      !ui.captureCharFrame().includes("Refined Composer") &&
      focused(),
    "Disable did not restore the native view and focus",
  );
  assert.equal(editor()!.plainText, "Черновик");
  assert.equal(editor()!.cursorOffset, cursor);
  await capture("composer-disabled");
  await act(async () => ui.mockInput.typeText("!"));
  await until(
    () => editor()?.plainText === "Чернови!к",
    "Native editing after disable failed",
  );
}
async function verifyDiagnostics() {
  const frame = ui.captureCharFrame;
  const ready = () =>
    !ui.renderer.root.findDescendantById("extensions-commit") &&
    !frame().includes("Выполняется");
  const expectFailure = async (issue: string, name: string) => {
    await until(
      () =>
        ready() &&
        frame().includes("Ошибка активации") &&
        frame().includes(issue),
      `Activation diagnostic missing: ${issue}`,
    );
    assert.doesNotMatch(frame(), /перезапуск|fixture-private-message/);
    assert.match(frame(), /Обновить из файла/);
    await capture(name);
    await closeSettings();
    await until(
      () => !!ui.renderer.currentFocusedEditor && !frame().includes("Count:"),
      "Failed activation left a visible contribution or took native focus",
    );
    await settings();
  };
  const update = async (version: string, source: string) => {
    const path = join(directory, "update");
    await mkdir(path, { recursive: true });
    await writeFile(
      join(path, "chisel-extension.json"),
      JSON.stringify({ ...manifest, version }),
    );
    await writeFile(join(path, "index.mjs"), source);
    await click("extensions-action-update");
    await prepareSource(path);
    await until(
      () =>
        !!ui.renderer.root.findDescendantById("extensions-commit") &&
        frame().includes("Новое содержимое"),
      "No update review for the new digest",
    );
    await click("extensions-trust");
    await click("extensions-commit");
  };
  await expectFailure("ctx.ui.on.id", "activation-event-id");
  await update(
    "1.0.1",
    adviceModule.replace(
      'eventId: "counter-next"',
      'eventId: "counter-next", hotkey: "alt+o"',
    ),
  );
  await expectFailure("actions[].hotkey", "activation-action-hotkey");
  await update(
    "1.0.2",
    adviceModule.replace(
      "ctx.add({ dispose() { conversations.clear(); } });",
      "ctx.add(() => conversations.clear());",
    ),
  );
  await expectFailure("ctx.add принимает", "activation-disposable");
  await update(
    "1.0.3",
    adviceModule
      .replace("    ctx.ui.register({", "    ctx.add(ctx.ui.register({")
      .replace(
        "    });\n    ctx.add({ dispose()",
        "    }));\n    ctx.add({ dispose()",
      ),
  );
  await expectFailure("ctx.add принимает", "activation-register-void");
  const corrected = adviceModule
    .replace("({ manifest })", "({ manifest, sdk })")
    .replace(
      "activate(ctx) {",
      "async activate(ctx) {\n    const {palette} = await sdk.settings.read();",
    )
    .replace(
      "Count: ${count}",
      'Count: ${count}${palette === "mint" ? " · Мятная" : ""}',
    );
  await update("1.0.4", corrected);
  await until(
    () => ready() && frame().includes("Сейчас: Работает"),
    "Fixed package did not activate",
  );
  assert.doesNotMatch(frame(), /перезапуск|Ошибка активации/);
  await capture("activation-updated");
  const packages = new PackageManagementService();
  assert.equal((await packages.status(manifest.id)).selected?.version, "1.0.4");
  await assert.rejects(
    () => packages.prepareInstall(join(directory, "update")),
    /id уже установлен/,
  );
  const invalid = JSON.stringify({ ...manifest, version: "1.0.5" }).replace(
    '"type":"enum"',
    '"type":"select"',
  );
  await writeFile(join(directory, "update", "chisel-extension.json"), invalid);
  await assert.rejects(
    () => packages.prepareUpdate(manifest.id, join(directory, "update")),
    /enum/,
  );
  assert.equal((await packages.status(manifest.id)).selected?.version, "1.0.4");
  await click("extensions-action-settings");
  await click("extensions-setting-palette");
  await key("ARROW_DOWN");
  await key("RETURN");
  await until(
    () =>
      frame().includes("Палитра счётчика: mint") &&
      frame().includes("Сохранено"),
    "Enum setting did not save",
  );
  await capture("activation-enum");
  await closeSettings();
  await until(
    () => frame().includes("Count: 0 · Мятная"),
    "Saved enum did not affect the live UI",
  );
  await settings();
  await update(
    "1.0.5",
    corrected.replace(
      "conversations.clear(); } });",
      'conversations.clear(); } }); throw new Error("fixture-private-message\\x1b]8;;private\\x07");',
    ),
  );
  await until(
    () =>
      ready() &&
      frame().includes("Сейчас: Работает") &&
      frame().includes("Возврат после ошибки версии 1.0.5") &&
      frame().includes("Проверьте функцию activate"),
    "Update failure lost the known reason or the working package",
  );
  assert.doesNotMatch(frame(), /перезапуск|fixture-private-message/);
  assert.equal((await packages.status(manifest.id)).selected?.version, "1.0.4");
  await capture("activation-rollback");
  await closeSettings();
  const count = (value: number) => frame().includes(`Count: ${value} · Мятная`);
  await until(
    () => count(0) && !!ui.renderer.currentFocusedEditor,
    "Fixed panel missing",
  );
  await key("o", { meta: true });
  assert.ok(count(0), "Alt+O must not dispatch in the native editor");
  const rows = frame().split("\n");
  const row = rows.findIndex((line) => line.includes("Next [alt+o]"));
  assert.ok(row >= 0);
  await act(async () =>
    ui.mockMouse.click(rows[row]!.indexOf("Next [alt+o]"), row),
  );
  await until(() => count(1), "Click did not dispatch the event");
  await key("o", { meta: true });
  await until(() => count(2), "Alt+O with button focus did not dispatch");
  await capture("activation-focused-hotkey");
  await key("ESCAPE");
  await click("new-session");
  await until(
    () => !!ui.renderer.root.findDescendantById("welcome"),
    "New chat screen did not open",
  );
  await send("Вторая беседа");
  await until(
    () =>
      calls === 4 && count(0) && frame().includes("Проверочный текст получен."),
    "New conversation did not get independent UI state",
  );
  await capture("activation-second-conversation");
  await key("ARROW_LEFT", { meta: true });
  await until(() => count(2), "First conversation state was lost");
  const editor = () =>
    ui.renderer.currentFocusedEditor as TextareaRenderable | undefined;
  await until(
    () => editor()?.id === "prompt-editor",
    "Native editor did not recover focus",
  );
  await act(async () => ui.mockInput.typeText(diagnosticsDraft));
  await until(
    () => editor()?.plainText === diagnosticsDraft,
    "No draft to preserve",
  );
  await settings();
  await click("extensions-action-disable");
  await closeSettings();
  await until(
    () =>
      !frame().includes("Count:") && editor()?.plainText === diagnosticsDraft,
    "Disable did not preserve the native draft",
  );
  await capture("activation-disabled");
}

async function verifyStandardEnable() {
  const id = "fixture.live-standard";
  const author = join(directory, "standard");
  const marker = join(directory, "standard-owners.txt");
  const packages = new PackageManagementService();
  await mkdir(author);
  const colors = Object.fromEntries(
    THEME_TOKENS.map((token) => [token, THEMES.paper[token]]),
  );
  const writeCandidate = async (
    version: string,
    label: string,
    fails = false,
  ) => {
    await writeFile(
      join(author, "chisel-extension.json"),
      JSON.stringify({
        schemaVersion: 1,
        id,
        version,
        apiVersion: 1,
        entry: "index.mjs",
        displayName: "Палитра T008",
      }),
    );
    await writeFile(
      join(author, "index.mjs"),
      `
    import { appendFileSync } from "node:fs";
    const marker = ${JSON.stringify(marker)};
    export default ({ manifest }) => ({
      id: manifest.id, version: manifest.version, entry: manifest.entry, apiVersion: 1,
      themes: [{ id: "paper", name: ${JSON.stringify(label)}, description: "Светлая тестовая палитра", variant: "light", colors: ${JSON.stringify(colors)} }],
      activate(ctx) {
        appendFileSync(marker, "activate\\n");
        ctx.add({ dispose() { appendFileSync(marker, "dispose\\n"); } });
        ctx.commands.register({ name: "t008", description: "Команда T008", parse: (text) => text,
          execute: () => ({ output: "T008: команда " + manifest.version }) });
        ${fails ? 'throw Error("standard activation fixture");' : ""}
      }
    });\n`,
    );
  };
  await writeCandidate("1.0.0", "Палитра T008");
  const frame = ui.captureCharFrame;
  const editor = () =>
    ui.renderer.currentFocusedEditor as TextareaRenderable | undefined;
  const originalDraft = editor()!.plainText;
  const cursor = editor()!.cursorOffset;
  const catalog = async () => {
    await key("t", { ctrl: true });
    await click("settings-route-extensions");
  };
  await catalog();
  await click("extensions-install");
  await prepareSource(author);
  await click("extensions-commit");
  await until(
    () =>
      frame().includes("Установлено выключенным") &&
      frame().includes("Палитра T008"),
    "Standard installation was not passive",
  );
  assert.equal(await Bun.file(marker).exists(), false);
  await capture("standard-installed");
  await click("extensions-action-trust");
  await click("extensions-trust");
  await click("extensions-commit");
  await until(
    () => frame().includes("Сейчас: Работает"),
    "New standard package did not activate in the conversation",
  );
  assert.doesNotMatch(frame(), /Нужен перезапуск/);
  assert.equal(await readFile(marker, "utf8"), "activate\n");
  await capture("standard-enabled");
  await closeSettings();
  await key("t", { ctrl: true });
  await click(`settings-theme-extension:${id}:paper`);
  await until(
    () => frame().includes("Тема сохранена"),
    "Shared palette could not be selected",
  );
  const popup = ui.renderer.root.findDescendantById(
    "settings-popup",
  ) as BoxRenderable;
  assert.deepEqual(
    popup.backgroundColor.toInts(),
    RGBA.fromHex(THEMES.paper.surface).toInts(),
  );
  assert.equal(
    JSON.parse(await readFile(configPath, "utf8")).ui.theme,
    `extension:${id}:paper`,
  );
  await capture("standard-palette");
  await closeSettings();
  await until(
    () => editor()?.plainText === originalDraft,
    "Live enable disturbed the draft",
  );
  assert.equal(editor()!.cursorOffset, cursor);
  await catalog();
  await click(`extensions-item-${id}`);
  const review = async () => {
    await click("extensions-action-update");
    await prepareSource(author);
    await until(
      () => frame().includes("Новое содержимое"),
      "No standard digest review",
    );
  };
  const commit = async () => {
    await click("extensions-trust");
    await click("extensions-commit");
  };
  await writeCandidate("1.0.1", "Мята T008");
  await review();
  await capture("standard-review");
  await key("ESCAPE");
  assert.equal((await packages.status(id)).selected?.version, "1.0.0");
  assert.equal(await readFile(marker, "utf8"), "activate\n");
  await closeSettings();
  await catalog();
  await click(`extensions-item-${id}`);
  await review();
  await commit();
  await until(
    () =>
      frame().includes("Последняя рабочая версия · 1.0.1") &&
      !frame().includes("Выполняется"),
    "Standard update needs to replace the running version",
  );
  assert.match(frame(), /Сейчас: Работает/);
  assert.doesNotMatch(frame(), /Нужен перезапуск/);
  assert.equal(await readFile(marker, "utf8"), "activate\ndispose\nactivate\n");
  await capture("standard-updated");
  await closeSettings();
  await key("t", { ctrl: true });
  await until(
    () => frame().includes("Мята T008"),
    "Updated palette missing in the same process",
  );
  await closeSettings();
  await catalog();
  await click(`extensions-item-${id}`);
  await writeCandidate("1.0.2", "Неудачная палитра T008", true);
  await review();
  await commit();
  await until(
    () =>
      frame().includes("Возврат после ошибки версии 1.0.2") &&
      !frame().includes("Выполняется"),
    "Failed standard update did not roll back",
  );
  assert.match(frame(), /Сейчас: Работает/);
  assert.equal((await packages.status(id)).selected?.version, "1.0.1");
  const afterRollback =
    "activate\ndispose\nactivate\ndispose\nactivate\ndispose\nactivate\n";
  assert.equal(await readFile(marker, "utf8"), afterRollback);
  await capture("standard-rollback");
  await click("extensions-action-disable");
  await until(
    () =>
      frame().includes("Сейчас: Выключено") && !frame().includes("Выполняется"),
    "Standard package did not disable",
  );
  assert.equal(await readFile(marker, "utf8"), afterRollback + "dispose\n");
  await closeSettings();
  await key("t", { ctrl: true });
  assert.ok(
    !ui.renderer.root.findDescendantById(
      `settings-theme-extension:${id}:paper`,
    ),
  );
  await closeSettings();
  await catalog();
  await click(`extensions-item-${id}`);
  await click("extensions-action-enable");
  await until(
    () =>
      frame().includes("Сейчас: Работает") && !frame().includes("Выполняется"),
    "Previously disabled standard package did not reactivate",
  );
  assert.equal(
    await readFile(marker, "utf8"),
    afterRollback + "dispose\nactivate\n",
  );
  await closeSettings();
  await until(
    () => editor()?.plainText === originalDraft,
    "Re-enable lost the draft",
  );
  assert.equal(editor()!.cursorOffset, cursor);
  await key("a", { ctrl: true });
  await key("k", { ctrl: true });
  await send("/t008");
  await until(
    () => frame().includes("T008: команда 1.0.1"),
    "Updated command did not run in the current conversation",
  );
  await capture("standard-command");
}
try {
  await act(async () => {
    application = runOpenTuiAgent(
      { cwd: root, configPath, allow: "create_extension" },
      undefined,
      false,
      false,
      undefined,
      async () => ui.renderer,
    );
    void application.catch((error) => {
      failure = error;
    });
  });
  await send(
    winter
      ? "Создай зимнюю тему и проверь её"
      : aurora
        ? "Создай тему с анимированным логотипом, панелью помощников и командой /aurora"
        : diagnostics
          ? "Сделай расширение с кнопкой в беседе."
          : composer
            ? "Оформи строку ввода и сохрани её штатное поведение."
            : "Создай расширение: панель над вводом, мой логотип и компактные ответы, с кнопкой сохранения заметки.",
  );
  await until(
    () =>
      calls === (winter ? 5 : aurora ? 4 : 3) &&
      ui.captureCharFrame().includes("Расширение готово") &&
      !ui.renderer.root.findDescendantById("request-status"),
    "Creation did not finish",
  );
  const record = (await extensionRecords()).find(
    (record) => record.id === manifest.id,
  );
  assert.ok(record);
  if (winter) assert.equal(record.digest, finalDraft);
  assert.equal(record.enabled, false);
  assert.equal(record.approvedAt, undefined);
  assert.equal(await Bun.file(process.env.CHISEL_UI_IMPORTS!).exists(), false);
  await settings();
  await capture("created-disabled");
  await click("extensions-action-trust");
  await click("extensions-trust");
  await click("extensions-commit");
  if (diagnostics) {
    await verifyDiagnostics();
    await verifyStandardEnable();
  } else {
    await until(
      () => ui.captureCharFrame().includes("Работает"),
      "Live enable did not activate",
    );
    if (!originalPackage)
      assert.equal(
        await readFile(process.env.CHISEL_UI_IMPORTS!, "utf8"),
        "import\n",
      );
    await capture("enabled-settings");
    await closeSettings();
    if (winter) await verifyWinter();
    else if (aurora) await verifyAurora();
    else if (composer) await verifyComposer();
    else await verifyWorkbench();
  }
  const saved = await projectSessionStore(root);
  const sessions = await Promise.all(
    (await saved.list()).map(({ id }) => saved.load(id)),
  );
  assert.ok(
    sessions.some(
      (session) =>
        session.runtime?.invocations["create-extension"]?.state === "succeeded",
    ),
  );
  console.log(
    `Extension creator OpenTUI: ${
      winter
        ? "draft previews, revision and confirmed theme activation verified"
        : aurora
          ? "unified theme, controls, live settings and reviewed update verified"
          : diagnostics
            ? "activation diagnostics, live UI and standard update, rollback, theme, command and draft verified"
            : originalPackage
              ? "original Composer fallback verified"
              : composer
                ? "Composer live style, native input, submit and disable verified"
                : "workbench settings, approved and denied UI writes, narrow layout and disable verified"
    }`,
  );
} finally {
  if (application)
    await act(async () => {
      process.emit("SIGTERM");
      await application?.catch(() => {});
    });
  server.stop(true);
  ui.renderer.destroy();
  await rm(directory, { recursive: true, force: true });
}
