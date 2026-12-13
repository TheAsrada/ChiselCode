import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  type ImageRenderable,
  resolveImageRenderProtocol,
  type TerminalCapabilities,
} from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import { act } from "react";
import { browserInstallState } from "../../src/browser/install.js";
import { projectSessionStore } from "../../src/sessions/project-store.js";
import { createSession } from "../../src/sessions/store.js";
import { runOpenTuiAgent } from "../../src/ui/opentui-agent.js";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const selectProtocol = (caps: Partial<TerminalCapabilities>, pixels = true) =>
  resolveImageRenderProtocol("auto", caps as TerminalCapabilities, pixels);
assert.equal(selectProtocol({ kitty_graphics: true }), "kitty");
assert.equal(selectProtocol({ sixel: true }), "sixel");
assert.equal(selectProtocol({ sixel: true }, false), "blocks");
assert.equal(
  selectProtocol({ kitty_graphics: true, multiplexer: "tmux" }),
  "blocks",
);
assert.equal(
  await browserInstallState(),
  "ready",
  "Prepare Chromium in the fixture's XDG_DATA_HOME.",
);
const directory = await mkdtemp("/tmp/chisel-browser-ui-");
const root = join(directory, "frontend"),
  configPath = join(directory, "config.json");
await mkdir(root);
let tapped = 0,
  typed = 0;
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    if (new URL(request.url).pathname === "/tap") {
      tapped++;
      return new Response("OK");
    }
    if (new URL(request.url).pathname === "/type") {
      typed++;
      return new Response("OK");
    }
    return new Response(
      `<!doctype html><title>Заказ · QA</title>
      <meta name="viewport" content="width=device-width">
      <style>
      *{box-sizing:border-box}body{margin:0;background:#e6edf9;color:#162344;font:18px sans-serif}
      header{height:96px;background:#152b58;color:white;padding:32px;text-align:center;font-size:26px}
      main{max-width:620px;margin:24px auto;padding:24px;background:white;border-radius:20px}
      h1{font-size:30px;margin:0 0 24px}label,button,input{display:block;width:100%}
      input{height:48px;margin:8px 0 16px}
      button{color:white;background:#2352c7;font:bold 20px sans-serif;height:72px;border:0;border-radius:12px}
      p{background:#88edce;padding:22px;border-radius:12px;margin:0 0 18px}
      </style>
      <header>Мастерская · заказ</header><main><h1>Доставка</h1>
      <p>Самовывоз · бесплатно</p>
      <form><label>Контакт <input autocomplete="off" aria-label="Контакт"></label>
      <button>Сохранить</button></form>
      <script>const field=document.querySelector('input');
      document.forms[0].onsubmit=e=>{e.preventDefault();field.focus();fetch('/tap')};
      field.oninput=()=>fetch('/type')</script></main>`,
      { headers: { "content-type": "text/html; charset=utf-8" } },
    );
  },
});
await writeFile(
  configPath,
  JSON.stringify({
    schemaVersion: 2,
    profiles: {},
    browser: { origins: [] },
    ui: { theme: "obsidian", motion: "reduced" },
    lsp: { mode: "off", servers: {} },
  }),
);
const session = createSession(root, "openai", "fixture");
session.mode = "build";
session.title = "Проверка формы заказа";
session.messages = [
  {
    role: "user",
    content: [
      { type: "text", text: "Проверь форму заказа на телефонном viewport." },
    ],
  },
  {
    role: "assistant",
    content: [
      {
        type: "text",
        text: "Проверю состояние формы и горизонтальное переполнение.",
      },
    ],
  },
];
await (await projectSessionStore(root)).save(session);
const ui = await createTestRenderer({
  width: 146,
  height: 42,
  exitOnCtrlC: false,
});
let app: ReturnType<typeof runOpenTuiAgent> | undefined;
const frame = () =>
  act(async () => {
    await ui.renderOnce();
  });
async function until(check: () => boolean, label: string) {
  const deadline = Date.now() + 15_000;
  while (!check()) {
    assert.ok(Date.now() < deadline, `${label}\n${ui.captureCharFrame()}`);
    await act(async () => {
      await Bun.sleep(15);
      await ui.renderOnce();
    });
  }
  await frame();
}
const node = (id: string) => ui.renderer.root.findDescendantById(id);
const address = () =>
  node(
    "extension-builtin.browser/browser-address/pane:builtin.browser/browser",
  );
