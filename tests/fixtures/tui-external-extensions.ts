import assert from "node:assert/strict";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { Renderable } from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import { execa } from "execa";
import { act } from "react";
import {
  extensionsDirectory,
  inspectPackage,
} from "../../src/extensions/external/package.js";
import { approvePackage } from "../../src/extensions/external/registry.js";
import { PackageManagementService } from "../../src/extensions/packages/service.js";
import { projectSessionStore } from "../../src/sessions/project-store.js";
import { runOpenTuiAgent } from "../../src/ui/opentui-agent.js";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const storage = await mkdtemp(join(tmpdir(), "chisel-external-tui-")),
  root = join(storage, "Проект внешнего SDK"),
  author = join(storage, "Самостоятельный автор");
for (const key of [
  "XDG_DATA_HOME",
  "XDG_CONFIG_HOME",
  "APPDATA",
  "LOCALAPPDATA",
])
  process.env[key] = join(storage, "Home");
await mkdir(root);
await mkdir(author);
const configPath = join(storage, "config.json");
await writeFile(
  configPath,
  JSON.stringify({
    schemaVersion: 2,
    profiles: {},
    ui: {
      theme: process.env.CHISEL_CAPTURE_THEME ?? "obsidian",
    },
    lsp: { mode: "off", servers: {} },
    web: { enabled: false },
  }),
);
const example = resolve("examples/extensions/project-notes");
await writeFile(
  join(author, "index.ts"),
  (await readFile(join(example, "index.ts"), "utf8")).replace(
    "page(_binding, request) {",
    'page(_binding, request) { if (request.search === "fault") throw Error("never-display-source-error");',
  ),
);
const bun = Bun.which("bun");
assert.ok(bun, "Authoring fixture requires the installed Bun compiler");
await execa(
  bun,
  [
    "build",
    join(author, "index.ts"),
    "--target",
    "bun",
    "--outfile",
    join(author, "index.mjs"),
  ],
  { cwd: author },
);
// Files arrive after the application/harness was built; no source definition injection.
await copyFile(
  join(example, "chisel-extension.json"),
  join(author, "chisel-extension.json"),
);
const packages = new PackageManagementService(),
  prepared = await packages.prepareInstall(author);
