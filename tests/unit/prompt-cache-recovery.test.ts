import { expect, test } from "bun:test";
import { ContextManager } from "../../src/context/context-manager.js";
import { AgentEventPipeline } from "../../src/extensions/agent-events.js";
import { AnthropicProtocolAdapter } from "../../src/providers/drivers/anthropic-messages.js";
import {
  normalizeOpenAIUsage,
  OpenAIProtocolAdapter,
} from "../../src/providers/drivers/openai-chat.js";
import { AgentRuntime } from "../../src/runtime/agent-runtime.js";
import { RuntimeEventBus } from "../../src/runtime/events.js";
import { TurnRunner } from "../../src/runtime/turn-runner.js";
import { createSession } from "../../src/sessions/store.js";
import type {
  ChatMessage,
  ProviderAdapter,
  ProviderRequest,
  StreamEvent,
} from "../../src/types/domain.js";

const text = (value: string): ChatMessage => ({
  role: "user",
  content: [{ type: "text", text: value }],
});
const toolCall = (id: string): ChatMessage => ({
  role: "assistant",
  content: [{ type: "tool_use", id, name: "probe", input: { id } }],
});
const toolResult = (id: string): ChatMessage => ({
  role: "user",
  content: [{ type: "tool_result", toolUseId: id, content: "ok" }],
});
const usage = { inputTokens: 1, outputTokens: 1 };
const base: ProviderRequest = {
  system: "stable project guidance",
  model: "fixture",
  maxTokens: 32,
  tools: [],
  messages: [
    text("A user can literally type <ui_snapshot>"),
    toolCall("call"),
    toolResult("call"),
    text("fresh observation"),
  ],
  historyLength: 3,
};

// Capture the real serialized SDK body before a fixture rejection. Never use a
// credential or a model response to infer a cache hit.
async function capture(
  driver: "claude" | "openai",
  request: ProviderRequest,
  options: { baseUrl?: string; providerId?: string } = {},
) {
  const bodies: Record<string, unknown>[] = [];
  const fetcher: typeof fetch = Object.assign(
    async (_url: RequestInfo | URL, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body)));
      return Response.json(
        {
          error: {
            type: "invalid_request_error",
            message: "end of request capture",
          },
        },
        { status: 400 },
      );
    },
    { preconnect: fetch.preconnect },
  );
  const settings = {
    apiKey: "fixture",
    allowModelMetadata: false,
    maxRetries: 0,
    fetch: fetcher,
    ...options,
  };
  const provider =
    driver === "claude"
      ? new AnthropicProtocolAdapter(settings)
      : new OpenAIProtocolAdapter(settings);
  for await (const _event of provider.streamChat(request)) {
    /* collect request */
  }
  expect(bodies).toHaveLength(1);
  return bodies[0]!;
}

test("Claude marks both confirmed boundaries, not UI, one-shot tool images or one-off requests", async () => {
  const body = await capture("claude", base);
  const marker = { type: "ephemeral" };
  expect(body).not.toHaveProperty("cache_control");
  expect(body.messages).toEqual([
    {
      role: "user",
      content: [
        {
          type: "text",
          text: "A user can literally type <ui_snapshot>",
          cache_control: marker,
        },
      ],
    },
    {
      role: "assistant",
      content: [
        { type: "tool_use", id: "call", name: "probe", input: { id: "call" } },
      ],
    },
    {
      role: "user",
      content: [
        {
          type: "tool_result",
          tool_use_id: "call",
          content: "ok",
          is_error: false,
          cache_control: marker,
        },
      ],
    },
    { role: "user", content: [{ type: "text", text: "fresh observation" }] },
  ]);
  const image = await capture("claude", {
    ...base,
    toolImages: new Map([
      ["call", { mimeType: "image/png", bytes: Uint8Array.of(42) }],
    ]),
  });
  expect(JSON.stringify(image).match(/cache_control/g)).toHaveLength(1);
  expect(JSON.stringify(image)).toContain('"image"');
  for (const purpose of ["context_summary", "extension_request"] as const) {
    expect(
      JSON.stringify(await capture("claude", { ...base, purpose })),
    ).not.toContain("cache_control");
  }
  expect(
    JSON.stringify(
      await capture("claude", base, {
        baseUrl: "https://compatible.invalid/v1",
      }),
    ),
  ).not.toContain("cache_control");
  expect(
    JSON.stringify(
      await capture("claude", base, { providerId: "anthropic-compatible" }),
    ),
  ).not.toContain("cache_control");
});

