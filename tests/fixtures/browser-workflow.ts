import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createSessionToolRuntime } from "../../src/app/tool-runtime.js";
import type { BackgroundControls } from "../../src/background/binding.js";
import { serverOrigins } from "../../src/browser/servers.js";
import { loadGlobalConfig, loadProjectConfig } from "../../src/config/load.js";
import { browserServiceToken } from "../../src/extensions/builtins/browser.js";
import { defaultExtensions } from "../../src/extensions/composition.js";
import { ExtensionHost } from "../../src/extensions/host.js";
import { RuntimeEventBus } from "../../src/runtime/events.js";
import { projectSessionStore } from "../../src/sessions/project-store.js";
import { createSession } from "../../src/sessions/store.js";
import { ToolImageOutput } from "../../src/tools/image-output.js";
import { quoteShellArg } from "../helpers/shell.js";

const dir = await mkdtemp("/tmp/chisel-workflow-");
const root = join(dir, "project"),
  configPath = join(dir, "config.json");
await mkdir(root);
const host = new ExtensionHost(defaultExtensions([], { configPath }));
const scope = await host.open(root);
const store = await projectSessionStore(root);
const session = createSession(root, "openai", "fixture");
session.mode = "build";
await store.save(session);
const owner = new AbortController();
let controls!: BackgroundControls;
let origin = "";
const images = new ToolImageOutput(async (value) => origin === value);
const seen: string[] = [];
const events = new RuntimeEventBus(session.id);
events.subscribe((event) => {
  seen.push(JSON.stringify(event));
});
const tools = await createSessionToolRuntime({
  root,
  session,
  store,
  scope,
  events,
  imageOutput: images,
  config: await loadProjectConfig(root),
  global: await loadGlobalConfig(configPath),
  mode: "build",
  approvalMode: "default",
  resolver: { requestApproval: async () => "approved" },
  signal: new AbortController().signal,
  options: {
    interactive: true,
    configPath,
    subagentOwner: {
      conversationId: session.id,
      generation: 1,
      signal: owner.signal,
      assertAvailable: () => scope.assertUsable(),
    },
  },
  onBackgroundControls: (value) => {
    controls = value;
  },
});
const execute = async (
  name: string,
  input: Record<string, unknown>,
  id: string = crypto.randomUUID(),
) => {
  const result = await tools.executor.execute({ id, name, input });
  assert.ok(!result.isError && !result.requiresApproval, result.output);
  return result;
};
const browser = async (
  name: string,
  input: Record<string, unknown>,
  id?: string,
) =>
  JSON.parse((await execute("ext:builtin.browser:" + name, input, id)).output);
try {
  const file = "server.cjs";
  await writeFile(
    join(root, file),
    `const server=Bun.serve({hostname:"127.0.0.1",port:Number(process.argv[2]??0),fetch(){return new Response(Bun.file("index.html"),{headers:{"Content-Type":"text/html","Cache-Control":"no-store"}})}});console.log("READY",server.url.href);`,
  );
  await writeFile(
    join(root, "index.html"),
    `<!doctype html><style>body{margin:0}form{width:510px}</style><form onsubmit="event.preventDefault();document.querySelector('p').textContent='Saved'"><label>Contact<input></label><button>Send</button></form><p>Draft</p>`,
  );
  const start = async (port: string) => {
    const started = await execute("run_shell", {
      command: quoteShellArg(process.execPath) + " " + file + " " + port,
      background: true,
      taskKind: "service",
      readySignal: "READY",
      label: "QA",
    });
    assert.ok(started.details);
    const task = (started.details.backgroundTask as { id: string }).id;
    const deadline = Date.now() + 10000;
    let url = "";
    while (!url) {
      assert.ok(Date.now() < deadline, "Нет адреса из работающей задачи");
      const tasks = await controls.list();
      assert.deepEqual(serverOrigins(tasks, "other"), []);
      url =
        serverOrigins(
          tasks.filter((t) => t.id === task),
          session.id,
        )[0] ?? "";
      if (!url) await Bun.sleep(30);
    }
    return { url, task };
  };
  const first = await start("0");
  origin = first.url;
  const service = scope.services.get(browserServiceToken);
  const granted = Promise.withResolvers<void>();
  let decided = false;
  const subscription = service.subscribe(() => {
    const state = service.presentation(session.id);
    if (!decided && state.visible && state.requested === origin) {
      decided = true;
      void service
        .preference(session.id, { origin, grant: true })
        .then(granted.resolve, granted.reject);
    }
  });
  await browser("open", { url: origin });
  assert.ok(decided);
  await granted.promise;
  subscription.dispose();
  const scenario = async (preset: string) => {
    const page = await browser("navigate", { action: "viewport", preset });
    await browser("interact", {
      operation: "fill",
      label: "Contact",
      value: "test",
    });
    await browser("interact", {
      operation: "click",
      role: "button",
      name: "Send",
    });
    const result = await browser("check", {
      selector: "p",
      expectedText: "Saved",
    });
    assert.equal(result.checks.at(-1).status, "passed");
    return page.snapshot.overflow;
  };
  assert.equal(await scenario("desktop"), 0);
  assert.equal(await scenario("phone"), 120);
  const screenshot = await browser(
    "screenshot",
    { modelImage: true },
    "capture",
  );
  assert.equal(screenshot.screenshot.modelImage, "queued");
  const image = (
    await images.take([
      {
        role: "user",
        content: [
          { type: "tool_result", toolUseId: "capture", content: "PNG" },
        ],
      },
    ])
  )?.get("capture");
  assert.ok(image);
  const bytes = Buffer.from(image.bytes);
  assert.equal(bytes.readUInt32BE(16), 390);
  assert.ok(!seen.join("").includes(bytes.toString("base64").slice(0, 60)));
  assert.ok(
    !JSON.stringify(session).includes(bytes.toString("base64").slice(0, 60)),
  );
  assert.equal(
    (
      await tools.executor.execute({
        id: crypto.randomUUID(),
        name: "read_file",
        input: { path: "index.html" },
      })
    ).errorCode,
    "BACKGROUND_RESOURCE_BUSY",
  );
  assert.ok((await controls.port.stop(first.task)).cleanup.confirmed);
  await execute("read_file", { path: "index.html" });
  await execute("edit_file", {
    path: "index.html",
    old_str: "width:510px",
    new_str: "width:510px;max-width:100%",
  });
  const { task, url } = await start(new URL(origin).port);
  assert.equal(origin, url);
  await browser("navigate", { action: "reload" });
  assert.equal(await scenario("phone"), 0);
  assert.equal(await scenario("desktop"), 0);
  assert.ok((await controls.port.stop(task)).cleanup.confirmed);
  console.log(
    "Background service → grant → Chromium → phone 120 → 0 → desktop · PNG isolated",
  );
} finally {
  owner.abort();
  await tools.dispose();
  await host.dispose();
  await rm(dir, { recursive: true, force: true });
}
