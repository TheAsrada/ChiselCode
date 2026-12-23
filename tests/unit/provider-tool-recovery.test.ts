import { afterEach, expect, test } from "bun:test";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_PROJECT_CONFIG } from "../../src/config/load.js";
import { ContextManager } from "../../src/context/context-manager.js";
import { partitionTranscript } from "../../src/context/partition.js";
import { OpenAIProtocolAdapter } from "../../src/providers/drivers/openai-chat.js";
import {
  AgentRuntime,
  type RuntimeOptions,
} from "../../src/runtime/agent-runtime.js";
import { RuntimeEventBus } from "../../src/runtime/events.js";
import { retryProviderStream } from "../../src/runtime/provider-stream.js";
import { TurnRunner } from "../../src/runtime/turn-runner.js";
import { ApprovalGate } from "../../src/security/approval.js";
import { createSession } from "../../src/sessions/store.js";
import { createLocalToolRuntime } from "../../src/tools/local-runtime.js";
import type {
  ProviderAdapter,
  ProviderRequest,
  StreamEvent,
} from "../../src/types/domain.js";
import { quoteShellArg } from "../helpers/shell.js";

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "chisel-provider-recovery-"));
  roots.push(root);
  const session = createSession(root, "openai-compatible", "mock");
  const events = new RuntimeEventBus(session.id);
  const gate = new ApprovalGate(
    DEFAULT_PROJECT_CONFIG,
    {
      approvalMode: "bypassPermissions",
      allowBypassPermissions: true,
      autoApprove: false,
      allowedTools: new Set(),
      nonInteractive: true,
    },
    { requestApproval: async () => "unavailable" },
  );
  const tools = createLocalToolRuntime(root, [], gate, session, [], {
    events,
    artifactDirectory: join(root, ".artifacts"),
  });
  return {
    root,
    session,
    events,
    tools,
    run(
      provider: ProviderAdapter,
      signal?: AbortSignal,
      options: RuntimeOptions = {},
    ) {
      return new AgentRuntime(
        provider,
        new ContextManager({ maxOutputTokens: 4096 }, events),
        {
          selectForTurn: () => tools.catalog.selectForTurn(),
          execute: (calls, abort) => tools.scheduler.execute(calls, abort),
        },
        "system",
        events,
      ).run(session, "Create a landing page", { ...options, signal });
    },
  };
}
function completed(text = "Готово"): StreamEvent {
  return {
    type: "turn_complete",
    message: { role: "assistant", content: [{ type: "text", text }] },
    stopReason: "end_turn",
    usage: { inputTokens: 1, outputTokens: 1 },
  };
}

for (const phase of ["headers", "tool", "cancel"] as const)
  test(`stalled provider ${phase} ends the wait and aborts the SDK request`, async () => {
    const events = new RuntimeEventBus("stall");
    const user = new AbortController();
    let networkSignal: AbortSignal | null | undefined;
    const release = Promise.withResolvers<void>();
    const fragment = {
      choices: [
        {
          delta: {
            tool_calls: [
              {
                index: 0,
                id: "call",
                function: { name: "write_file", arguments: '{"path":' },
              },
            ],
          },
        },
      ],
    };
    const failures: (string | undefined)[] = [];
    events.subscribe((event) => {
      if (event.type === "provider_tool_delta") release.resolve();
      if (event.type === "provider_failed") failures.push(event.errorCode);
    });
    const provider = new OpenAIProtocolAdapter({
      apiKey: "fixture",
      maxRetries: 0,
      async fetch(_input, init) {
        networkSignal = init?.signal;
        if (phase !== "tool") {
          release.resolve();
          await new Promise<void>((resolve) =>
            networkSignal?.addEventListener("abort", () => resolve(), {
              once: true,
            }),
          );
          networkSignal?.throwIfAborted();
        }
        return new Response(
          new ReadableStream({
            start(controller) {
              networkSignal?.addEventListener(
                "abort",
                () => controller.error(networkSignal?.reason),
                { once: true },
              );
              controller.enqueue(
                new TextEncoder().encode(
                  `data: ${JSON.stringify(fragment)}\n\n`,
                ),
              );
            },
          }),
          { headers: { "content-type": "text/event-stream" } },
        );
      },
    });
    const turn = new TurnRunner(
      provider,
      events,
      undefined,
      undefined,
      150,
    ).run(
      {
        model: "mock",
        system: "",
        messages: [],
        tools: [],
        signal: user.signal,
      },
      0,
    );
    const expected = phase === "cancel" ? "cancelled" : "timeout";
    await release.promise;
    if (phase === "cancel") user.abort();
    await expect(turn).rejects.toMatchObject({
      code: expected,
      ...(phase === "tool"
        ? { message: expect.stringContaining("Поток ответа") }
        : {}),
    });
    expect(networkSignal?.aborted).toBe(true);
    expect(failures).toEqual([expected]);
  });