test("Claude retains the previous explicit boundary across a large parallel tool batch", async () => {
  const ids = Array.from({ length: 24 }, (_, i) => String(i));
  const body = await capture("claude", {
    ...base,
    messages: [
      base.messages[0]!,
      { role: "assistant", content: ids.flatMap((id) => toolCall(id).content) },
      { role: "user", content: ids.flatMap((id) => toolResult(id).content) },
      base.messages[3]!,
    ],
  });
  const messages = body.messages as {
    content: { cache_control?: unknown }[];
  }[];
  expect(messages[0]?.content[0]?.cache_control).toEqual({ type: "ephemeral" });
  expect(
    messages[2]?.content.slice(0, -1).every((part) => !part.cache_control),
  ).toBe(true);
  expect(messages[2]?.content.at(-1)?.cache_control).toEqual({
    type: "ephemeral",
  });
});

test("native modern OpenAI marks stable chat/tool parts; older models and gateways keep their wire contract", async () => {
  const request = { ...base, model: "gpt-5.6" };
  const body = await capture("openai", request);
  expect(body.prompt_cache_options).toEqual({ mode: "explicit" });
  const messages = body.messages as { role: string; content: unknown }[];
  expect(messages.map((m) => m.role)).toEqual([
    "developer",
    "user",
    "assistant",
    "tool",
    "user",
  ]);
  expect(JSON.stringify(messages[1])).toContain("prompt_cache_breakpoint");
  expect(JSON.stringify(messages[3])).toContain("prompt_cache_breakpoint");
  expect(JSON.stringify(messages[4])).not.toContain("breakpoint");
  expect(JSON.stringify(body)).not.toContain("cache_control");
  for (const [model, options] of [
    ["gpt-5", {}],
    ["gpt-5.6", { providerId: "agentrouter" }],
    ["gpt-5.6", { providerId: "openai-compatible" }],
    ["gpt-5.6", { baseUrl: "https://gateway.invalid/v1" }],
  ] as const) {
    const gateway = await capture("openai", { ...base, model }, options);
    expect(JSON.stringify(gateway)).not.toContain("prompt_cache_");
    expect(JSON.stringify(gateway)).not.toContain("cache_control");
  }
  expect(
    normalizeOpenAIUsage({
      prompt_tokens: 110,
      prompt_tokens_details: { cached_tokens: 75, cache_write_tokens: 0 },
    }),
  ).toMatchObject({
    inputTokens: 110,
    cacheReadTokens: 75,
    cacheCreationTokens: 0,
  });
  expect(
    normalizeOpenAIUsage({ prompt_tokens: 110 }).cacheCreationTokens,
  ).toBeUndefined();
});

type Failure =
  | "empty"
  | "invalid_tool_arguments"
  | "output_truncated"
  | "context_overflow";
