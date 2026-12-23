import { expect, test } from "bun:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_PROJECT_CONFIG } from "../../src/config/load.js";
import { ContextManager } from "../../src/context/context-manager.js";
import { createChatGptExtension } from "../../src/extensions/builtins/chatgpt/index.js";
import { enterpriseFetch } from "../../src/network/fetch.js";
import { ProviderRegistry } from "../../src/providers/registry.js";
import { resolveProviderRuntime } from "../../src/providers/runtime.js";
import { AgentRuntime } from "../../src/runtime/agent-runtime.js";
import { RuntimeEventBus } from "../../src/runtime/events.js";
import { ApprovalGate } from "../../src/security/approval.js";
import { CredentialStore } from "../../src/security/credentials.js";
import { SessionV3Schema } from "../../src/sessions/schema.js";
import { createSession } from "../../src/sessions/store.js";
import { createLocalToolRuntime } from "../../src/tools/local-runtime.js";

test("ChatGPT device login, encrypted profile, HTTP Responses retries after a real file write in the same turn", async () => {
  const root = await mkdtemp(join(tmpdir(), "chisel-chatgpt-runtime-"));
  const token = `header.${Buffer.from(JSON.stringify({ email: "fixture@example.test", "https://api.openai.com/auth": { chatgpt_account_id: "fixture-account" } })).toString("base64url")}.signature`;
  let generations = 0;
  let writes = 0;
  const inputs: unknown[][] = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const path = new URL(request.url).pathname;
      if (path.endsWith("/usercode"))
        return Response.json({
          device_auth_id: "fixture",
          user_code: "TEST-CODE",
        });
      if (path.endsWith("/deviceauth/token"))
        return Response.json({
          authorization_code: "fixture-grant",
          code_verifier: "fixture-verifier",
        });
      if (path === "/oauth/token")
        return Response.json({
          access_token: token,
          id_token: token,
          refresh_token: "fixture-refresh",
          expires_in: 3600,
        });
      expect(request.headers.get("Authorization")).toBe(`Bearer ${token}`);
      expect(request.headers.get("ChatGPT-Account-Id")).toBe("fixture-account");
      if (path.endsWith("/models"))
        return Response.json({
          models: [
            {
              slug: "gpt-6.2-sol",
              display_name: "GPT-6.2 Sol",
              max_context_window: 128_000,
              effective_context_window_percent: 90,
              visibility: "list",
            },
          ],
        });
      expect(path).toBe("/backend-api/codex/responses");
      const body = (await request.json()) as {
        stream: boolean;
        store: boolean;
        input: unknown[];
      };
      expect(body).not.toHaveProperty("instructions");
      expect(body.stream).toBe(true);
      expect(body.store).toBe(false);
      inputs.push(body.input);
      generations++;
      if (generations === 2)
        return new Response(
          'data: {"type":"response.output_text.delta","delta":"Файл "}\n\n' +
            'data: {"type":"error","code":"server_error"}\n\n',
          {
            headers: {
              "Content-Type": "text/event-stream",
              "Retry-After": "0",
            },
          },
        );
      if (generations === 3)
        return Response.json(
          { error: { code: "overloaded_error" } },
          {
            status: 503,
            headers: { "Retry-After": "0" },
          },
        );
      const output =
        generations === 1
          ? [
              {
                type: "function_call",
                call_id: "call_write",
                name: "write_file",
                arguments: JSON.stringify({
                  path: "result.txt",
                  content: "Подписка работает\n",
                }),
              },
            ]
          : [
              {
                type: "message",
                phase: generations === 4 ? "commentary" : "final_answer",
                content: [
                  {
                    type: "output_text",
                    text:
                      generations === 4 ? "Сверяю результат" : "Файл записан",
                  },
                ],
              },
            ];
      const activity =
        generations === 1
          ? [
              {
                type: "response.output_item.added",
                item: { type: "reasoning", id: "reasoning_1", summary: [] },
              },
              { type: "response.output_item.added", item: output[0] },
            ]
          : [];
      return new Response(
        [
          ...activity,
          {
            type: "response.completed",
            response: {
              status: "completed",
              output,
              usage: { input_tokens: 100, output_tokens: 10 },
            },
          },
        ]
          .map((event) => `data: ${JSON.stringify(event)}\n\n`)
          .join(""),
        {
          headers: {
            "Content-Type": "text/event-stream",
            "x-codex-primary-used-percent": "20",
          },
        },
      );
    },
  });
  const credentials = new CredentialStore(join(root, "credentials"));
  const extension = createChatGptExtension({
    credentials,
    lockDirectory: root,
    fetch: (url, init) => {
      const upstream = new URL(
        typeof url === "string" || url instanceof URL ? url : url.url,
      );
      return enterpriseFetch(
        `${server.url.origin}${upstream.pathname}${upstream.search}`,
        init,
      );
    },
  });
  const registry = new ProviderRegistry();
  registry.registerContribution(extension.providers![0]!, extension.id);
  let tools: ReturnType<typeof createLocalToolRuntime> | undefined;
  try {
    await registry.connection("chatgpt")!.connect({
      profileId: "fixture",
      signal: new AbortController().signal,
      challenge(value) {
        expect(value.code).toBe("TEST-CODE");
      },
    });
    expect(
      await readFile(join(root, "credentials", "credentials.enc"), "utf8"),
    ).not.toContain("fixture-refresh");
    const { adapter } = await resolveProviderRuntime({
      profile: { providerId: "chatgpt" },
      profileId: "fixture",
      registry,
    });
    expect(await adapter.listModels!()).toMatchObject([
      { id: "gpt-6.2-sol", contextWindow: 115_200 },
    ]);
    const session = createSession(root, "chatgpt", "gpt-6.2-sol");
    const events = new RuntimeEventBus(session.id);
    const activity: Pick<
      import("../../src/runtime/events.js").RuntimeEvent,
      | "type"
      | "text"
      | "afterToolResults"
      | "upstreamCode"
      | "retryAfterMs"
      | "turnId"
    >[] = [];
    events.subscribe(
      ({
        type,
        text,
        afterToolResults,
        name,
        upstreamCode,
        retryAfterMs,
        turnId,
      }) => {
        if (type === "tool_started" && name === "write_file") writes++;
        if (type.startsWith("provider_"))
          activity.push({
            type,
            text,
            afterToolResults,
            upstreamCode,
            retryAfterMs,
            turnId,
          });
      },
    );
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
    tools = createLocalToolRuntime(root, [], gate, session, [], {
      events,
      artifactDirectory: join(root, "artifacts"),
    });
    const runtime = new AgentRuntime(
      adapter,
      new ContextManager({}, events),
      {
        selectForTurn: () =>
          tools!.catalog
            .selectForTurn()
            .filter((tool) => tool.name === "write_file"),
        execute: (calls, signal) => tools!.scheduler.execute(calls, signal),
      },
      "Запиши файл",
      events,
    );
    const result = await runtime.run(session, "Запиши result.txt", {
      workspaceRoot: root,
      approvalMode: "bypassPermissions",
      maxIterations: 3,
    });
    expect(result.text).toBe("Файл записан");
    expect(result.session.contextSnapshot).toMatchObject({
      model: "gpt-6.2-sol",
      contextWindow: 115_200,
      windowSource: "provider",
    });
    expect(await readFile(join(root, "result.txt"), "utf8")).toBe(
      "Подписка работает\n",
    );
    expect(result.status).toBe("completed");
    expect(generations).toBe(5);
    expect(inputs[4]?.slice(0, -1)).toEqual([
      ...(inputs[1]?.slice(0, -1) ?? []),
      {
        role: "assistant",
        phase: "commentary",
        content: [{ type: "output_text", text: "Сверяю результат" }],
      },
    ]);
    expect(JSON.stringify(inputs[4]?.at(-1))).toContain("progress update");
    const restored = SessionV3Schema.parse(
      JSON.parse(JSON.stringify(result.session)),
    );
    expect(restored.messages.slice(-2).map((m) => m.content[0])).toEqual([
      { type: "text", phase: "commentary", text: "Сверяю результат" },
      { type: "text", phase: "final_answer", text: "Файл записан" },
    ]);
    expect(result.session.totalTokens.inputTokens).toBe(300);
    expect(writes).toBe(1);
    expect(inputs[2]).toEqual(inputs[1]);
    expect(inputs[3]).toEqual(inputs[1]);
    const [initialInput, toolInput] = inputs;
    const uiObservation = {
      role: "user",
      content: [
        { type: "input_text", text: expect.stringContaining("<ui_snapshot>") },
      ],
    };
    const userMessage = {
      role: "user",
      content: [{ type: "input_text", text: "Запиши result.txt" }],
    };
    expect(initialInput).toEqual([
      {
        type: "message",
        role: "developer",
        content: expect.stringContaining("Запиши файл"),
      },
      userMessage,
      uiObservation,
    ]);
    expect(toolInput).toEqual([
      initialInput?.[0],
      userMessage,
      {
        type: "function_call",
        call_id: "call_write",
        name: "write_file",
        arguments: JSON.stringify({
          path: "result.txt",
          content: "Подписка работает\n",
        }),
      },
      {
        type: "function_call_output",
        call_id: "call_write",
        output: expect.any(String),
      },
      uiObservation,
    ]);
    expect(activity.map(({ type }) => type)).toEqual([
      "provider_request_started",
      "provider_thinking_delta",
      "provider_tool_delta",
      "provider_turn_completed",
      "provider_request_started",
      "provider_request_retrying",
      "provider_request_retrying",
      "provider_text_delta",
      "provider_turn_completed",
      "provider_request_started",
      "provider_text_delta",
      "provider_turn_completed",
    ]);
    expect(activity[1]?.text).toBeUndefined();
    expect(activity[4]?.afterToolResults).toBe(true);
    expect(activity.map(({ turnId }) => turnId)).toEqual(
      activity.map(() => result.session.runtime?.turnId),
    );
    expect(
      activity.filter(({ type }) => type === "provider_request_retrying"),
    ).toMatchObject([
      { upstreamCode: "server_error", retryAfterMs: 0 },
      { upstreamCode: "overloaded_error", retryAfterMs: 0 },
    ]);
    expect(
      activity
        .filter(({ type }) => type === "provider_text_delta")
        .map(({ text }) => text),
    ).toEqual(["Сверяю результат", "Файл записан"]);
  } finally {
    server.stop(true);
    await rm(root, { recursive: true, force: true });
  }
}, 15000);

test("ChatGPT launches the production child runtime and populates the OpenTUI model picker from the profile catalog", async () => {
  const child = Bun.spawn(
    [process.execPath, "tests/fixtures/chatgpt-subagent-cli.ts"],
    { stdout: "pipe", stderr: "pipe" },
  );
  const [output, error, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  expect(code, error).toBe(0);
  expect(output).toContain("ChatGPT subagent CLI: Responses");
  expect(output).toContain("ChatGPT OpenTUI: full profile catalog");
}, 45000);