for (const failure of ["invalid_tool_arguments", "output_truncated"] as const)
  test(`${failure}: regenerate without executing the rejected call or saving its prose`, async () => {
    const setup = await fixture();
    const requests: ProviderRequest[] = [];
    let recoveries = 0;
    const spend: number[] = [];
    setup.events.subscribe((event) => {
      if (event.type === "provider_response_recovery") recoveries++;
    });
    const content =
      '<h1>Привет!</h1>\n<script>const x = "C:\\\\tmp";</script>\n';
    const provider: ProviderAdapter = {
      providerId: "openai-compatible",
      async *streamChat(request) {
        requests.push(request);
        if (requests.length === 1) {
          yield { type: "text_delta", text: "Rejected partial prose" };
          if (failure === "invalid_tool_arguments")
            yield {
              type: "error",
              code: failure,
              message: "Malformed JSON",
              usage: { inputTokens: 1, outputTokens: 4 },
            };
          else
            yield {
              type: "turn_complete",
              message: {
                role: "assistant",
                content: [
                  {
                    type: "tool_use",
                    id: "rejected",
                    name: "write_file",
                    input: { path: "must-not-exist", content: "partial" },
                  },
                ],
              },
              stopReason: "length",
              usage: { inputTokens: 1, outputTokens: 4096 },
            };
        } else if (requests.length === 2) {
          yield {
            type: "turn_complete",
            message: {
              role: "assistant",
              content: [
                {
                  type: "tool_use",
                  id: "valid",
                  name: "write_file",
                  input: { path: "landing.html", content },
                },
              ],
            },
            stopReason: "tool_use",
            usage: { inputTokens: 1, outputTokens: 1 },
          };
        } else yield completed();
      },
    };
    const result = await setup.run(provider, undefined, {
      onSessionUsage: ({ totalTokens }) =>
        spend.push(totalTokens.inputTokens + totalTokens.outputTokens),
    });
    const firstSpend = failure === "invalid_tool_arguments" ? 5 : 4097;
    expect(spend).toEqual([firstSpend, firstSpend + 2, firstSpend + 4]);
    expect(result.session.totalTokens.inputTokens).toBe(3);
    expect(result.session.totalTokens.outputTokens).toBe(firstSpend + 1);
    expect(result.status).toBe("completed");
    expect(result.text).toBe("Готово");
    expect(await readFile(join(setup.root, "landing.html"), "utf8")).toBe(
      content,
    );
    expect(await readdir(setup.root)).not.toContain("must-not-exist");
    expect(requests).toHaveLength(3);
    expect(requests[1]?.system).toBe(requests[0]?.system);
    expect(JSON.stringify(requests[1]?.messages.at(-1))).toContain(
      "valid JSON objects",
    );
    expect(JSON.stringify(requests[1]?.messages.at(-1))).toContain(
      "small complete tool calls",
    );
    expect(requests[2]?.system).toBe(requests[0]?.system);
    expect(requests.every((request) => request.maxTokens === 4096)).toBe(true);
    expect(recoveries).toBe(1);
    expect(JSON.stringify(setup.session.messages)).not.toContain(
      "Rejected partial prose",
    );
    expect(setup.session.runtime?.invocations.rejected).toBeUndefined();
    expect(setup.session.runtime?.invocations.valid?.state).toBe("succeeded");
  });

test("recovery has a fixed limit and never executes malformed tool arguments", async () => {
  const setup = await fixture();
  let attempts = 0;
  const provider: ProviderAdapter = {
    providerId: "mock",
    async *streamChat() {
      attempts++;
      yield {
        type: "error",
        code: "invalid_tool_arguments",
        message: "Malformed JSON",
      };
    },
  };
  const result = await setup.run(provider);
  expect(attempts).toBe(3);
  expect(result).toMatchObject({
    status: "failed",
    errorCode: "invalid_tool_arguments",
  });
  expect(Object.keys(setup.session.runtime?.invocations ?? {})).toHaveLength(0);
  expect(await readdir(setup.root)).toEqual([]);
});

