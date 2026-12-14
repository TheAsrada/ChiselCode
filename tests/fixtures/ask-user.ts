import assert from "node:assert/strict";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createTestRenderer } from "@opentui/core/testing";
import { execa } from "execa";
import { act } from "react";

import { projectSessionStore } from "../../src/sessions/project-store.js";
import { runOpenTuiAgent } from "../../src/ui/opentui-agent.js";

const directory = await realpath(
  await mkdtemp(join(tmpdir(), "chisel-ask-user-")),
);
const root = join(directory, "проект с пробелом");
await mkdir(root);
for (const name of [
  "XDG_CONFIG_HOME",
  "XDG_DATA_HOME",
  "APPDATA",
  "LOCALAPPDATA",
])
  process.env[name] = join(directory, "home");
process.env.OPENAI_API_KEY = "fixture-subagent-secret-key";
type RequestBody = {
  messages: Array<{ role: string; content: unknown }>;
  tools?: Array<{ function: { name: string } }>;
};
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const ui = await createTestRenderer({
  width: 120,
  height: 40,
  exitOnCtrlC: false,
});
async function capture(name: string) {
  const folder = process.env.CHISEL_CAPTURE_DIR;
  if (!folder) return;
  await mkdir(folder, { recursive: true });
  await act(async () => {
    await ui.renderOnce();
    await ui.renderOnce();
  });
  await writeFile(join(folder, `${name}.txt`), ui.captureCharFrame());
  const spans = ui.captureSpans();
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
}

const toolResponse = (
  calls: Array<{ name: string; input: unknown; id: string }>,
) =>
  new Response(
    `data: ${JSON.stringify({ id: "fixture", choices: [{ index: 0, delta: { tool_calls: calls.map((call, index) => ({ index, id: call.id, type: "function", function: { name: call.name, arguments: JSON.stringify(call.input) } })) }, finish_reason: "tool_calls" }] })}\n\ndata: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 150, completion_tokens: 25 } })}\n\ndata: [DONE]\n\n`,
    { headers: { "Content-Type": "text/event-stream" } },
  );
const textResponse = (text: string) =>
  new Response(
    `data: ${JSON.stringify({ id: "fixture", choices: [{ index: 0, delta: { content: text }, finish_reason: "stop" }] })}\n\ndata: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 120, completion_tokens: 20 } })}\n\ndata: [DONE]\n\n`,
    { headers: { "Content-Type": "text/event-stream" } },
  );
let childAnswer = "";
let parentAnswer = "";
const initial = {
  id: "format",
  name: "ask_user",
  input: {
    question: "В каком формате сохранить отчёт?",
    options: ["CSV", "JSON"],
    recommended: 2,
  },
};
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  idleTimeout: 0,
  async fetch(request) {
    if (new URL(request.url).pathname.endsWith("/models"))
      return Response.json({
        data: [
          {
            id: "fixture-model",
            context_window: 65536,
            max_output_tokens: 4096,
          },
        ],
      });
    const body = (await request.json()) as RequestBody;

    const system = String(body.messages[0]?.content);
    const tools = body.tools?.map((item) => item.function.name) ?? [];
    const results = body.messages.filter((item) => item.role === "tool");
    const goal = JSON.stringify(
      body.messages.filter((item) => item.role === "user"),
    );
    if (system.includes("Поручение выполняется отдельным помощником.")) {
      assert.ok(tools.includes("ask_user") && !tools.includes("write_file"));
      if (!results.length)
        return toolResponse([
          {
            ...initial,
            id: "scope",
            input: {
              question: "Какие записи учитывать?",
              options: ["Все", "Только новые"],
            },
          },
        ]);
      childAnswer = String(results[0]?.content);
      return textResponse("Анализ завершён");
    }
    if (goal.includes("Автоматически")) {
      assert.ok(!system.includes("ask_user") && !tools.includes("ask_user"));
      return textResponse("Допущение — CSV");
    }
    assert.ok(tools.includes("ask_user"));
    if (goal.includes("CLI")) {
      if (results.length) return textResponse(String(results[0]?.content));
      return toolResponse([
        {
          ...initial,
          input: {
            ...initial.input,
            question: "Формат?\u001b[31m fixture-subagent-secret-key",
          },
        },
      ]);
    }
    if (!results.length)
      return toolResponse([
        initial,
        {
          id: "write",
          name: "write_file",
          input: { path: "report.json", content: "[]" },
        },
      ]);
    parentAnswer = String(results[0]?.content);
    if (results.length === 2) {
      const name = tools.find((t) => t.includes("submit_readonly"));
      assert.ok(name);
      return toolResponse([
        {
          id: "delegate",
          name,
          input: {
            task: "Изучи состав отчёта",
            label: "Анализ отчёта",
            context: "none",
          },
        },
      ]);
    }
    return textResponse("Основной чат свободен");
  },
});
await mkdir(join(directory, "home", "chiselcode"), { recursive: true });
const configPath = join(directory, "home", "chiselcode", "config.json");
await writeFile(
  configPath,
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
    lsp: { mode: "off", servers: {} },
    web: { enabled: false },
  }),
);