const prompt = () => node("prompt-editor");
const browserFeedback = () =>
  node("extension-feedback-builtin.browser/browser");
function present<T>(item: T | undefined): T {
  assert.ok(item);
  return item;
}
async function command(value: string) {
  await act(async () => {
    const editor = prompt();
    if (editor) await ui.mockMouse.click(editor.x + 1, editor.y);
  });
  await until(
    () => ui.renderer.currentFocusedEditor?.id === "prompt-editor",
    "Ввод команды не готов",
  );
  await act(async () => {
    await ui.mockInput.pasteBracketedText(value);
  });
  await until(
    () => ui.captureCharFrame().includes(value),
    "Черновик команды не показан",
  );
  await act(async () => {
    ui.mockInput.pressEnter();
  });
  await frame();
}
async function key(name: string, ctrl = false, meta = false) {
  await act(async () => ui.mockInput.pressKey(name, { ctrl, meta }));
  await frame();
}
type RenderNode = NonNullable<ReturnType<typeof node>>;
function label(value: string, within: RenderNode = ui.renderer.root) {
  type Node = RenderNode;
  function find(item: Node): Node | undefined {
    if (
      "plainText" in item &&
      typeof item.plainText === "string" &&
      item.plainText.trim() === value
    )
      return item;
    for (const child of item.getChildren()) {
      const matching = find(child as Node);
      if (matching) return matching;
    }
  }
  return find(within);
}
async function choose(value: string) {
  await key("u", false, true);
  const popup = () => node("ui-composition-controls-popup");
  const target = () =>
    popup() ? label(`Браузер · ${value}`, present(popup())) : undefined;
  await until(() => {
    const row = target();
    const bounds = popup();
    return (
      !!row &&
      !!bounds &&
      row.height > 0 &&
      row.y >= bounds.y &&
      row.y < bounds.y + bounds.height
    );
  }, `Нет доступного действия ${value}`);
  const row = present(target());
  await act(async () => {
    await ui.mockMouse.click(row.x + 2, row.y);
  });
  await until(() => !popup(), `Действие ${value} не выбрано`);
}
async function capture(name: string) {
  const dir = process.env.CHISEL_BROWSER_CAPTURES;
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  const spans = ui.captureSpans();
  await writeFile(
    join(dir, `${name}.json`),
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

try {
  await act(async () => {
    app = runOpenTuiAgent(
      { cwd: root, configPath, mode: "build" },
      session,
      false,
      false,
      undefined,
      async () => ui.renderer,
    );
  });
  await until(
    () =>
      ui.renderer.currentFocusedEditor?.id === "prompt-editor" &&
      ui.captureCharFrame().includes("Проверь форму заказа"),
    "Чат не готов",
  );
  if (ui.captureCharFrame().includes("ПАНЕЛЬ СЕАНСА")) await key("b", true);
  await until(
    () => !ui.captureCharFrame().includes("ПАНЕЛЬ СЕАНСА"),
    "Штатная панель не закрылась",
  );
  await command("/browser");
  await until(() => !!address(), "Панель не открылась");
  assert.ok(
    present(address()).x > present(prompt()).x + 55,
    "Панель должна располагаться справа от чата",
  );
  await command("/browser unsupported");
  await until(
    () =>
      !!browserFeedback() &&
      ui.captureCharFrame().includes("Ошибка · Команда браузера"),
    "Ошибка аргументов не показана в панели",
  );
  assert.ok(!node("command-feedback-popup"));
  await command("/browser open http://127.0.0.1:1/");
  await until(
    () =>
      !!browserFeedback() &&
      ui.captureCharFrame().includes("в browser.origins"),
    "Отказ доступа не показан в панели",
  );
  assert.ok(!node("approval-popup"));
  assert.doesNotMatch(ui.captureCharFrame(), /> \/browser|Завершено за/);
  await capture("error");
  const input = present(address());
  await act(async () => {
    await ui.mockMouse.click(input.x + 1, input.y);
  });
  await until(
    () => ui.renderer.currentFocusedEditor?.id === input.id,
    "Поле адреса не получило фокус",
  );
  await act(async () => ui.mockInput.typeText(server.url.href));
  await until(
    () => ui.captureCharFrame().includes(server.url.origin),
    "Адрес не введён",
  );
  await until(() => !!label("Разрешить адрес"), "Нет настройки origin");
  await choose("Разрешить адрес");
  await until(() => !label("Разрешить адрес"), "Разрешение не сохранено");
  await choose("Открыть");
  await until(
    () => !!node("approval-popup"),
    "Кнопка не запросила подтверждение",
  );
  await key("y");
  await until(
    () => ui.captureCharFrame().includes("Заказ · QA"),
    "Страница не открылась",
  );
  await until(() => !!label("Обновить"), "Открытие страницы не завершилось");
  await until(
    () => !!node("browser-live") && ui.captureCharFrame().includes("мозаика"),
    "Нет местной трансляции",
  );
  await until(
    () => ui.captureCharFrame().includes("Открытие страницы · Выполнено"),
    "Страница ещё загружается",
  );
  await capture("desktop");
  await choose("Телефон");
  await until(() => !!node("approval-popup"), "Нет подтверждения viewport");
  await key("y");
  await until(
    () =>
      (label("390 × 844")?.x ?? 0) > 55 &&
      ui.captureCharFrame().includes("Размер страницы · Выполнено") &&
      ui.captureCharFrame().includes("мозаика"),
    "Панель не показала новый viewport",
  );
  const captureButton = present(label("Снимок"));
  await act(async () => {
    await ui.mockMouse.click(captureButton.x + 2, captureButton.y);
  });
  await frame();
  await until(() => !!node("approval-popup"), "Нет подтверждения снимка");
  await key("y");
  await until(
    () => ui.captureCharFrame().includes("capture.png"),
    "Нет снимка",
  );
  assert.doesNotMatch(
    ui.captureCharFrame(),
    /> \/browser|Завершено за|Действие интерфейса/,
  );
  assert.ok(!node("command-feedback-popup"));
  const liveReady = () =>
    !!node("browser-live") && ui.captureCharFrame().includes("мозаика");
  await until(
    () => liveReady() && ui.captureCharFrame().includes("Снимок · Выполнено"),
    "Нет кадра телефона",
  );
  const phone = present(node("browser-live")) as ImageRenderable;
  assert.equal(phone.image?.width, 390);
  if (process.env.CHISEL_BROWSER_CAPTURES && phone.source instanceof Uint8Array)
    await writeFile(
      join(process.env.CHISEL_BROWSER_CAPTURES, "phone.jpg"),
      phone.source,
    );
  await capture("wide");
  const direct = async (value: string) => {
    const target = present(label(value));
    await act(async () => ui.mockMouse.click(target.x + 1, target.y));
    await frame();
  };
  await direct("Снимки");
  const evidence = () => {
    const find = (item: RenderNode): RenderNode | undefined => {
      if (item.id.startsWith("browser-evidence-")) return item;
      for (const child of item.getChildren()) {
        const found = find(child as RenderNode);
        if (found) return found;
      }
    };
    return find(ui.renderer.root) as ImageRenderable | undefined;
  };
  await until(
    () => evidence()?.image?.width === 390,
    "Нет сохранённого снимка",
  );
  assert.ok(!node("browser-live"));
  await capture("captures");
  await direct("Страница");
  await until(liveReady, "Нет эфира после просмотра снимков");
  await direct("Настройки");
  await until(() => !!label("Проверить зависимости"), "Не открылись настройки");
  await direct("Проверить зависимости");
  await until(
    () => ui.captureCharFrame().includes("пространства имён доступны"),
    "Нет диагностики",
  );
  const rate = () => JSON.parse(readFileSync(configPath, "utf8")).browser.live;
  await direct("Пауза");
  await until(() => rate() === "off", "Пауза не сохранена");
  await until(() => !!label("Страница"), "Нет возврата на страницу");
  await capture("settings");
  await direct("Страница");
  await until(
    () =>
      !!label("Пауза") && !!label("Копировать адрес") && !node("browser-live"),
    "Трансляция не остановлена",
  );
  await direct("Настройки");
  await until(() => !!label("Авто"), "Нет режима трансляции");
  await direct("Авто");
  await until(() => rate() === "auto", "Режим не сохранён");
  await direct("Страница");
  await until(liveReady, "Нет трансляции после паузы");
  await direct("Во весь экран");
  await until(
    () => !!label("К чату") && present(address()).x < 10 && liveReady(),
    "Нет полноэкранного кадра",
  );
  await capture("full");
  await direct("К чату");
  await until(
    () => !!address() && present(address()).x > 55 && liveReady(),
    "Панель не вернулась вправо",
  );
  await direct("Управлять");
  await until(() => !!node("approval-popup"), "Нет запроса управления");
  await key("y");
  await until(
    () =>
      !!label("Вернуть агенту") &&
      liveReady() &&
      ui.captureCharFrame().includes("Ручное управление · Выполнено"),
    "Нет управления",
  );
  await direct("Снимок");
  await until(
    () => !!node("approval-popup"),
    "Нет подтверждения снимка в ручном режиме",
  );
  await key("y");
  await until(
    () =>
      ui.captureCharFrame().includes("Снимок · Выполнено") &&
      !!label("Вернуть агенту") &&
      liveReady(),
    "Не выполнен снимок в ручном режиме",
  );
  const live = present(node("browser-live")) as ImageRenderable;
  await until(() => !!live.image && !live.loading, "Кадр ещё не декодирован");
  const fitted = live.getFittedSize(live.width, live.height);
  await act(async () =>
    ui.mockMouse.click(
      live.x + Math.floor(live.width / 2),
      live.y +
        Math.floor((live.height - fitted.height) / 2) +
        Math.floor((420 * fitted.height) / 844),
    ),
  );
  await until(() => tapped === 1, "Клик не попал в кнопку формы");
  await frame();
  await key("t");
  await until(
    () => typed === 1 && ui.captureCharFrame().includes("Личный ввод"),
    "Клавиша не передана",
  );
  await capture("manual");
  await direct("Вернуть агенту");
  await until(
    () => !node("browser-live") && !!label("Открыть"),
    "Личный профиль не закрыт",
  );
  await command("/browser open " + server.url.href);
  await until(
    () => !!node("approval-popup"),
    "Нужен запрос повторного открытия",
  );
  await key("y");
  await until(liveReady, "Страница не открылась повторно");
  for (const [w, h] of [
    [120, 40],
    [100, 30],
    [80, 24],
    [60, 20],
    [40, 12],
  ] as const) {
    await act(async () => ui.renderer.resize(w, h));
    await until(
      () => !!address() && liveReady(),
      "Нет кадра при изменении размера " + w,
    );
    await capture(w + "x" + h);
  }
  await act(async () => ui.renderer.resize(72, 34));
  await until(
    () =>
      !!address() &&
      present(address()).y < present(prompt()).y &&
      present(address()).x < 10,
    "Панель не перенеслась над вводом",
  );
  assert.ok(ui.captureCharFrame().includes(server.url.origin));
  await until(liveReady, "Нет кадра в узком терминале");
  await capture("narrow");
  await act(async () => ui.renderer.resize(146, 42));
  await until(
    () => !!address() && present(address()).x > 55,
    "Панель не вернулась вправо",
  );
  await act(async () => {
    await ui.mockMouse.click(present(address()).x + 1, present(address()).y);
  });
  await until(
    () => ui.renderer.currentFocusedEditor?.id === present(address()).id,
    "Поле не получило фокус",
  );
  await key("ESCAPE");
  await until(
    () => ui.renderer.currentFocusedEditor?.id === "prompt-editor",
    "Фокус не вернулся в чат",
  );
  await command("/browser");
  await until(() => !address(), "Панель не скрылась");
  await command("/exit");
  await act(async () => {
    await app;
  });
  console.log(
    "Browser OpenTUI: confirmation, input, PNG, right pane, resize and focus.",
  );
} finally {
  if (app)
    await act(async () => {
      process.emit("SIGTERM");
      await app?.catch(() => {});
    });
  await act(async () => ui.renderer.destroy());
  server.stop(true);
  await rm(directory, { recursive: true, force: true });
}