test("cancellation during recovery prevents a second provider call", async () => {
  const setup = await fixture();
  const abort = new AbortController();
  let attempts = 0;
  setup.events.subscribe((event) => {
    if (event.type === "provider_response_recovery") abort.abort();
  });
  const provider: ProviderAdapter = {
    providerId: "mock",
    async *streamChat() {
      attempts++;
      yield {
        type: "error",
        code: "output_truncated",
        message: "Limit reached",
        usage: { inputTokens: 20, outputTokens: 10 },
      };
    },
  };
  const spend: number[] = [];
  const result = await setup.run(provider, abort.signal, {
    onSessionUsage: ({ totalTokens }) =>
      spend.push(totalTokens.inputTokens + totalTokens.outputTokens),
  });
  expect(spend).toEqual([30]);
  expect(result.session.totalTokens).toEqual({
    inputTokens: 20,
    outputTokens: 10,
  });
  expect(attempts).toBe(1);
  expect(result.status).toBe("cancelled");
  expect(await readdir(setup.root)).toEqual([]);
});

test("every registered tool rejects non-object input before preparing or executing", async () => {
  const setup = await fixture();
  const specs = setup.tools.catalog.selectForTurn();
  expect(specs.length).toBeGreaterThan(14);
  const events: string[] = [];
  setup.events.subscribe((event) => {
    events.push(event.type);
  });
  for (const [index, spec] of specs.entries()) {
    const result = await setup.tools.scheduler.execute([
      {
        id: `invalid-${index}`,
        name: spec.name,
        input: null as unknown as Record<string, unknown>,
      },
    ]);
    expect(result[0]).toMatchObject({
      isError: true,
      errorCode: "INVALID_TOOL_INPUT",
    });
  }
  expect(events).not.toContain("tool_prepared");
  expect(events).not.toContain("tool_started");
  expect(await readdir(setup.root)).toEqual([]);
});

test("real OpenAI SDK resumes after opaque HTTP 400 without replaying a completed file write", async () => {
  const setup = await fixture();
  setup.session.messages.push(
    { role: "user", content: [{ type: "text", text: "Начни" }] },
    {
      role: "assistant",
      content: [{ type: "text", text: "Подготовлю страницу" }],
    },
  );
  let calls = 0;
  let writes = 0;
  setup.events.subscribe((event) => {
    if (event.type === "tool_started") writes++;
  });
  const provider = new OpenAIProtocolAdapter({
    apiKey: "fixture",
    maxRetries: 0,
    fetch: async (_input, init) => {
      const body = JSON.parse(String(init?.body));
      for (const message of body.messages)
        if (message.role === "assistant" && message.tool_calls?.length === 0)
          return Response.json(
            { error: { message: "Empty tool_calls" } },
            { status: 400 },
          );
      calls++;
      if (calls === 2) return new Response("data: [DONE]\n\n", { status: 400 });
      const first = calls === 1;
      if (!first) {
        expect(
          body.messages.some(
            (message: { role: string; tool_call_id?: string }) =>
              message.role === "tool" && message.tool_call_id === "saved",
          ),
        ).toBe(true);
        expect(body.messages.at(-1).role).toBe("user");
      }
      const chunk = {
        choices: [
          {
            delta: first
              ? {
                  content: "Создам файл",
                  tool_calls: [
                    {
                      index: 0,
                      id: "saved",
                      type: "function",
                      function: {
                        name: "write_file",
                        arguments: JSON.stringify({
                          path: "landing.html",
                          content: "<h1>Сохранено</h1>\n",
                        }),
                      },
                    },
                  ],
                }
              : { content: "Продолжил с сохранённого результата" },
            finish_reason: first ? "tool_calls" : "stop",
          },
        ],
      };
      return new Response(
        `data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n`,
        { headers: { "content-type": "text/event-stream" } },
      );
    },
  });
  expect(await setup.run(provider)).toMatchObject({
    status: "failed",
    errorCode: "bad_request",
  });
  expect(calls).toBe(2);
  expect(await readFile(join(setup.root, "landing.html"), "utf8")).toBe(
    "<h1>Сохранено</h1>\n",
  );
  expect(setup.session.runtime?.invocations.saved?.state).toBe("succeeded");
  expect(await setup.run(provider)).toMatchObject({
    status: "completed",
    text: "Продолжил с сохранённого результата",
  });
  expect(calls).toBe(3);
  expect(writes).toBe(1);
});