const run = (...args: string[]) =>
  execa(
    process.env.CHISEL_ASK_BINARY ?? process.execPath,
    [
      ...(process.env.CHISEL_ASK_BINARY ? [] : ["src/cli.ts"]),
      "--cwd",
      root,

      ...args,
    ],
    { reject: false },
  );
const cli = (...args: string[]) => run("--json", ...args);
const visible = async (label: string) => {
  const deadline = Date.now() + 8000;
  do {
    await act(async () => {
      await Bun.sleep(10);
      await ui.renderOnce();
    });
    if (ui.captureCharFrame().includes(label)) return;
  } while (Date.now() < deadline);
  throw new Error(`${label}\n${ui.captureCharFrame()}`);
};
async function press(key: string) {
  await act(async () => {
    ui.mockInput.pressKey(key);
    await ui.renderOnce();
  });
}
async function captureBoth(name: string, label: string) {
  await visible(label);
  await capture(`${name}-120x40`);
  await act(async () => ui.renderer.resize(64, 20));
  await visible(label);
  await capture(`${name}-64x20`);
  await act(async () => ui.renderer.resize(120, 40));
}
try {
  const first = await cli("--mode", "plan", "CLI отчёт");
  assert.equal(first.exitCode, 3, first.stderr + first.stdout);
  const saved = JSON.parse(first.stdout);
  const store = await projectSessionStore(root);
  const turnId = (await store.load(saved.sessionId)).runtime?.turnId;
  assert.ok(turnId);
  assert.equal(saved.status, "question_required");
  assert.ok(
    !saved.pendingQuestion.question.includes("\x1b") &&
      !first.stdout.includes("fixture-subagent-secret-key"),
  );
  const resume = [
    "--resume",
    saved.sessionId,
    "--answer",
    `${saved.pendingQuestion.id}:XML`,
  ];
  const second = await cli(...resume);
  assert.equal(second.exitCode, 0, second.stderr + second.stdout);
  assert.equal((await store.load(saved.sessionId)).runtime?.turnId, turnId);
  assert.match(JSON.parse(second.stdout).text, /XML/);
  assert.equal((await cli(...resume)).exitCode, 1);
  await writeFile(
    join(root, ".chiselrc"),
    JSON.stringify({ questions: "assume" }),
  );
  assert.equal((await cli("Автоматически")).exitCode, 0);
  const start = await cli("--questions", "ask", "Подготовь отчёт");
  assert.equal(start.exitCode, 3, start.stderr + start.stdout);
  await rm(join(root, ".chiselrc"));
  const plain = await run("Сохрани отчёт");
  assert.equal(plain.exitCode, 3, plain.stderr);
  const pendingId = /--resume ([a-f0-9-]+) --answer/.exec(plain.stderr)?.[1];
  assert.ok(pendingId, plain.stderr);
  const session = await store.load(JSON.parse(start.stdout).sessionId);
  const application = runOpenTuiAgent(
    { cwd: root, configPath, resume: session.id },
    session,
    false,
    false,
    undefined,
    async () => ui.renderer,
  );
  await captureBoth("question", "В каком формате");
  await press("RETURN");
  await captureBoth("approval", "Подтвердите изменение");
  await press("n");
  await visible("Основной чат свободен");
  assert.match(parentAnswer, /JSON/);
  assert.ok(!(await Bun.file(join(root, "report.json")).exists()));
  await press("F7");
  await visible("!1");
  await press("ARROW_DOWN");
  await captureBoth("agents", "Ответить");
  await press("RETURN");
  await visible("Вопрос · Анализ отчёта");
  await act(async () => {
    await ui.mockInput.pasteBracketedText("Архив");
  });
  await visible("Архив");
  await press("RETURN");
  await visible("✓ Готово");
  assert.match(childAnswer, /Архив/);
  assert.ok(
    !JSON.stringify((await store.load(session.id)).messages).includes("Архив"),
  );
  await press("F7");
  await visible("Основной чат свободен");
  await act(async () => {
    await ui.mockInput.pasteBracketedText(`/resume ${pendingId}`);
    ui.mockInput.pressEnter();
  });
  await visible("В каком формате");
  await press("ESCAPE");
  await visible("Остановлено");
  const cancelled = await store.load(pendingId);
  assert.equal(cancelled.runtime?.invocations.format?.state, "cancelled");
  assert.equal(cancelled.runtime?.invocations.write, undefined);
  await act(async () => {
    await ui.mockInput.pasteBracketedText("/exit");
    ui.mockInput.pressEnter();
  });
  await application;
  console.log("ask_user passed");
} finally {
  server.stop(true);
  ui.renderer.destroy();
  await rm(directory, { recursive: true, force: true });
}
