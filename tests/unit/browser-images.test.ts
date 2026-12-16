import { expect, test } from "bun:test";
import { AnthropicAdapter } from "../../src/providers/anthropic.js";
import {
  OpenAIAdapter,
  OpenAICompatibleAdapter,
} from "../../src/providers/openai.js";
import type { ProviderRequest } from "../../src/types/domain.js";

const png =
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGOU67nzn4GBgYGJAQoAJcoCiXWN7cIAAAAASUVORK5CYII=";
const request: ProviderRequest = {
  model: "vision-fixture",
  system: "Inspect",
  tools: [],
  maxTokens: 512,
  messages: [
    {
      role: "assistant",
      content: [{ type: "tool_use", id: "a", name: "capture", input: {} }],
    },
    {
      role: "user",
      content: [{ type: "tool_result", toolUseId: "a", content: "PNG" }],
    },
  ],
  toolImages: new Map([
    ["a", { mimeType: "image/png", bytes: Buffer.from(png, "base64") }],
  ]),
};
const settings = {
  apiKey: "test",
  allowModelMetadata: false,
  imageInputModels: [request.model],
  maxRetries: 0,
};

test("OpenAI sends the image as a Responses function output, validates the completed stream", async () => {
  let url = "",
    body = "";
  const adapter = new OpenAIAdapter({
    ...settings,
    baseUrl: "https://api.openai.com/v1",
    fetch: async (input, init) => {
      url = String(input);
      body = String(init?.body);
      const completed = {
        type: "response.completed",
        response: {
          status: "completed",
          output: [
            {
              type: "message",
              phase: "commentary",
              content: [{ type: "output_text", text: "Inspecting" }],
            },
            {
              type: "message",
              phase: "final_answer",
              content: [{ type: "output_text", text: "ok" }],
            },
          ],
        },
      };
      return new Response(
        "event: response.completed\ndata: " +
          JSON.stringify(completed) +
          "\n\n",
        { headers: { "Content-Type": "text/event-stream" } },
      );
    },
  });
  expect((await adapter.getCapabilities(request.model)).toolImages).toBe(true);
  expect((await adapter.getCapabilities("o3-mini")).toolImages).toBe(false);
  const events = await Array.fromAsync(
    adapter.streamChat({
      ...request,
      messages: [
        {
          role: "assistant",
          content: [
            { type: "text", text: "Taking screenshot", phase: "commentary" },
          ],
        },
        ...request.messages,
      ],
    }),
  );
  expect(JSON.parse(body).input[0]).toEqual({
    role: "assistant",
    content: "Taking screenshot",
    phase: "commentary",
  });
  expect(events.at(-1)).toMatchObject({
    message: {
      content: [
        { type: "text", text: "Inspecting", phase: "commentary" },
        { type: "text", text: "ok", phase: "final_answer" },
      ],
    },
  });
  expect(url).toBe("https://api.openai.com/v1/responses");
  expect(JSON.parse(body)).toMatchObject({ store: false });
  expect(JSON.parse(body).input.at(-1)).toEqual({
    type: "function_call_output",
    call_id: "a",
    output: [
      { type: "input_text", text: "PNG" },
      { type: "input_image", image_url: "data:image/png;base64," + png },
    ],
  });
  expect(events.at(-1)?.type).toBe("turn_complete");
  expect(JSON.stringify(events)).not.toContain(png);
  const compatible = new OpenAICompatibleAdapter({
    ...settings,
    baseUrl: "https://example.com/v1",
  });
  expect((await compatible.getCapabilities(request.model)).toolImages).toBe(
    false,
  );
});
test("Anthropic attaches PNG only inside the matching tool_result", async () => {
  let body = "";
  const adapter = new AnthropicAdapter({
    ...settings,
    fetch: async (_input, init) => {
      body = String(init?.body);
      return new Response("{}", { status: 400 });
    },
  });
  expect((await adapter.getCapabilities(request.model)).toolImages).toBe(true);
  expect(
    (await Array.fromAsync(adapter.streamChat(request))).at(-1)?.type,
  ).toBe("error");
  expect(JSON.parse(body).messages.at(-1).content[0]).toMatchObject({
    type: "tool_result",
    tool_use_id: "a",
    content: [
      { type: "text", text: "PNG" },
      {
        type: "image",
        source: { type: "base64", media_type: "image/png", data: png },
      },
    ],
  });
  expect(JSON.stringify(request.messages)).not.toContain(png);
});