test("SDK tool calls tolerate optional nulls and scalar strings without changing the command or replaying it", async () => {
  const setup = await fixture();
  const command = `${quoteShellArg(process.execPath)} -e ${quoteShellArg("console.log('Проверка инструмента')")}`;
  const input = {
    command,
    cwd: null,
    timeout: "10000",
    background: "false",
    taskKind: null,
    label: null,
    deadlineMs: null,
    outputBytes: null,
    readySignal: null,
    targetWorktreeId: null,
    retryOf: null,
  };
  let attempts = 0;
  let starts = 0;
  setup.events.subscribe((event) => {
    if (event.type === "tool_started") starts++;
  });
  const provider = new OpenAIProtocolAdapter({
    apiKey: "fixture",
    maxRetries: 0,
    fetch: async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      const first = attempts++ === 0;
      if (!first) {
        const result = body.messages.find(
          (message: { role: string }) => message.role === "tool",
        );
        expect(result.content).toContain("Проверка инструмента");
        expect(result.content).not.toContain("INVALID_TOOL_INPUT");
      }
      return new Response(
        `data: ${JSON.stringify({ choices: [{ delta: first ? { tool_calls: [{ index: 0, id: "shell", type: "function", function: { name: "run_shell", arguments: JSON.stringify(input) } }] } : { content: "Готово" }, finish_reason: first ? "tool_calls" : "stop" }] })}\n\ndata: [DONE]\n\n`,
        { headers: { "content-type": "text/event-stream" } },
      );
    },
  });
  expect(await setup.run(provider)).toMatchObject({
    status: "completed",
    text: "Готово",
  });
  const record = setup.session.runtime?.invocations.shell;
  expect(record?.state).toBe("succeeded");
  expect(record?.input).toEqual(input);
  expect(record?.result?.details?.inputCorrections).toContain("timeout");
  const replay = await setup.tools.executor.execute({
    id: "shell",
    name: "run_shell",
    input,
  });
  expect(record?.result).toEqual(replay);
  expect(starts).toBe(1);
  expect(attempts).toBe(2);
}, 15000);

test("the model can correct a blocked call and continue with durable changes", async () => {
  const setup = await fixture();
  let attempts = 0;
  const provider: ProviderAdapter = {
    providerId: "fixture",
    async *streamChat() {
      attempts++;
      if (attempts === 6) {
        yield completed();
        return;
      }
      yield {
        type: "turn_complete",
        message: {
          role: "assistant",
          content: [
            {
              type: "tool_use",
              id: `repair-${attempts}`,
              name: attempts === 5 ? "write_file" : "run_shell",
              input:
                attempts === 5 ? { path: "recovered.txt", content: "ok" } : {},
            },
          ],
        },
        stopReason: "tool_use",
        usage: { inputTokens: 1, outputTokens: 1 },
      };
    },
  };
  expect((await setup.run(provider)).status).toBe("completed");
  expect(attempts).toBe(6);
  expect(await readFile(join(setup.root, "recovered.txt"), "utf8")).toBe("ok");
});

for (const call of [
  { name: "run_shell", input: {} },
  { name: "read_file", input: { file_path: "fixture.txt" } },
  { name: "search_files", input: { pattern: "TODO" } },
  {
    name: "run_shell",
    input: {
      command: "echo check",
      targetWorktreeId: "00000000-0000-0000-0000-000000000000",
    },
  },
])
  test(`runtime bounds repeated invalid ${call.name} calls and settles their protocol`, async () => {
    const setup = await fixture();
    let attempts = 0;
    const provider: ProviderAdapter = {
      providerId: "fixture",
      async *streamChat() {
        attempts++;
        yield {
          type: "turn_complete",
          message: {
            role: "assistant",
            content: [{ type: "tool_use", id: `bad-${attempts}`, ...call }],
          },
          stopReason: "tool_use",
          usage: { inputTokens: 1, outputTokens: 1 },
        };
      },
    };
    expect(await setup.run(provider)).toMatchObject({
      status: "failed",
      errorCode: "REPEATED_CALL_DETECTED",
    });
    expect(attempts).toBe(5);
    expect(
      partitionTranscript(setup.session.messages).every(
        (unit) => !unit.pending,
      ),
    ).toBe(true);
    expect(await readdir(setup.root)).toEqual([]);
  });