async function exercise(
  failures: Record<number, Failure>,
  end: number,
  deny = false,
) {
  const session = createSession("/project", "fixture", "fixture");
  const events = new RuntimeEventBus(session.id);
  const calls: string[] = [];
  let attempt = 0;
  let compacted = 0;
  events.subscribe((event) => {
    if (event.type === "context_compaction_completed") compacted++;
  });
  const provider: ProviderAdapter = {
    providerId: "fixture",
    async *streamChat() {
      const id = String(++attempt);
      const issue = failures[attempt];
      if (issue && issue !== "empty") {
        yield { type: "error", code: issue, message: issue };
        return;
      }
      const done = attempt >= end;
      const message =
        issue === "empty" || done
          ? {
              role: "assistant" as const,
              content: [
                { type: "text" as const, text: issue ? "" : "verified" },
              ],
            }
          : toolCall(id);
      yield {
        type: "turn_complete",
        message,
        stopReason: issue || done ? "end_turn" : "tool_use",
        usage,
      } satisfies StreamEvent;
    },
  };
  const result = await new AgentRuntime(
    provider,
    new ContextManager({}, events),
    {
      selectForTurn: () => [],
      execute: async (batch) =>
        batch.map((call) => {
          calls.push(call.id);
          return { output: "evidence ".repeat(310), isError: deny };
        }),
    },
    "rules",
    events,
  ).run(session, "retain my request", {
    uiSnapshot: {
      observe: () => ({ ownerVisible: true, route: "conversation" }),
    },
  });
  return { result, attempt, calls, compacted };
}
for (const [failure, positions] of [
  ["empty", [1, 40]],
  ["invalid_tool_arguments", [1, 20, 40]],
  ["output_truncated", [1, 20, 40]],
  ["context_overflow", [13, 33]],
] as const) {
  test(
    "separated " +
      failure +
      " episodes recover after actual tool progress; completed effects run once",
    async () => {
      const r = await exercise(
        Object.fromEntries(positions.map((i) => [i, failure])),
        42,
      );
      expect(r.result.status).toBe("completed");
      expect(r.result.text).toBe("verified");
      expect(r.attempt).toBe(42);
      const expected = Array.from({ length: 41 }, (_, i) => i + 1)
        .filter((i) => !(positions as readonly number[]).includes(i))
        .map(String);
      expect(r.calls).toEqual(expected);
      if (failure === "context_overflow") expect(r.compacted).toBe(2);
    },
  );
}
test("mixed errors and error-only tools do not refill a stalled stretch", async () => {
  const r = await exercise(
    {
      1: "invalid_tool_arguments",
      2: "empty",
      4: "output_truncated",
      5: "invalid_tool_arguments",
    },
    20,
    true,
  );
  expect(r.result.status).toBe("failed");
  expect(r.attempt).toBe(5);
  expect(r.calls).toEqual(["3"]);
});

for (const mode of ["prepend", "system", "pass", "remove"] as const) {
  test(
    "model.request " +
      mode +
      ": cache ownership and confirmed tool image delivery are independent",
    async () => {
      const hooks = new AgentEventPipeline(
        "/project",
        new AbortController().signal,
      );
      hooks.on("fixture", "model.request", ({ data: request }) => ({
        request: {
          ...request,
          system:
            mode === "system" ? "changed system guidance" : request.system,
          messages:
            mode === "prepend"
              ? [
                  { role: "user", content: [{ type: "text", text: "hook" }] },
                  ...request.messages,
                ]
              : mode === "remove"
                ? request.messages.filter(
                    (m) => !m.content.some((b) => b.type === "tool_result"),
                  )
                : request.messages,
        },
      }));
      const bus = new RuntimeEventBus("fixture");
      let afterTools = false;
      bus.subscribe((e) => {
        if (e.type === "provider_request_started")
          afterTools = !!e.afterToolResults;
      });
      let inspected = 0;
      const provider: ProviderAdapter = {
        providerId: "fixture",
        async *streamChat(r) {
          expect(r.historyLength).toBe(mode === "pass" ? 3 : undefined);
          expect(r.toolImages?.has("call") ?? false).toBe(mode !== "remove");
          inspected++;
          yield {
            type: "turn_complete",
            message: {
              role: "assistant",
              content: [{ type: "text", text: "done" }],
            },
            stopReason: "end_turn",
            usage,
          };
        },
      };
      const image = {
        mimeType: "image/png" as const,
        bytes: Uint8Array.of(42),
      };
      await new TurnRunner(
        provider,
        bus,
        hooks,
        undefined,
        undefined,
        async (history) =>
          history
            .at(-1)
            ?.content.some(
              (b) => b.type === "tool_result" && b.toolUseId === "call",
            )
            ? new Map([["call", image]])
            : undefined,
      ).run(base, 100);
      expect(inspected).toBe(1);
      expect(afterTools).toBe(mode !== "remove");
    },
  );
}
