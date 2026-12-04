import assert from "node:assert/strict";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { createTestRenderer } from "@opentui/core/testing";
import { act } from "react";
import { z } from "zod";
import {
  type ChiselExtension,
  defaultExtensions,
  defineTool,
} from "../../src/extensions/index.js";
import { userSkillsDir } from "../../src/paths/home.js";
import { RuntimeError } from "../../src/runtime/errors.js";
import { projectSessionStore } from "../../src/sessions/project-store.js";
import { runOpenTuiAgent } from "../../src/ui/opentui-agent.js";

// An explicit linked definition and renderer factory, usable unchanged in bundled/compiled builds.
// No production test flag, autoload, module mocks or model key for command execution.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const storage = await mkdtemp(join(tmpdir(), "chisel-command-tui-"));
const firstRoot = join(storage, "workspace-a");
const secondRoot = join(storage, "workspace-b");
for (const root of [firstRoot, secondRoot]) await mkdir(root);
process.env.XDG_CONFIG_HOME = storage;
process.env.XDG_DATA_HOME = storage;
process.env.APPDATA = storage;
process.env.LOCALAPPDATA = storage;
delete process.env.OPENAI_API_KEY;
delete process.env.ANTHROPIC_API_KEY;
delete process.env.CHISEL_ALT_SCREEN;
delete process.env.CHISEL_NO_ALT_SCREEN;
let modelCalls = 0;
let releaseModel = () => {};
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  async fetch(request) {
    if (new URL(request.url).pathname.endsWith("/models"))
      return Response.json({
        data: [
          {
            id: "fixture-model",
            context_window: 65536,
            max_output_tokens: 1024,
          },
        ],
      });
    modelCalls++;
    const body = (await request.json()) as {
      messages: { role: string; content?: string }[];
    };
    assert.ok(
      body.messages.every((message) => message.role !== "tool"),
      "No orphan command tool results in model history",
    );
    await new Promise<void>((resolve) => {
      releaseModel = resolve;
    });
    return new Response(
      `data: ${JSON.stringify({ id: "fixture", object: "chat.completion.chunk", choices: [{ index: 0, delta: { content: "Queued prompt completed" }, finish_reason: "stop" }] })}\n\ndata: [DONE]\n\n`,
      { headers: { "Content-Type": "text/event-stream" } },
    );
  },
});
const nativeFetch = globalThis.fetch;
globalThis.fetch = Object.assign(
  async (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.startsWith(`http://127.0.0.1:${server.port}/`))
      return nativeFetch(input, init);
    if (url.startsWith("https://api.github.com/"))
      return new Response("Offline update fixture", { status: 503 });
    throw new Error(`Unexpected external request: ${url}`);
  },
  { preconnect: nativeFetch.preconnect },
);
await mkdir(join(storage, "chiselcode"));
await writeFile(
  join(storage, "chiselcode", "config.json"),
  JSON.stringify({
    schemaVersion: 2,
    defaultProfileId: "fixture",
    profiles: {
      fixture: {
        providerId: "openai-compatible",
        defaultModel: "fixture-model",
        baseUrl: `http://127.0.0.1:${server.port}/v1`,
      },
    },
    web: { enabled: false },
    permissions: { allowBypassPermissions: true },
  }),
);
await writeFile(join(firstRoot, "note.txt"), "initial\n");
await writeFile(join(secondRoot, "note.txt"), "other\n");
await writeFile(
  join(firstRoot, ".chiselrc"),
  JSON.stringify({ context: { maxInlineToolResultTokens: 128 } }),
);

let activations = 0;
let cleanups = 0;
let parses = 0;
let changes = 0;
let peeks = 0;
let feedbacks = 0;
let emptyWrites = 0;
let releaseSecond = () => {};
let releaseFeedback = () => {};
let feedbackWaiting = false;
const waits = new Map<
  string,
  { release(): void; signal: AbortSignal; mode: string; sessionId: string }