test("an empty final response after tool commentary is retried rather than reported as completed", async () => {
  const setup = await fixture();
  const requests: ProviderRequest[] = [];
  let attempts = 0;
  const provider: ProviderAdapter = {
    providerId: "fixture",
    async *streamChat(request) {
      requests.push(request);
      attempts++;
      if (attempts === 1) {
        yield { type: "text_delta", text: "Сейчас создам файл" };
        yield {
          type: "turn_complete",
          message: {
            role: "assistant",
            content: [
              { type: "text", text: "Сейчас создам файл" },
              {
                type: "tool_use",
                id: "write-once",
                name: "write_file",
                input: { path: "ok.txt", content: "сохранено" },
              },
            ],
          },
          stopReason: "tool_use",
          usage: { inputTokens: 1, outputTokens: 1 },
        };
      } else yield completed(attempts === 2 ? "" : "Файл сохранён и проверен");
    },
  };
  const result = await setup.run(provider);
  expect(result.status).toBe("completed");
  expect(attempts).toBe(3);
  // The ephemeral UI observation may be newer on retry.
  expect(requests[2]?.messages.slice(0, -1)).toEqual(
    result.session.messages.slice(0, 3),
  );
  expect(requests[2]?.messages.length).toBe(requests[1]?.messages.length);
  expect(requests[2]?.system).toBe(requests[0]?.system);
  expect(JSON.stringify(requests[2]?.messages.at(-1))).toContain("empty");
  expect(result.session.messages).toHaveLength(4);
  expect(result.session.totalTokens.inputTokens).toBe(3);
  expect(result.text).toContain("Файл сохранён и проверен");
  expect(await readFile(join(setup.root, "ok.txt"), "utf8")).toBe("сохранено");
});

test("replaying a saved write receipt does not reset the empty-response budget", async () => {
  const setup = await fixture();
  let requests = 0;
  let writes = 0;
  setup.events.subscribe((event) => {
    if (event.type === "tool_started" && event.name === "write_file") writes++;
  });
  const result = await setup.run(
    {
      providerId: "fixture",
      async *streamChat() {
        requests++;
        if (requests % 2 === 1 || requests > 8) {
          yield completed(requests > 8 ? "unexpected" : "");
          return;
        }
        yield {
          type: "turn_complete",
          message: {
            role: "assistant",
            content: [
              {
                type: "tool_use",
                id: "original",
                name: "write_file",
                input: { path: "once.txt", content: "one write" },
              },
            ],
          },
          stopReason: "tool_use",
          usage: { inputTokens: 1, outputTokens: 1 },
        };
      },
    },
    undefined,
    { recovery: "new_child" },
  );
  expect(result.status).toBe("failed");
  expect(result.error).toContain("empty response twice");
  expect(requests).toBe(5);
  expect(writes).toBe(1);
  expect(await readFile(join(setup.root, "once.txt"), "utf8")).toBe(
    "one write",
  );
});

for (const recovery of [undefined, "new_child"] as const)
  test(`different tool failures are bounded without losing completed effects (${recovery ?? "foreground"})`, async () => {
    const setup = await fixture();
    let attempts = 0;
    const provider: ProviderAdapter = {
      providerId: "fixture",
      async *streamChat() {
        attempts++;
        const call =
          attempts === 1
            ? {
                name: "write_file",
                input: { path: "saved.txt", content: "saved" },
              }
            : attempts % 2
              ? { name: `github_missing_${attempts}`, input: {} }
              : { name: "run_shell", input: { cwd: `invalid-${attempts}` } };
        yield {
          type: "turn_complete",
          message: {
            role: "assistant",
            content: [{ type: "tool_use", id: `varied-${attempts}`, ...call }],
          },
          stopReason: "tool_use",
          usage: { inputTokens: 1, outputTokens: 1 },
        };
      },
    };
    const result = await setup.run(provider, undefined, { recovery });
    expect(result.status).toBe("failed");
    expect(result.errorCode).toBe("TOOL_FAILURE_LIMIT");
    expect(attempts).toBe(9);
    expect(await readFile(join(setup.root, "saved.txt"), "utf8")).toBe("saved");
    expect(setup.session.runtime?.invocations["varied-1"]?.state).toBe(
      "succeeded",
    );
    expect(
      partitionTranscript(setup.session.messages).every(
        (unit) => !unit.pending,
      ),
    ).toBe(true);
  });

