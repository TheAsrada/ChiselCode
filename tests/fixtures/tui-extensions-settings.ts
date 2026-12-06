import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ScrollBoxRenderable } from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import { execa } from "execa";
import { zipSync } from "fflate";
import { act } from "react";
import { readExtensionRegistry } from "../../src/extensions/external/registry.js";
import { runOpenTuiAgent } from "../../src/ui/opentui-agent.js";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const phase = process.argv.indexOf("--phase");
if (phase < 0) {
  const storage = await mkdtemp(join(tmpdir(), "chisel-ext-settings-ui-"));
  try {
    await mkdir(join(storage, "project"));
    await writeFile(
      join(storage, "project/README.md"),
      "Настоящий README стороннего пакета\n",
    );
    await writeFile(
      join(storage, "config.json"),
      JSON.stringify({
        schemaVersion: 2,
        profiles: {},
        ui: {
          theme: process.env.CHISEL_EXTENSION_SETTINGS_THEME ?? "obsidian",
        },
        lsp: { mode: "off", servers: {} },
        web: { enabled: false },
      }),
    );
    await cp(
      resolve("tests/fixtures/extensions/settings-demo"),
      join(storage, "author"),
      { recursive: true },
    );
    const manifest = JSON.parse(
      await readFile(join(storage, "author/chisel-extension.json"), "utf8"),
    );
    manifest.requires.push("automations");
    const entry = (
      await readFile(join(storage, "author/index.mjs"), "utf8")
    ).replace(
      "ctx.tools.register(tool);",
      `ctx.tools.register(tool);
      ctx.automations.register({
        id: "readme",
        schedule: { kind: "interval", firstAt: "2020-01-01T00:00:00Z", everyMs: 86400000 },
        tool: { name: \`ext:\${manifest.id}:message\`, input: {} },
      });`,
    );
    await writeFile(join(storage, "author/index.mjs"), entry);
    await writeFile(
      join(storage, "author/chisel-extension.json"),
      JSON.stringify(manifest),
    );
    manifest.version = "1.1.0";
    await writeFile(
      join(storage, "update.zip"),
      zipSync({
        "chisel-extension.json": Buffer.from(JSON.stringify(manifest)),
        "index.mjs": await readFile(join(storage, "author/index.mjs")),
      }),
    );
    for (const step of ["install", "use", "update", "disabled"]) {
      const args = /(?:^|[/\\])bun(?:\.exe)?$/i.test(process.execPath)
        ? [resolve(import.meta.path), "--phase", step, storage]
        : ["--phase", step, storage];
      await execa(process.execPath, args, {
        stdio: "inherit",
        env: {
          XDG_DATA_HOME: join(storage, "home"),
          XDG_CONFIG_HOME: join(storage, "home"),
          APPDATA: join(storage, "home"),
          LOCALAPPDATA: join(storage, "home"),
          CHISEL_DEMO_IMPORTS: join(storage, "imports.txt"),
        },
      });
    }
    console.log(
      "Настоящий OpenTUI: папка/ZIP, review/cancel, trust, restart, tool/command, settings, update/rollback, disable/remove; модель не вызывалась.",
    );
  } finally {
    await rm(storage, { recursive: true, force: true });
  }
} else {
  const step = process.argv[phase + 1]!,
    storage = process.argv[phase + 2]!,
    project = join(storage, "project"),
    configPath = join(storage, "config.json");
  const ui = await createTestRenderer({
    width: 120,
    height: 36,
    exitOnCtrlC: false,
  });
  let application: ReturnType<typeof runOpenTuiAgent> | undefined,
    fetches = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (request: Parameters<typeof fetch>[0]) => {
    const url = String(request instanceof Request ? request.url : request);
    if (!url.includes("api.github.com")) fetches++;
    throw new Error("Model/network запрещены в пассивном сценарии расширений.");
  }) as unknown as typeof fetch;
  const frame = async () => {
    for (let i = 0; i < 3; i++)
      await act(async () => {
        await Bun.sleep(10);
        await ui.renderOnce();
      });
  };
  const until = async (check: () => boolean, label: string) => {
    const deadline = Date.now() + 10000;
    while (!check()) {
      if (Date.now() > deadline)
        throw new Error(`${label}\n${ui.captureCharFrame()}`);
      await frame();
    }
  };
  const key = async (name: string, ctrl = false) => {
    await act(async () => {
      ui.mockInput.pressKey(
        name as Parameters<typeof ui.mockInput.pressKey>[0],
        { ctrl },
      );
      if (name === "ESCAPE") await Bun.sleep(120);
    });
    await frame();
  };
  const click = async (id: string) => {
    await until(() => !!ui.renderer.root.findDescendantById(id), `Нет ${id}`);
    const node = ui.renderer.root.findDescendantById(id)!;
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (parent instanceof ScrollBoxRenderable) {
        const scroll = parent;
        await act(async () => {
          scroll.scrollChildIntoView(id);
          await ui.renderOnce();
        });
      }
    }
    await until(() => {
      for (let parent = node.parent; parent; parent = parent.parent)
        if (
          parent instanceof ScrollBoxRenderable &&
          (node.y < parent.viewport.y ||
            node.y >= parent.viewport.y + parent.viewport.height)
        ) {
          parent.scrollChildIntoView(id);
          return false;
        }
      return (
        node.width > 0 &&
        node.height > 0 &&
        node.y >= 0 &&
        node.y < ui.renderer.height
      );
    }, `Не виден ${id}`);
    await act(async () => {
      await ui.renderOnce();
      await ui.mockMouse.click(node.x + Math.min(1, node.width - 1), node.y);
    });
    await frame();
  };
  const closeSettings = async () => {
    for (
      let attempt = 0;
      attempt < 5 && ui.renderer.root.findDescendantById("settings-popup");
      attempt++
    )
      await key("ESCAPE");
    await until(
      () => !ui.renderer.root.findDescendantById("settings-popup"),
      "Настройки не закрылись",
    );
  };
  const paste = async (value: string) => {
    await act(async () => ui.mockInput.pasteBracketedText(value));
    await frame();
  };
  const capture = async (name: string) => {
    const folder = process.env.CHISEL_EXTENSION_SETTINGS_CAPTURES;
    if (!folder) return;
    await frame();
    await mkdir(folder, { recursive: true });
    const spans = ui.captureSpans();
    await writeFile(join(folder, `${name}.txt`), ui.captureCharFrame());
    await writeFile(
      join(folder, `${name}.json`),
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
  };
  const settings = async () => {
    await key("t", true);
    await until(
      () => !!ui.renderer.root.findDescendantById("settings-popup"),
      "Нет настроек",
    );
    await click("settings-route-extensions");
    await until(
      () => !!ui.renderer.root.findDescendantById("extensions-install"),
      "Нет каталога",
    );
  };
  const select = async () => {
    await until(
      () =>
        !!ui.renderer.root.findDescendantById(
          "extensions-item-example.settings-demo",
        ) || !!ui.renderer.root.findDescendantById("extensions-action-remove"),
      "Нет пакета",
    );
    if (
      ui.renderer.root.findDescendantById(
        "extensions-item-example.settings-demo",
      )
    )
      await click("extensions-item-example.settings-demo");
    await until(
      () =>
        !!ui.renderer.root.findDescendantById("extensions-action-remove") &&
        !ui.captureCharFrame().includes("Выполняется"),
      "Клик не открыл карточку пакета",
    );
  };
  const route = "settings-route-extension:example.settings-demo";
  const search = async (query: string, found: boolean) => {
    await key("f", true);
    await paste(query);
    await until(
      () =>
        found
          ? !!ui.renderer.root.findDescendantById(route)
          : ui.captureCharFrame().includes("Нет результатов"),
      `Поиск Settings, запрос ${query}`,
    );
  };
  const waitForAutomation = async () => {
    const id = "extensions-automation-readme";
    const automation = () => ui.renderer.root.findDescendantById(id);
    await until(() => !!automation(), "Нет управления автоматизацией");
    for (let parent = automation()?.parent; parent; parent = parent.parent)
      if (parent instanceof ScrollBoxRenderable) parent.scrollChildIntoView(id);
    await frame();
    await until(
      () => ui.captureCharFrame().includes("Последний запуск · Успешно"),
      "Автоматизация не завершилась",
    );
  };
  const command = async (expected: string) => {
    await click("prompt-editor");
    const editor = ui.renderer.currentFocusedEditor as
      | { plainText?: string }
      | undefined;
    const length = [...(editor?.plainText ?? "")].length;
    await key("END");
    for (let i = 0; i < length; i++) await key("BACKSPACE");
    await paste("/demo-settings");
    await key("RETURN");
    const feedback = () =>
      ui.renderer.root.findDescendantById("command-feedback-popup");
    await until(
      () => !!feedback() && ui.captureCharFrame().includes(expected),
      "Команда/инструмент не отработали",
    );
    await key("RETURN");
    await until(() => !feedback(), "Окно команды не закрылось");
    assert.ok(
      !ui.captureCharFrame().includes(expected),
      "Результат команды остался в чате",
    );
  };
  try {
    await act(async () => {
      application = runOpenTuiAgent(
        { cwd: project, configPath },
        undefined,
        false,
        false,
        undefined,
        async () => ui.renderer,
      );
    });
    await until(
      () => !!ui.renderer.root.findDescendantById("welcome"),
      "Нет ordinary OpenTUI",
    );
    if (step === "install") {
      await click("prompt-editor");
      await paste("Черновик перед расширениями");
      await settings();
      assert.equal(
        ui.renderer.root.findDescendantById("extensions-action-enable"),
        undefined,
      );
      for (const name of ["i", "e", "s", "u", "v", "t", "DELETE"])
        await key(name);
      assert.ok(ui.renderer.root.findDescendantById("extensions-install"));
      await capture("catalog-120x36");
      await click("extensions-filter");
      await capture("filters-120x36");
      await click("extensions-filter-2");
      assert.match(ui.captureCharFrame(), /В этой группе/);
      await click("extensions-filter");
      await click("extensions-filter-0");
      await click("extensions-install");
      await paste(join(storage, "author"));
      await key("RETURN");
      await until(
        () => !!ui.renderer.root.findDescendantById("extensions-trust"),
        "Нет review",
      );
      await capture("install-review-120x36");
      await key("ESCAPE");
      assert.equal(
        (await readExtensionRegistry()).records.length,
        0,
        "Отмена создала пакет",
      );
      await click("extensions-back");
      await click("extensions-install");
      await paste(join(storage, "author"));
      await key("RETURN");
      await until(
        () => !!ui.renderer.root.findDescendantById("extensions-commit"),
        "Нет review 2",
      );
      await key("RETURN");
      await select();
      assert.equal((await readExtensionRegistry()).records[0]?.enabled, false);
      assert.equal(
        await Bun.file(join(storage, "imports.txt")).exists(),
        false,
      );
      await capture("installed-untrusted-120x36");
      await click("extensions-action-trust");
      await until(
        () => !!ui.renderer.root.findDescendantById("extensions-trust"),
        "Нет trust review",
      );
      await click("extensions-trust");
      await click("extensions-commit");
      await until(
        () => ui.captureCharFrame().includes("Сейчас: Работает"),
        "Пакет не включился в текущем рабочем сеансе",
      );
      // Enable now starts the first due run in this process. Let it finish
      // before shutdown so the next phase can verify the persisted result.
      await waitForAutomation();
      await search("демопараметры", true);
      await key("RETURN");
      await until(
        () =>
          !!ui.renderer.root.findDescendantById("extensions-setting-message"),
        "Параметры сразу после включения",
      );
      assert.equal(
        await readFile(join(storage, "imports.txt"), "utf8"),
        "import\n",
        "Пакет должен импортироваться один раз после явного доверия",
      );
      await closeSettings();
      assert.match(ui.captureCharFrame(), /Черновик перед расширениями/);
    } else if (step === "use") {
      // React can mount `welcome` before the native frame buffer has painted.
      // Wait for the actual restored draft; an absent draft still fails the scenario.
      await until(
        () => ui.captureCharFrame().includes("Черновик перед расширениями"),
        "Перезапуск не отобразил сохранённый черновик",
      );
      assert.match(
        ui.captureCharFrame(),
        /Черновик перед расширениями/,
        "Перезапуск потерял черновик",
      );
      await command("Привет · Привет");
      await settings();
      await select();
      await capture("working-120x36");
      await waitForAutomation();
      await capture("automation-active-120x36");
      await click("extensions-automation-readme");
      await until(
        () => ui.captureCharFrame().includes("readme · Пауза"),
        "Пауза не применена",
      );
      await capture("automation-paused-120x36");
      await click("extensions-metadata");
      await capture("metadata-120x36");
      await search("Сообщение", true);
      await key("RETURN");
      await until(
        () =>
          !!ui.renderer.root.findDescendantById("extensions-setting-message"),
        "Нет формы",
      );
      await click("extensions-setting-message");
      await key("END");
      for (let i = 0; i < 6; i++) await key("BACKSPACE");
      await paste("После restart");
      await key("RETURN");
      await until(
        () =>
          ui.captureCharFrame().includes("Сохранено.") &&
          ui.captureCharFrame().includes("После restart"),
        "Параметры не сохранены",
      );
      await capture("settings-120x36");
      await closeSettings();
    } else if (step === "update") {
      await command("После restart · После restart");
      await settings();
      await select();
      await click("extensions-action-update");
      await paste(join(storage, "update.zip"));
      await key("RETURN");
      await until(
        () => !!ui.renderer.root.findDescendantById("extensions-trust"),
        "Нет update review",
      );
      await capture("update-review-120x36");
      await click("extensions-trust");
      await click("extensions-commit");
      await until(
        () =>
          !!ui.renderer.root.findDescendantById("extensions-action-versions") &&
          !ui.captureCharFrame().includes("Выполняется"),
        "Update не выбран",
      );
      assert.match(ui.captureCharFrame(), /Сейчас: Работает/);
      assert.doesNotMatch(ui.captureCharFrame(), /Нужен перезапуск/);
      await click("extensions-action-versions");
      await until(
        () => !!ui.renderer.root.findDescendantById("extensions-version-0"),
        "Нет версий",
      );
      await capture("versions-120x36");
      await click("extensions-version-0");
      await until(
        () => !!ui.renderer.root.findDescendantById("extensions-commit"),
        "Нет rollback review",
      );
      await key("RETURN");
      await until(
        () =>
          !!ui.renderer.root.findDescendantById("extensions-action-disable") &&
          !ui.captureCharFrame().includes("Выполняется"),
        "Нет карточки после rollback",
      );
      await click("extensions-action-disable");
      await until(
        () =>
          !!ui.renderer.root.findDescendantById("extensions-action-enable") &&
          !ui.captureCharFrame().includes("Выполняется"),
        "Нет disable",
      );
      assert.equal((await readExtensionRegistry()).records[0]?.enabled, false);
      await capture("disabled-before-restart-120x36");
      assert.match(ui.captureCharFrame(), /Сейчас: Выключено/);
      assert.doesNotMatch(ui.captureCharFrame(), /Нужен перезапуск/);
      await search("демопараметры", false);
      await capture("section-disabled-search-120x36");
      await key("ESCAPE");
      await closeSettings();
      await command("Неизвестная команда");
      await settings();
      await select();
      await click("extensions-action-enable");
      await search("демопараметры", true);
      await key("RETURN");
      await until(
        () => ui.captureCharFrame().includes("Сообщение: После restart"),
        "Сохранённое значение не восстановилось",
      );
      await capture("section-restored-120x36");
      await click("settings-route-extensions");
      await click("extensions-action-disable");
      await until(
        () => !!ui.renderer.root.findDescendantById("extensions-action-enable"),
        "Нет второго disable",
      );

      for (const [width, height] of [
        [80, 24],
        [40, 16],
        [24, 8],
      ]) {
        await act(async () => ui.resize(width!, height!));
        await frame();
        await capture(`details-${width}x${height}`);
      }
    } else {
      await settings();
      await select();
      assert.equal(
        await readFile(join(storage, "imports.txt"), "utf8"),
        "import\nimport\nimport\nimport\n",
        "Выключенная версия была импортирована",
      );
      await click("extensions-action-remove");
      await until(
        () => !!ui.renderer.root.findDescendantById("extensions-commit"),
        "Нет remove review",
      );
      await key("RETURN");
      await until(
        () =>
          !!ui.renderer.root.findDescendantById("extensions-install") &&
          !ui.captureCharFrame().includes("Выполняется"),
        "Remove не завершён",
      );
      await capture("removed-120x36");
      assert.ok((await readExtensionRegistry()).records[0]?.removedAt);
    }
    assert.equal(fetches, 0, "Настройки/команда вызвали сеть/модель");
  } finally {
    if (application) {
      process.emit("SIGTERM");
      await application;
    }
    ui.renderer.destroy();
    globalThis.fetch = originalFetch;
  }
}