>();
const executionOrder: string[] = [];
const extension: ChiselExtension = {
  id: "fixture.commands",
  async activate(ctx) {
    activations++;
    ctx.ui.registerView({
      id: "report-details",
      title: "Подробности отчёта",
      scope: "conversation",
      page: () => ({
        revision: 1,
        state: "ready",
        summary: "Проверено без запроса к модели",
        rows: [],
      }),
    });
    ctx.chat.register({
      id: "report",
      render: (value) => {
        const result =
          value as import("../../src/types/domain.js").ToolExecutionResult;
        return {
          cards: [
            {
              id: "report",
              revision: 1,
              title: "Отчёт расширения",
              subtitle: "Проверка проекта",
              description: result.output,
              status: { label: "Готово", tone: "success" },
              detail: "Проверка завершена",
              target: { type: "extension_view", viewId: "report-details" },
            },
          ],
        };
      },
    });
    ctx.tools.register(
      defineTool(
        {
          name: "report",
          description: "Проверить отображение расширения",
          chat: { title: "Проверка проекта", view: "report" },
          effect: "read",
          permission: "read",
          parallelSafe: true,
        },
        z.object({}).strict(),
        async () => ({ data: undefined, preview: "Проверка", resources: [] }),
        async () => ({ output: "Файлы проекта проверены" }),
      ),
    );
    ctx.commands.register({
      name: "report",
      description: "Показать карточку расширения",
      chat: { title: "Проверка проекта", view: "report" },
      parse: () => undefined,
      execute: (context) =>
        context.tools.execute("ext:fixture.commands:report", {}),
    });
    ctx.add({
      dispose: () => {
        cleanups++;
      },
    });
    if (ctx.workspaceRoot.endsWith("workspace-b"))
      await new Promise<void>((resolve) => {
        releaseSecond = resolve;
      });
    ctx.tools.register(
      defineTool(
        {
          name: "pause",
          description: "Wait cooperatively",
          effect: "read",
          permission: "read",
          workspaceAccess: "none",
          parallelSafe: true,
        },
        z.object({ tag: z.string() }),
        async (_context, input) => ({
          data: input,
          preview: "Wait",
          resources: [],
        }),
        async (context, plan) => {
          const signal = context.signal;
          assert.ok(signal);
          await new Promise<void>((resolve) => {
            const finish = () => {
              signal.removeEventListener("abort", finish);
              resolve();
            };
            signal.addEventListener("abort", finish, { once: true });
            waits.set(plan.data.tag, {
              release: finish,
              signal,
              mode: context.mode ?? "build",
              sessionId: context.session.id,
            });
            if (signal.aborted) finish();
          });
          return { output: `Pause ${plan.data.tag} completed` };
        },
      ),
    );
    ctx.tools.register(
      defineTool(
        {
          name: "empty_write",
          description: "Fixture write with empty preview",
          effect: "workspace_write",
          permission: "write",
          parallelSafe: false,
        },
        z.object({}).strict(),
        async () => ({
          data: undefined,
          preview: "Empty write",
          resources: [],
          diffs: [],
        }),
        async () => {
          emptyWrites++;
          return { output: "Empty write executed" };
        },
      ),
    );
    ctx.tools.register(
      defineTool(
        {
          name: "large",
          description: "Large safe output",
          effect: "read",
          permission: "read",
          parallelSafe: true,
        },
        z.object({}).strict(),
        async () => ({
          data: undefined,
          preview: "Large output",
          resources: [],
        }),
        async () => ({
          output: `Fixture large output\n${"reference line\n".repeat(3000)}`,
          rawOutput: `token=fixture-secret\n${"reference line\n".repeat(3000)}`,
        }),
      ),
    );
    ctx.commands.register({
      name: "peek",
      description: `Read ${basename(ctx.workspaceRoot)}`,
      usage: "/peek",
      parse(args) {
        parses++;
        if (args) throw new Error("bad args token=secret");
        return undefined;
      },
      async execute(context) {
        peeks++;
        executionOrder.push(`peek:${context.mode}`);
        return context.tools.execute("read_file", { path: "note.txt" });
      },
    });
    ctx.commands.register({
      name: "change",
      description: "Change fixture note",
      usage: "/change <text>",
      parse: (args) => args,
      async execute(context, text) {
        changes++;
        await context.tools.execute("read_file", { path: "note.txt" });
        return context.tools.execute("write_file", {
          path: "note.txt",
          content: `${text}\n`,
        });
      },
    });
    ctx.commands.register({
      name: "pause",
      description: "Pause fixture operation",
      parse: (args) => args,
      execute(context, tag) {
        executionOrder.push(`pause:${context.mode}`);
        return context.tools.execute("ext:fixture.commands:pause", { tag });
      },
    });
    ctx.commands.register({
      name: "empty",
      description: "Check empty write permissions",
      parse: (args) => args,
      execute: (context) =>
        context.tools.execute("ext:fixture.commands:empty_write", {}),
    });
    ctx.commands.register({
      name: "large",
      description: "Read artifact",
      parse: (args) => args,
      execute: (context) =>
        context.tools.execute("ext:fixture.commands:large", {}),
    });
    ctx.commands.register({
      name: "recover",
      description: "A failed tool cannot become success",
      parse: (args) => args,
      async execute(context) {
        await context.tools.execute("run_shell", { command: "echo forbidden" });
        return { output: "FALSE_SUCCESS" };
      },
    });
    ctx.commands.register({
      name: "feedback",
      description: "Pure UI feedback",
      parse: (args) => args,
      async execute(_context, text) {
        if (text === "HOME_BACKGROUND_REFERENCE") {
          feedbackWaiting = true;
          await new Promise<void>((resolve) => {
            releaseFeedback = resolve;
          });
        }
        feedbacks++;
        return { output: `Feedback ${text}` };
      },
    });
    ctx.commands.register({
      name: "fail",
      description: "Safe callback errors",
      parse: (args) => args,
      execute() {
        throw new RuntimeError(
          "PERMISSION_DENIED",
          "token=fixture-secret\x1b[31m denied",
        );
      },
    });
  },
};