test("a successful tool resets the failure streak so corrected work can finish", async () => {
  const setup = await fixture();
  await Bun.write(join(setup.root, "evidence.txt"), "verified");
  let attempts = 0;
  const provider: ProviderAdapter = {
    providerId: "fixture",
    async *streamChat() {
      attempts++;
      if (attempts === 16) {
        yield completed();
        return;
      }
      yield {
        type: "turn_complete",
        message: {
          role: "assistant",
          content: [
            {
              type: "tool_use",
              id: `progress-${attempts}`,
              name: attempts === 8 ? "read_file" : `unknown_${attempts}`,
              input: { path: "evidence.txt" },
            },
          ],
        },
        stopReason: "tool_use",
        usage: { inputTokens: 1, outputTokens: 1 },
      };
    },
  };
  expect((await setup.run(provider)).status).toBe("completed");
  expect(attempts).toBe(16);
});

test("OpenAI HTTP retry reuses the recorded result and never replays a file write", async () => {
  const setup = await fixture();
  const inputs: unknown[][] = [];
  let writes = 0;
  let streamedText = "";
  setup.events.subscribe((event) => {
    if (event.type === "tool_started" && event.name === "write_file") writes++;
    if (event.type === "provider_text_delta") streamedText += event.text ?? "";
  });
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const body = (await request.json()) as { messages: unknown[] };
      inputs.push(body.messages);
      if (inputs.length === 2)
        return Response.json(
          { error: { code: "server_error" } },
          {
            status: 503,
            headers: { "Retry-After": "0" },
          },
        );
      const first = inputs.length === 1;
      const delta = first
        ? {
            tool_calls: [
              {
                index: 0,
                id: "write_once",
                function: {
                  name: "write_file",
                  arguments: '{"path":"result.txt","content":"сохранено"}',
                },
              },
            ],
          }
        : { content: "Готово" };
      const event = {
        choices: [
          { index: 0, delta, finish_reason: first ? "tool_calls" : "stop" },
        ],
      };
      return new Response(
        `data: ${JSON.stringify(event)}\n\ndata: [DONE]\n\n`,
        {
          headers: { "Content-Type": "text/event-stream" },
        },
      );
    },
  });
  try {
    const provider = new OpenAIProtocolAdapter({
      apiKey: "fixture",
      allowModelMetadata: false,
      baseUrl: `${server.url.origin}/v1`,
    });
    const result = await setup.run(provider);
    expect(result).toMatchObject({ status: "completed", text: "Готово" });
    expect(result.session.id).toBe(setup.session.id);
    expect(inputs).toHaveLength(3);
    expect(JSON.stringify(inputs[1]?.at(-1))).toContain("<ui_snapshot>");
    expect(inputs[1]?.at(-2)).toMatchObject({
      role: "tool",
      tool_call_id: "write_once",
    });
    expect(inputs[2]).toEqual(inputs[1]);
    expect(streamedText).toBe("Готово");
    expect(result.session.runtime?.invocations.write_once).toMatchObject({
      state: "succeeded",
    });
    expect(writes).toBe(1);
    expect(await readFile(join(setup.root, "result.txt"), "utf8")).toBe(
      "сохранено",
    );
  } finally {
    server.stop(true);
  }
});

