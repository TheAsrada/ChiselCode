import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execa } from "execa";

type Request = {
  messages: { role: string; content: string }[];
  tools?: { function: { name: string } }[];
};
const cli = fileURLToPath(new URL("../../src/cli.ts", import.meta.url));

// Actual CLI processes and persisted receipts, with only model responses controlled.
test("CLI separates the current command, chosen child and history across a suspended turn", async () => {
  const temp = await mkdtemp(join(tmpdir(), "chisel-cli-outcome-"));
  const home = join(temp, "home"),
    root = join(temp, "project");
  let generation = 0,
    parentCalls = 0;
  let mode: "failed" | "ok" | "question" | "optional" = "failed";
  const sse = (delta: object, reason: string) =>
    new Response(
      `data: ${JSON.stringify({ id: "fixture", choices: [{ index: 0, delta, finish_reason: reason }] })}\n\ndata: [DONE]\n\n`,
      { headers: { "content-type": "text/event-stream" } },
    );
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(req) {
      if (new URL(req.url).pathname.endsWith("/models"))
        return Response.json({
          data: [
            {
              id: "fixture-model",
              context_window: 65536,
              max_output_tokens: 4096,
            },
          ],
        });
      const body = (await req.json()) as Request;
      generation++;
      const isChild = body.messages[0]?.content.includes(
        "Поручение выполняется отдельным помощником.",
      );
      if (isChild && mode !== "ok")
        return Response.json(
          { error: { message: "Fixture child stopped" } },
          { status: 400 },
        );
      if (isChild) return sse({ content: "CHILD_OK" }, "stop");
      parentCalls++;
      const call = (name: string, args: object) =>
        sse(
          {
            tool_calls: [
              {
                index: 0,
                id: `fixture-${mode}-${parentCalls}`,
                type: "function",
                function: { name, arguments: JSON.stringify(args) },
              },
            ],
          },
          "tool_calls",
        );
      if (parentCalls === 1 && (mode === "optional" || mode === "question")) {
        const submit = body.tools?.find((t) =>
          t.function.name.includes("submit_readonly"),
        )?.function.name;
        if (!submit)
          return Response.json(
            { error: { message: "No submission tool" } },
            { status: 400 },
          );
        return call(submit, {
          task: "Дополнительная проверка",
          label: "Проверка",
          context: "none",
          ...(mode === "optional" && { optional: true }),
        });
      }
      if (mode === "question" && parentCalls === 2)
        return call("ask_user", {
          question: "Какой вариант?",
          options: ["Первый", "Второй"],
        });
      return sse({ content: "PARENT_OK" }, "stop");
    },
  });
  try {
    await mkdir(root);
    await mkdir(join(home, "chiselcode"), { recursive: true });
    await writeFile(
      join(root, ".chiselrc"),
      JSON.stringify({
        subagents: { enabled: true },
        lsp: { mode: "off" },
        web: { enabled: false },
      }),
    );
    await writeFile(
      join(home, "chiselcode", "config.json"),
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
        lsp: { mode: "off" },
        web: { enabled: false },
      }),
    );
    const env = {
      XDG_CONFIG_HOME: home,
      XDG_DATA_HOME: home,
      APPDATA: home,
      LOCALAPPDATA: home,
      OPENAI_API_KEY: "fixture",
      CHISEL_HOME: undefined,
    };
    const run = async (args: string[], json = true) => {
      const result = await execa(
        process.execPath,
        [
          cli,
          "--cwd",
          root,
          "--allow",
          "ext:builtin.subagents:submit_readonly",
          ...(json ? ["--json"] : []),
          ...args,
        ],
        { env, reject: false, timeout: 20000 },
      );
      expect(result.stdout, String(result.stderr)).not.toBe("");
      return {
        code: result.exitCode,
        data: JSON.parse(result.stdout as string),
      };
    };
    const failed = await run(["/agent readonly Первая задача"]);
    expect(failed.code).toBe(1);
    expect(failed.data.errorCode).toBe("SUBAGENT_UNAVAILABLE");
    const first = failed.data.details.subagents;
    expect(first.status).toBe("failed");
    const resume = ["--resume", first.parentSessionId];
    mode = "ok";
    const next = await run([
      ...resume,
      "/agent readonly Новое отдельное поручение",
    ]);
    expect(next.code).toBe(0);
    const good = next.data.details.subagents;
    expect(good.status).toBe("completed");
    expect(good.text).toBe("CHILD_OK");
    expect(next.data.details.delegation.currentIds).toEqual([good.id]);
    expect(next.data.details.delegation.history).toEqual({
      active: 0,
      completed: 1,
      unsuccessful: 1,
    });
    const before = generation;
    for (const [id, status] of [
      [first.id, "failed"],
      [good.id, "completed"],
    ]) {
      const read = await run([...resume, `/agent result ${id}`]);
      expect(read.code).toBe(0);
      expect(read.data.details.subagents.status).toBe(status);
      expect(read.data.details.delegation.currentIds).toEqual([]);
    }
    expect(
      (await run([...resume, `/agent result ${good.id}`], false)).data.text,
    ).toBe("CHILD_OK");
    const unknown = await run([
      ...resume,
      `/agent result ${crypto.randomUUID()}`,
    ]);
    expect(unknown.code).toBe(1);
    expect(unknown.data.errorCode).toBe("PERMISSION_DENIED");
    expect(generation).toBe(before);
    mode = "optional";
    parentCalls = 0;
    const supplementary = await run([...resume, "Необязательное мнение"]);
    expect(supplementary.code).toBe(0);
    const extra = supplementary.data.children.find(
      (c: { optional?: boolean }) => c.optional,
    );
    expect(extra?.status).toBe("failed");
    expect(supplementary.data.delegation.currentIds).toEqual([extra.id]);
    mode = "question";
    parentCalls = 0;
    const pending = await run([...resume, "Обязательная проверка и уточнение"]);
    expect(pending.code).toBe(3);
    const current = pending.data.delegation.currentIds;
    expect(current).toHaveLength(1);
    expect((await run([...resume, `/agent result ${current[0]}`])).code).toBe(
      0,
    );
    const answered = await run([
      ...resume,
      "--answer",
      `${pending.data.pendingQuestion.id}:Первый`,
    ]);
    expect(answered.code).toBe(1);
    expect(answered.data.status).toBe("failed");
    expect(answered.data.errorCode).toBe("SUBAGENT_UNAVAILABLE");
    expect(answered.data.delegation.turnId).toBe(
      pending.data.delegation.turnId,
    );
    expect(answered.data.delegation.blockingIds).toEqual(current);
    mode = "ok";
    const fresh = await run([...resume, "Новая самостоятельная задача"]);
    expect(fresh.code).toBe(0);
    expect(fresh.data.delegation.currentIds).toEqual([]);
  } finally {
    server.stop(true);
    await rm(temp, { recursive: true, force: true });
  }
}, 90000);