await packages.commitCandidate(prepared, {
  digest: prepared.preview.digest,
  acknowledgeProcessAccess: true,
  enabled: true,
});
await rm(author, { recursive: true });
const broken = join(await extensionsDirectory(), "Сломанный пакет");
await mkdir(broken);
await writeFile(
  join(broken, "chisel-extension.json"),
  JSON.stringify({
    schemaVersion: 1,
    id: "fixture.broken",
    version: "1.0.0",
    apiVersion: 1,
    entry: "index.mjs",
    displayName: "Недоступная возможность",
  }),
);
await writeFile(
  join(broken, "index.mjs"),
  "export default ({manifest})=>({id:manifest.id,version:manifest.version,apiVersion:1,entry:manifest.entry,activate(){throw Error('token=never-display-raw-cause')}});",
);
const failedCandidate = await inspectPackage(broken);
await approvePackage(
  broken,
  failedCandidate.manifest.id,
  failedCandidate.digest,
  true,
);
await writeFile(join(root, "note.txt"), "Внешняя заметка\n");
const ui = await createTestRenderer({
  width: 160,
  height: 50,
  exitOnCtrlC: false,
});
const originalFetch = globalThis.fetch;
let fetches = 0;
globalThis.fetch = Object.assign(
  async () => {
    fetches++;
    return new Response("Offline fixture", { status: 503 });
  },
  { preconnect: originalFetch.preconnect },
);
async function frame() {
  await act(async () => {
    await ui.renderOnce();
    await ui.renderOnce();
  });
}
async function until(
  predicate: () => boolean | Promise<boolean>,
  message: string,
) {
  const deadline = Date.now() + 15000;
  while (!(await predicate())) {
    if (Date.now() > deadline)
      throw Error(message + "\n" + ui.captureCharFrame());
    await act(async () => {
      await Bun.sleep(10);
      await ui.renderOnce();
    });
  }
}
async function key(name: string, ctrl = false) {
  await act(async () => {
    ui.mockInput.pressKey(name as Parameters<typeof ui.mockInput.pressKey>[0], {
      ctrl,
    });
    if (name === "ESCAPE") await Bun.sleep(120);
  });
  await frame();
}
async function click(id: string) {
  const item = ui.renderer.root.findDescendantById(id);
  assert.ok(item, `Нет ${id}`);
  await act(async () => {
    await ui.mockMouse.click(item.x + 1, item.y);
  });
  await frame();
}
const node = (id: string) => ui.renderer.root.findDescendantById(id);
function containsText(item: Renderable | undefined, text: string): boolean {
  if (!item) return false;
  return (
    ("plainText" in item &&
      typeof item.plainText === "string" &&
      item.plainText.includes(text)) ||
    item.getChildren().some((child) => containsText(child as Renderable, text))
  );
}
async function capture(name: string) {
  const folder = process.env.CHISEL_EXTERNAL_CAPTURES;
  if (!folder) return;
  await frame();
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, name + ".txt"), ui.captureCharFrame());
  const spans = ui.captureSpans();
  await writeFile(
    join(folder, name + ".json"),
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
let application: ReturnType<typeof runOpenTuiAgent> | undefined;
try {
  await act(async () => {
    application = runOpenTuiAgent(
      { cwd: root, configPath },
      undefined,
      false,
      false,
      undefined,
      async () => ui.renderer,
    );
    await Bun.sleep(20);
  });
  await until(
    () => !!ui.renderer.root.findDescendantById("prompt-editor"),
    "Штатный ввод не готов",
  );
  await until(
    () => ui.captureCharFrame().includes("Недоступная возможность"),
    "Нет безопасного startup notice",
  );
  assert.ok(!ui.captureCharFrame().includes("never-display-raw-cause"));
  assert.ok(!ui.renderer.root.findDescendantById("ui-status-more"));
  assert.ok(ui.renderer.root.findDescendantById("command-feedback-popup"));
  await key("RETURN");
  await until(
    () =>
      !ui.renderer.root.findDescendantById("command-feedback-popup") &&
      !!ui.renderer.currentFocusedEditor,
    "Startup error did not close and restore home input",
  );
  await key("F9");
  await until(
    () =>
      !!ui.renderer.root.findDescendantById(
        "ui-overflow-example.project-notes/status",
      ),
    "Внешний status не подключён ordinary loader",
  );
  await capture("external-error-status-160x50");
  await key("ESCAPE");
  await until(
    () => !ui.renderer.root.findDescendantById("ui-status-overflow-popup"),
    "Esc не закрыл состояния сервисов",
  );
  await click("prompt-editor");
  await act(async () =>
    ui.mockInput.pasteBracketedText("Сохранённый черновик"),
  );
  await frame();
  const beforeFetch = fetches;
  await key("b", true);
  await until(
    () => !!ui.renderer.root.findDescendantById("sidebar-panel"),
    "Нет панели",
  );
  await click("sidebar-tab-context");
  assert.match(ui.captureCharFrame(), /Заметки проекта/);
  await capture("external-context-160x50");
  await click("sidebar-tab-menu");
  await key("END");
  await capture("external-menu-160x50");
  await key("RETURN");
  await until(
    () => !!ui.renderer.root.findDescendantById("extension-details-popup"),
    "Enter не открыл выбранное внешнее расширение",
  );
  assert.equal(
    await readFile(join(root, "note.txt"), "utf8"),
    "Внешняя заметка\n",
    "Просмотр расширения изменил файл",
  );
  await key("ESCAPE");
  await key(" ");
  await until(
    () => !!ui.renderer.root.findDescendantById("extension-details-popup"),
    "Space не открыл внешний details",
  );
  for (const [width, height] of [
    [160, 50],
    [120, 40],
    [80, 24],
    [40, 12],
    [24, 8],
  ]) {
    await act(async () => ui.renderer.resize(width!, height!));
    await frame();
    const back = ui.renderer.root.findDescendantById("extension-close");
    assert.ok(back && back.y < height!);
    const row = ui.renderer.root.findDescendantById("extension-row-note-0");
    assert.ok(
      row && row.y < height! - 2,
      "На малом экране должна оставаться строка списка",
    );
    await capture(`external-details-${width}x${height}`);
  }
  await act(async () => ui.renderer.resize(120, 40));
  await frame();
  // A real external source failure must remain readable in the smallest view.
  await act(async () => ui.renderer.resize(24, 8));
  await frame();
  await key("/");
  for (const character of "fault") await key(character);
  await key("RETURN");
  await until(
    () => ui.captureCharFrame().includes("Данные недоступны"),
    "На малом экране пропала причина unavailable",
  );
  assert.ok(!ui.captureCharFrame().includes("never-display-source-error"));
  await capture("external-unavailable-24x8");
  await key("/");
  for (let i = 0; i < 5; i++) await key("BACKSPACE");
  await key("RETURN");
  await until(
    () => !!ui.renderer.root.findDescendantById("extension-row-note-0"),
    "Readonly cache retry не восстановил список",
  );
  await act(async () => ui.renderer.resize(120, 40));
  await frame();
  await click("extension-refresh");
  assert.ok(ui.renderer.root.findDescendantById("extension-row-note-50"));
  await key("c", true);
  assert.ok(ui.renderer.root.findDescendantById("extension-details-popup"));
  await key("TAB");
  await key("TAB");
  await key("TAB");
  await key("RETURN");
  await until(
    () => !!ui.renderer.root.findDescendantById("approval-popup"),
    "Нет ordinary approval внешнего UI tool",
  );
  await capture("external-approval-120x40");
  const loaded = await packages.status(prepared.preview.id);
  await packages.setEnabled(loaded.id, false, {
    digest: loaded.selected!.digest,
    revision: loaded.revision,
  });
  assert.ok(
    ui.renderer.root.findDescendantById("approval-popup"),
    "Package disable stole captured approval/focus",
  );
  await key("y");
  await until(
    async () =>
      (await readFile(join(root, "ui-note.txt"), "utf8").catch(() => "")) ===
      "Заметка через внешний UI SDK\n",
    "Нет настоящей записи SDK",
  );
  const details = () => node("extension-details-popup");
  const feedback = () => node("command-feedback-popup");
  await until(
    () =>
      containsText(details(), "Заметка обновлена") ||
      containsText(feedback(), "Заметка обновлена"),
    "Нет результата подтверждённого действия",
  );
  if (details()) await key("ESCAPE");
  if (feedback()) await key("RETURN");
  await until(
    () =>
      !details() &&
      !feedback() &&
      ui.captureCharFrame().includes("Сохранённый черновик"),
    "После результата не восстановился черновик",
  );
  assert.doesNotMatch(ui.captureCharFrame(), /Заметка обновлена/);
  assert.equal(
    fetches,
    beforeFetch,
    "Просмотр и own-tool action не создают model request",
  );
  const store = await projectSessionStore(root);
  await until(async () => (await store.list()).length > 0, "Нет checkpoint");
  const session = await store.load((await store.list())[0]!.id);
  assert.equal(
    session.undoStack.at(-1)?.after,
    "Заметка через внешний UI SDK\n",
  );
  await capture("external-return-draft-120x40");
  const disabled = await packages.status(prepared.preview.id);
  const removed = await packages.remove(disabled.id, {
    digest: disabled.selected!.digest,
    revision: disabled.revision,
  });
  assert.equal(
    removed.deferred,
    true,
    "Active external bytes were removed before restart",
  );
  await capture("external-removed-live-draft-120x40");
  await click("prompt-editor");
  await key("a", true);
  await key("k", true);
  await act(async () => {
    await ui.mockInput.pasteBracketedText("/exit");
    ui.mockInput.pressEnter();
  });
  await frame();
  await application;
  console.log(
    "External TUI: ordinary loader, external slots/details/pages, menu Enter/Space, approval, real file/checkpoint and draft/focus verified",
  );
} finally {
  if (application) {
    process.emit("SIGTERM");
    await application.catch(() => {});
  }
  globalThis.fetch = originalFetch;
  ui.renderer.destroy();
  await rm(storage, { recursive: true, force: true });
}