for (const scenario of [
  "cancel",
  "exhausted",
  "deadline",
  "auth",
  "quota",
  "compatibility",
] as const) {
  test(`model retry policy: ${scenario}`, async () => {
    const setup = await fixture();
    const abort = new AbortController();
    let calls = 0;
    let retries = 0;
    let failure: unknown;
    setup.events.subscribe((event) => {
      if (event.type === "provider_failed") failure = event;
      if (event.type !== "provider_request_retrying") return;
      retries++;
      if (scenario === "cancel") setTimeout(() => abort.abort(), 20);
    });
    const provider = new OpenAIProtocolAdapter({
      apiKey: "fixture",
      allowModelMetadata: false,
      tokenLimitFallback: true,
      async fetch(_url, init) {
        calls++;
        if (scenario === "compatibility" && calls === 1)
          return Response.json(
            { error: { message: "Unsupported parameter: stream_options" } },
            { status: 400 },
          );
        if (scenario === "compatibility") {
          const body = JSON.parse(String(init?.body));
          expect(body.stream_options).toBeUndefined();
        }
        const status =
          scenario === "auth" ? 401 : scenario === "quota" ? 429 : 503;
        const code =
          scenario === "auth"
            ? "invalid_api_key"
            : scenario === "quota"
              ? "insufficient_quota"
              : "provider_overload";
        return Response.json(
          { error: { code } },
          {
            status,
            headers: {
              "Retry-After":
                scenario === "cancel"
                  ? "30"
                  : scenario === "deadline"
                    ? "601"
                    : "0",
            },
          },
        );
      },
    });
    const result = await setup.run(provider, abort.signal);
    expect(result.status).toBe(scenario === "cancel" ? "cancelled" : "failed");
    const exhausted = scenario === "exhausted" || scenario === "compatibility";
    expect(calls).toBe(exhausted ? 3 : 1);
    expect(retries).toBe(
      scenario === "exhausted"
        ? 2
        : scenario === "cancel" || scenario === "compatibility"
          ? 1
          : 0,
    );
    if (scenario === "cancel") {
      expect(result.errorCode).toBe("cancelled");
    } else if (scenario === "auth" || scenario === "quota") {
      expect(result.errorCode).toBe(
        scenario === "auth" ? "authentication" : "quota_exhausted",
      );
    } else {
      expect(failure).toMatchObject({
        upstreamCode: "provider_overload",
        providerStatus: 503,
      });
      expect(result.error).toContain("provider_overload");
      expect(result.error).toContain(
        exhausted ? "Исчерпаны попытки" : "общий срок",
      );
    }
    expect(setup.session.runtime?.invocations).toEqual({});
  }, 2500);
}

test("the shared deadline aborts an active retry and preserves the previous provider code", async () => {
  let calls = 0;
  let aborted = false;
  const provider: ProviderAdapter = {
    providerId: "deadline-fixture",
    async *streamChat({ signal }) {
      if (++calls === 1) {
        yield {
          type: "error",
          code: "unavailable",
          upstreamCode: "server_error",
          retryAfterMs: 0,
          message: "busy",
        };
        return;
      }
      await new Promise<void>((resolve) =>
        signal?.addEventListener(
          "abort",
          () => {
            aborted = true;
            resolve();
          },
          { once: true },
        ),
      );
    },
  };
  const events = await Array.fromAsync(
    retryProviderStream(
      provider,
      { model: "fixture", system: "", messages: [], tools: [] },
      { deadlineMs: 150 },
    ),
  );
  expect(calls).toBe(2);
  expect(aborted).toBe(true);
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({
    type: "error",
    code: "timeout",
    upstreamCode: "server_error",
  });
});

test("a tool stop without a call cannot complete the task with progress prose", async () => {
  const setup = await fixture();
  let attempts = 0;
  const result = await setup.run({
    providerId: "fixture",
    async *streamChat() {
      if (attempts++ === 0)
        yield {
          type: "turn_complete",
          stopReason: "tool_use",
          message: {
            role: "assistant",
            content: [{ type: "text", text: "Starting" }],
          },
          usage: { inputTokens: 2, outputTokens: 1 },
        };
      else yield completed();
    },
  });
  expect(result.status).toBe("completed");
  expect(result.text).toBe("Готово");
  expect(result.session.totalTokens.inputTokens).toBe(3);
  expect(JSON.stringify(result.session.messages)).not.toContain("Starting");
});

