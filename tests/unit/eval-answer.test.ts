import { expect, test } from "bun:test";
import { grade } from "../../evals/graders/index.js";
import { EvalTaskSchema } from "../../evals/task-schema.js";

test("answer_json checks the final response, independent of formatting and earlier evidence", async () => {
  const task = EvalTaskSchema.parse({
    id: "read",
    fixture: "basic-app",
    prompt: "Explain",
    graders: [
      { type: "answer_json", expected: { value: 0, error: "TypeError" } },
    ],
  });
  const reply = (text: string) => ({
    type: "provider_turn_completed",
    message: { role: "assistant", content: [{ type: "text", text }] },
  });
  const correct = reply('{ "error": "TypeError", "value": 0 }');
  const results = (...events: unknown[]) =>
    grade(task, ".", new AbortController().signal, events);
  expect((await results(correct))[0]?.pass).toBe(true);
  const commentary = {
    type: "text",
    text: '{"value":0,"error":"TypeError"}',
    phase: "commentary",
  };
  const mixed = (...content: unknown[]) => ({
    ...correct,
    message: { ...correct.message, content },
  });
  expect((await results(mixed(commentary)))[0]?.pass).toBe(false);
  expect(
    (
      await results(mixed(commentary, { ...commentary, phase: "final_answer" }))
    )[0]?.pass,
  ).toBe(true);
  for (const final of ["", "will check", '{"value":0,"error":null}']) {
    expect((await results(correct, reply(final)))[0]?.pass).toBe(false);
  }
  expect(
    (
      await results({
        type: "provider_text_delta",
        text: JSON.stringify(task.graders[0]),
      })
    )[0]?.pass,
  ).toBe(false);
});