const setup = await createTestRenderer({
  width: 110,
  height: 36,
  exitOnCtrlC: false,
});
async function frame() {
  await act(async () => {
    await setup.renderOnce();
  });
}
async function until(ready: () => boolean | Promise<boolean>, label: string) {
  for (let i = 0; i < 350; i++) {
    await act(async () => {
      await Bun.sleep(10);
      await setup.renderOnce();
    });
    if (await ready()) return;
  }
  throw new Error(`${label}\n${setup.captureCharFrame()}`);
}
async function send(text: string) {
  await act(async () => {
    await setup.mockInput.pasteBracketedText(text);
    setup.mockInput.pressEnter();
  });
  await frame();
}
async function idle() {
  await until(
    () =>
      !setup.renderer.root.findDescendantById("request-status") &&
      !setup.renderer.root.findDescendantById("extension-activity"),
    "Operation did not finish",
  );
}
const node = (id: string) => setup.renderer.root.findDescendantById(id);
const feedback = () => node("command-feedback-popup");
async function closeFeedback() {
  await until(() => !!feedback(), "Команда не показала отдельный результат");
  await act(async () => setup.mockInput.pressEnter());
  await until(() => !feedback(), "Окно результата не закрылось");
}
let application: ReturnType<typeof runOpenTuiAgent> | undefined;
try {
  await act(async () => {
    application = runOpenTuiAgent(
      { cwd: firstRoot },
      undefined,
      false,
      false,
      defaultExtensions([extension]),
      async () => setup.renderer,
    );
    await Bun.sleep(20);
  });
  await until(
    () => !!setup.renderer.root.findDescendantById("welcome"),
    "No welcome screen",
  );
  await until(
    () => activations === 1,
    "Scope did not activate before a prompt",
  );
  await send("/help");
  await until(
    () => setup.captureCharFrame().includes("Неизвестная команда /help"),
    "Removed help command was not rejected",
  );
  assert.ok(!setup.captureCharFrame().includes("быстрые команды"));
  assert.equal(peeks, 0);
  assert.equal(modelCalls, 0);
  assert.equal(
    setup.renderer.root.findDescendantById("session-tabs"),
    undefined,
  );
  await act(async () => setup.mockInput.pressEnter());
  await until(() => {
    const frame = setup.captureCharFrame();
    return (
      !setup.renderer.root.findDescendantById("command-feedback-popup") &&
      !frame.includes("Неизвестная команда /help") &&
      frame.includes("Shift+Tab режим") &&
      frame.includes("F4 разрешения")
    );
  }, "Home error did not close or the composer shortcuts did not return");

  await act(async () => {
    await setup.mockInput.pasteBracketedText("/pe");
  });
  await until(
    () => setup.captureCharFrame().includes("Read workspace-a"),
    "Autocomplete omitted contributions",
  );
  for (const direction of ["ARROW_DOWN", "ARROW_UP", "ARROW_DOWN"]) {
    await act(async () => {
      setup.mockInput.pressKey(direction);
    });
    await frame();
  }
  await act(async () => {
    setup.mockInput.pressTab();
  });
  assert.equal(setup.renderer.currentFocusedEditor?.plainText, "/peek ");
  assert.equal(peeks, 0);
  await act(async () => {
    setup.mockInput.pressEnter();
  });
  await until(() => peeks === 1, "Completion did not submit exactly once");
  await idle();
  assert.equal(parses, 1);
  assert.equal(modelCalls, 0);
  assert.equal(activations, 1);
  assert.equal(cleanups, 0);
  assert.ok(!setup.renderer.root.findDescendantById("welcome"));
  await closeFeedback();
  await send("/report");
  const reportIdentity = JSON.stringify(["fixture.commands", "report"]);
  await until(
    () => !!feedback() && setup.captureCharFrame().includes("Отчёт расширения"),
    "Расширение не показало свой результат в отдельном окне",
  );
  assert.ok(!node(`chat-card-${reportIdentity}`));
  await idle();
  assert.ok(setup.captureCharFrame().includes("Отчёт расширения"));
  assert.ok(setup.captureCharFrame().includes("Файлы проекта проверены"));
  if (process.env.CHISEL_CAPTURE_DIR) {
    const folder = process.env.CHISEL_CAPTURE_DIR;
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "commands.txt"), setup.captureCharFrame());
    const spans = setup.captureSpans();
    await writeFile(
      join(folder, "commands.json"),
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
  const reportStore = await projectSessionStore(firstRoot);
  const reportSummary = (await reportStore.list())[0];
  assert.ok(reportSummary);
  const reportSession = await reportStore.load(reportSummary.id);
  const reportInvocation = Object.values(
    reportSession.runtime?.invocations ?? {},
  ).find((item) => item.name === "ext:fixture.commands:report");
  assert.equal(reportInvocation?.result?.output, "Файлы проекта проверены");
  assert.equal(
    reportInvocation?.result?.presentation?.view.cards?.[0]?.title,
    "Отчёт расширения",
  );
  assert.equal(reportSession.chatPresentations?.length ?? 0, 0);
  await act(async () => {
    setup.mockInput.pressTab();
  });
  await until(
    () => setup.captureCharFrame().includes("Открыть · Enter"),
    "Действие карточки недоступно в окне результата",
  );
  await act(async () => setup.mockInput.pressEnter());
  await until(
    () =>
      !!node("extension-details-popup") &&
      setup.captureCharFrame().includes("Проверено без запроса к модели"),
    "Результат не открыл представление своего расширения",
  );
  await act(async () => setup.mockInput.pressEscape());
  await until(
    () => !node("extension-details-popup"),
    "Подробности не закрылись",
  );
  assert.ok(!setup.captureCharFrame().includes("Файлы проекта проверены"));
  assert.equal(modelCalls, 0);
  await send("/peek bad");
  await until(
    () =>
      !!feedback() && setup.captureCharFrame().includes("Неверные аргументы"),
    "Parse diagnostic was not rendered",
  );
  assert.equal(peeks, 1);
  await closeFeedback();
  await send("/Peek");
  await closeFeedback();
  assert.equal(peeks, 1);
  assert.equal(modelCalls, 0);
  await send("/change denied");
  await until(
    () => !!setup.renderer.root.findDescendantById("approval-popup"),
    "Command tool did not open the ordinary approval popup",
  );
  await act(async () => {
    setup.mockInput.pressKey("n");
  });
  await idle();
  assert.equal(
    await readFile(join(firstRoot, "note.txt"), "utf8"),
    "initial\n",
  );
  await until(
    () =>
      !!feedback() && setup.captureCharFrame().includes("PERMISSION_DENIED"),
    "Отказ не появился в результате команды",
  );
  await closeFeedback();
  assert.equal(modelCalls, 0);
  await send("/permissions acceptEdits");
  await send("/change changed");
  await until(() => changes === 2, "Write command did not dispatch");
  await idle();
  await closeFeedback();
  assert.equal(
    await readFile(join(firstRoot, "note.txt"), "utf8"),
    "changed\n",
  );
  assert.equal(modelCalls, 0);
  const store = await projectSessionStore(firstRoot);
  let sessions = await store.list();
  assert.equal(sessions.length, 1, "Home allocated more than one session/tab");
  let persisted = await store.load(sessions[0]?.id ?? "");
  assert.equal(
    persisted.messages.length,
    0,
    "Command output leaked into model history",
  );
  assert.ok(Object.keys(persisted.runtime?.workspaceObservations ?? {}).length);
  assert.ok(
    Object.values(persisted.runtime?.invocations ?? {}).some(
      (record) => record.name === "write_file" && record.state === "succeeded",
    ),
  );
  await send("/plan");
  await send("/change plan-denied");
  await until(() => changes === 3, "Plan command missing");
  await idle();
  assert.equal(
    await readFile(join(firstRoot, "note.txt"), "utf8"),
    "changed\n",
  );
  await until(
    () =>
      !!feedback() && setup.captureCharFrame().includes("MODE_RESTRICTION"),
    "Режим Plan не показал причину отказа",
  );
  await closeFeedback();
  await send("/build");
  await send("/permissions dontAsk");
  await send("/empty");
  await idle();
  await closeFeedback();
  assert.equal(emptyWrites, 0);
  await send("/recover");
  await until(
    () =>
      !!feedback() && setup.captureCharFrame().includes("PERMISSION_DENIED"),
    "Результат отклонённого инструмента не показан в окне команды",
  );
  assert.ok(setup.captureCharFrame().includes("PERMISSION_DENIED"));
  assert.ok(!setup.captureCharFrame().includes("FALSE_SUCCESS"));
  await closeFeedback();
  await send("/fail");
  await until(() => !!feedback(), "Ошибка callback не показана");
  assert.ok(!setup.captureCharFrame().includes("fixture-secret"));
  assert.ok(setup.captureCharFrame().includes("fixture.commands"));
  await closeFeedback();
  await send("/large");
  await until(async () => {
    persisted = await store.load(sessions[0]?.id ?? "");
    return Object.values(persisted.runtime?.invocations ?? {}).some(
      (record) =>
        record.name === "ext:fixture.commands:large" &&
        record.state === "succeeded",
    );
  }, "Large tool did not reach its terminal checkpoint");
  await idle();
  persisted = await store.load(sessions[0]?.id ?? "");
  const large = Object.values(persisted.runtime?.invocations ?? {}).find(
    (record) => record.name === "ext:fixture.commands:large",
  );
  assert.equal(large?.state, "succeeded");
  assert.equal(large?.toolSource?.type, "extension");
  assert.equal(
    large?.result?.details?.extension &&
      (large.result.details.extension as { id: string }).id,
    "fixture.commands",
  );
  assert.ok(large?.result?.artifact);
  const home =
    process.platform === "win32"
      ? join(storage, "ChiselCode")
      : join(storage, "chiselcode");
  const artifactDirectory = join(home, "sessions", "artifacts", persisted.id);
  const artifacts = await readdir(artifactDirectory);
  assert.equal(
    artifacts.filter((file) => file.endsWith(".txt")).length,
    1,
    "Command duplicated a normalized tool artifact",
  );
  assert.ok(
    !(
      await readFile(join(artifactDirectory, artifacts[0] ?? ""), "utf8")
    ).includes("fixture-secret"),
  );
  await closeFeedback();

  await send("/pause mixed");
  await until(() => waits.has("mixed"), "Command did not become active");
  assert.ok(node("extension-activity"));
  assert.doesNotMatch(setup.captureCharFrame(), /> \/pause mixed|Завершено за/);
  const browserAddress =
    "extension-builtin.browser/browser-address/pane:builtin.browser/browser";
  await send("/browser");
  await until(() => !!node(browserAddress), "Браузер ждал завершения команды");
  assert.equal(waits.get("mixed")?.signal.aborted, false);
  await send("/browser");
  await until(
    () => !node(browserAddress),
    "Повторный /browser не скрыл панель",
  );
  // Only ordinary prompts need this fixture provider key. All commands above ran without one.
  process.env.OPENAI_API_KEY = "fixture-offline-model-key";
  await send("queued prompt");
  assert.equal(modelCalls, 0);
  await send("/plan");
  await send("/peek");
  const peekBefore = peeks;
  waits.get("mixed")?.release();
  await until(() => modelCalls === 1, "Prompt was not queued behind command");
  assert.equal(peeks, peekBefore, "Command overtook the queued prompt");
  releaseModel();
  await until(
    () => peeks === peekBefore + 1,
    "Queued command did not run behind prompt",
  );
  await idle();
  await closeFeedback();
  assert.equal(
    executionOrder.at(-1),
    "peek:plan",
    "Queued command lost submit-time mode",
  );
  persisted = await store.load(persisted.id);
  assert.equal(persisted.messages.length, 2);
  assert.ok(
    persisted.messages.every((message) =>
      message.content.every((block) => block.type === "text"),
    ),
  );

  await send("/pause collision");
  await until(() => waits.has("collision"), "No collision wait");
  const beforeCollisionParse = parses;
  await send("/peek");
  await until(
    () => parses === beforeCollisionParse + 1,
    "Command was not prepared before changing skill membership",
  );
  const beforeCollision = peeks;
  const skill = join(userSkillsDir(), "peek");
  await mkdir(skill, { recursive: true });
  await writeFile(
    join(skill, "SKILL.md"),
    "---\nname: peek\ndescription: New skill\n---\nInspect project.\n",
  );
  waits.get("collision")?.release();
  await idle();
  assert.equal(
    peeks,
    beforeCollision,
    "Stale command intercepted a newly added skill",
  );
  await until(
    () =>
      setup
        .captureCharFrame()
        .replace(/\s+/g, " ")
        .includes("conflicts with skill /peek"),
    "No skill collision diagnostic",
  );
  await rm(skill, { recursive: true });
  await closeFeedback();

  await send("/build");
  await send("/pause first-tab");
  await until(() => waits.has("first-tab"), "First tab is not running");
  await send("/feedback discarded");
  await act(async () => {
    setup.mockInput.pressKey("g", { ctrl: true });
  });
  await frame();
  await send("/pause second-tab");
  await until(() => waits.has("second-tab"), "Second tab is not running");
  assert.notEqual(
    waits.get("first-tab")?.sessionId,
    waits.get("second-tab")?.sessionId,
  );
  assert.equal(activations, 1);
  await act(async () => {
    setup.mockInput.pressKey("ARROW_LEFT", { meta: true });
  });
  await frame();
  await act(async () => {
    setup.mockInput.pressCtrlC();
  });
  await until(
    () => waits.get("first-tab")?.signal.aborted === true,
    "Ctrl+C did not abort command tool",
  );
  await idle();
  assert.equal(waits.get("second-tab")?.signal.aborted, false);
  assert.equal(feedbacks, 0, "Cancelled queue callback replayed");
  assert.equal(cleanups, 0, "Tab cancellation disposed workspace services");
  waits.get("second-tab")?.release();
  await act(async () => {
    setup.mockInput.pressKey("ARROW_RIGHT", { meta: true });
  });
  await frame();
  await idle();
  await closeFeedback();
  await send("/feedback ordinary");
  await until(() => feedbacks === 1, "Feedback callback did not finish");
  await idle();
  await closeFeedback();
  assert.equal(feedbacks, 1);
  assert.equal(modelCalls, 1);

  // Opening the native picker stays responsive while B is activating. Esc
  // cancels only this selection; late B must not replace the admitted A root.
  await act(async () => {
    setup.mockInput.pressKey("g", { ctrl: true });
  });
  await frame();
  await send(`/cwd\t${secondRoot}`);
  await until(
    () => activations === 2,
    "Second workspace activation did not start",
  );
  await send("/cwd");
  await until(
    () => !!setup.renderer.root.findDescendantById("projects-popup"),
    "Project picker waited for the pending workspace activation",
  );
  await act(async () => setup.mockInput.pressEscape());
  await until(
    () =>
      !setup.renderer.root.findDescendantById("projects-popup") &&
      !!setup.renderer.currentFocusedEditor,
    "Picker cancellation did not restore the original editor",
  );
  await act(async () => setup.mockInput.pressKey("u", { ctrl: true }));
  releaseSecond();
  await until(
    () => cleanups === 1,
    "Cancelled selection retained its unused scope",
  );
  assert.equal(peeks, beforeCollision, "Cancelled opening executed a command");
  assert.ok(setup.captureCharFrame().includes("workspace-a"));
  assert.equal(
    setup.renderer.root.findDescendantById("session-tab-3"),
    undefined,
  );

  // Reopen B through real admission; the abandoned scope has no conversation
  // owner. Borrowed activation cancellation is also covered in extensions-lifecycle.
  await send(`/cwd\t${secondRoot}`);
  await until(
    () => activations === 3,
    "Second project did not reactivate after cancellation",
  );
  releaseSecond();
  await until(
    () =>
      setup.captureCharFrame().includes("workspace-b") &&
      !!setup.renderer.currentFocusedEditor,
    "Explicit project selection did not restore the editor",
  );
  await send("/pause b-cancel");
  await until(
    () => waits.has("b-cancel"),
    "No command owner for the new project",
  );
  const beforeCancelParse = parses;
  await send("/peek");
  await until(
    () => parses === beforeCancelParse + 1,
    "Command was not queued before cancellation",
  );
  await act(async () => {
    setup.mockInput.pressCtrlC();
  });
  await until(
    () => waits.get("b-cancel")?.signal.aborted === true,
    "New project's command did not cancel",
  );
  await idle();
  assert.equal(
    peeks,
    beforeCollision,
    "Cancelled command queue executed later",
  );
  await send("/feedback HOME_BACKGROUND_REFERENCE");
  await until(
    () => feedbackWaiting,
    "Feedback did not become active in its owner",
  );
  await act(async () => {
    setup.mockInput.pressKey("ARROW_LEFT", { meta: true });
  });
  await frame();
  releaseFeedback();
  await until(
    () => feedbacks === 2,
    "The original conversation lost its late callback",
  );
  await frame();
  assert.equal(
    peeks,
    beforeCollision,
    "Cancelled activation wait executed a command later",
  );
  assert.equal(
    cleanups,
    1,
    "Cancelling a command disposed a conversation's scope",
  );
  assert.ok(
    !setup.captureCharFrame().includes("Feedback HOME_BACKGROUND_REFERENCE"),
    "A late home command stole the selected conversation",
  );
  assert.ok(setup.renderer.root.findDescendantById("session-tab-3"));
  const otherSessions = await (await projectSessionStore(secondRoot)).list();
  assert.equal(otherSessions.length, 1);
  await act(async () => {
    setup.mockInput.pressKey("g", { ctrl: true });
  });
  await frame();
  await send(`/cwd\n${firstRoot}`);
  await until(
    () =>
      setup.captureCharFrame().includes("workspace-a") &&
      !!setup.renderer.currentFocusedEditor,
    "Original project did not restore its editor after cwd",
  );
  await act(async () => setup.mockInput.pasteBracketedText("/pe"));
  await until(
    () => setup.captureCharFrame().includes("Read workspace-a"),
    "Original project's command suggestions did not become ready",
  );
  await act(async () => setup.mockInput.pressEnter());
  await frame(); // First Enter accepts the visible suggestion only.
  assert.equal(peeks, beforeCollision);
  await act(async () => {
    setup.mockInput.pressEscape();
    // A raw Esc uses the terminal decoder deadline; then verify the visible editor.
    await Bun.sleep(120);
  });
  await until(
    () => !!setup.renderer.currentFocusedEditor,
    "Escape did not leave the home editor ready",
  );
  assert.ok(!setup.captureCharFrame().includes("Read workspace-b"));
  await act(async () => {
    setup.mockInput.pressKey("a", { ctrl: true });
    setup.mockInput.pressKey("k", { ctrl: true });
  });
  await send("/exit");
  await application;
  assert.equal(cleanups, 3);
  sessions = await store.list();
  assert.equal(sessions.length, 2);
  process.stdout.write(
    "Command contributions: TUI dispatch, tools, queue, cancellation, checkpoints and artifacts verified\n",
  );
} finally {
  releaseModel();
  releaseSecond();
  releaseFeedback();
  for (const wait of waits.values()) wait.release();
  if (application) {
    process.emit("SIGTERM");
    await application.catch(() => {});
  }
  setup.renderer.destroy();
  server.stop(true);
  await rm(storage, { recursive: true, force: true });
}