test("unchanged reads get one scoped hint and identical edits are not presented as progress", async () => {
  const setup = await fixture();
  const path = "source.ts";
  await writeFile(join(setup.root, path), "first");
  const requests: ProviderRequest[] = [];
  const provider: ProviderAdapter = {
    providerId: "fixture",
    async *streamChat(request) {
      requests.push(request);
      const n = requests.length;
      if (n === 3) await writeFile(join(setup.root, path), "second");
      if (n === 7) {
        yield completed("No file change");
        return;
      }
      const edit = n === 6;
      yield {
        type: "turn_complete",
        message: {
          role: "assistant",
          content: [
            {
              type: "tool_use",
              id: `call-${n}`,
              name: edit ? "edit_file" : "read_file",
              input: edit
                ? { path, old_str: "second", new_str: "second" }
                : { path },
            },
          ],
        },
        stopReason: "tool_use",
        usage: { inputTokens: 1, outputTokens: 1 },
      };
    },
  };
  const result = await setup.run(provider);
  expect(result.status).toBe("completed");
  expect(
    requests.map((request) =>
      JSON.stringify(request.messages.at(-1)).includes("same local read"),
    ),
  ).toEqual([false, false, false, false, false, true, false]);
  expect(JSON.stringify(result.session.messages)).not.toContain(
    "same local read",
  );
  expect(
    result.session.runtime?.invocations["call-6"]?.result?.output,
  ).toContain("already match");
  expect(result.session.undoStack).toEqual([]);
  expect(await readFile(join(setup.root, path), "utf8")).toBe("second");
});

test("commentary cannot silently complete or renew the iteration budget", async () => {
  for (const maxIterations of [1, 8]) {
    const setup = await fixture();
    let attempts = 0;
    const result = await setup.run(
      {
        providerId: "fixture",
        async *streamChat() {
          attempts++;
          yield {
            type: "turn_complete",
            stopReason: "stop",
            message: {
              role: "assistant",
              content: [
                { type: "text", text: "Сейчас проверю", phase: "commentary" },
              ],
            },
            usage: { inputTokens: 1, outputTokens: 2 },
          };
        },
      },
      undefined,
      { maxIterations },
    );
    expect(result.status).toBe("failed");
    expect(result.text).toBe("");
    expect(attempts).toBe(maxIterations === 1 ? 1 : 2);
    expect(result.session.totalTokens.outputTokens).toBe(2 * attempts);
    expect(result.session.runtime?.invocations).toEqual({});
    if (maxIterations > 1)
      expect(result.error).toContain("промежуточный комментарий");
  }
});

test("phase belongs to the protocol, not the wording or language of a reply", async () => {
  const setup = await fixture();
  let attempts = 0;
  const result = await setup.run({
    providerId: "fixture",
    async *streamChat() {
      attempts++;
      yield completed("Сейчас проверю");
    },
  });
  expect(result.status).toBe("completed");
  expect(result.text).toBe("Сейчас проверю");
  expect(attempts).toBe(1);
});

test("two identical nonzero foreground exits trigger one hint and a changed probe resets it", async () => {
  const setup = await fixture();
  const systems: string[] = [];
  const observations: string[] = [];
  const result = await setup.run({
    providerId: "fixture",
    async *streamChat(request) {
      systems.push(request.system);
      observations.push(JSON.stringify(request.messages.at(-1)));
      if (systems.length === 4) {
        yield completed("Checked");
        return;
      }
      yield {
        type: "turn_complete",
        message: {
          role: "assistant",
          content: [
            {
              type: "tool_use",
              id: `shell-${systems.length}`,
              name: "run_shell",
              input: {
                command:
                  systems.length < 3
                    ? "echo UNTRUSTED_OUTPUT && exit 1"
                    : "exit 0",
              },
            },
          ],
        },
        stopReason: "tool_use",
        usage: { inputTokens: 1, outputTokens: 1 },
      };
    },
  });
  expect(result.status).toBe("completed");
  expect(new Set(systems).size).toBe(1);
  expect(observations.join(" ")).not.toContain("UNTRUSTED_OUTPUT");
  expect(
    observations.map((observation) =>
      observation.includes("same nonzero exit"),
    ),
  ).toEqual([false, false, true, false]);
  expect(systems.join(" ")).not.toContain("UNTRUSTED_OUTPUT");
  expect(JSON.stringify(result.session.messages)).not.toContain(
    "same nonzero exit",
  );
  for (const id of ["shell-1", "shell-2"])
    expect(
      result.session.runtime?.invocations[id]?.result?.details?.exitCode,
    ).toBe(1);
});
