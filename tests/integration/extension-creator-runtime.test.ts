import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ApprovalGate } from "../../src/security/approval.js";
import { createSession } from "../../src/sessions/store.js";
import {
  THEME_PREVIEW,
  ToolImageOutput,
} from "../../src/tools/image-output.js";
import { createLocalToolRuntime } from "../../src/tools/local-runtime.js";
import type { ChatMessage } from "../../src/types/domain.js";

test.each([
  ["winter", "draft previews, revision and confirmed theme activation"],
  ["aurora", "unified theme, controls, live settings and reviewed update"],
  ["workbench", "workbench settings"],
  ["composer", "Composer live style, native input, submit and disable"],
  [
    "diagnostics",
    "activation diagnostics, live UI and standard update, rollback, theme, command and draft",
  ],
])(
  "agent creates %s disabled and Settings activates it in production OpenTUI",
  async (scenario, verification) => {
    const child = Bun.spawn(
      [process.execPath, "tests/fixtures/tui-extension-creator.ts", scenario],
      { stdout: "pipe", stderr: "pipe" },
    );
    const [output, error, code] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ]);
    expect(code, error).toBe(0);
    expect(output).toContain(`Extension creator OpenTUI: ${verification}`);
  },
  60000,
);

test("the approved preview sends a real OpenTUI PNG once, keeps private data out and rejects an invalid revision", async () => {
  const root = await mkdtemp(join(tmpdir(), "chisel-preview-"));
  try {
    const gate = new ApprovalGate(
      {
        autoApprove: false,
        allowedCommands: [],
        deniedCommands: [],
        ignorePatterns: [],
      },
      {
        autoApprove: false,
        nonInteractive: true,
        allowedTools: new Set(["create_extension"]),
      },
      {
        async requestApproval() {
          return "denied";
        },
      },
    );
    const session = createSession(root, "chatgpt", "fixture");
    const imageOutput = new ToolImageOutput(
      async (origin) => origin === THEME_PREVIEW,
    );
    const { executor } = createLocalToolRuntime(root, [], gate, session, [], {
      imageOutput,
      artifactDirectory: root,
      mode: "build",
    });
    const files = Object.fromEntries(
      await Promise.all(
        ["theme.json", "chisel-extension.json", "index.mjs"].map(
          async (path) => [
            path,
            await Bun.file("examples/extensions/winter/" + path).text(),
          ],
        ),
      ),
    );
    const input = {
      operation: "preview",
      files,
      frame: { width: 120, height: 40, atMs: 640 },
    };
    const result = await executor.execute({
      id: "frame",
      name: "create_extension",
      input,
    });
    expect(result.isError, result.output).not.toBe(true);
    expect(result.output).toContain("PNG передан");
    const draftDigest = result.output.match(/draftDigest: ([0-9a-f]{64})/)?.[1];
    expect(draftDigest).toBeDefined();
    const messages: ChatMessage[] = [
      {
        role: "user",
        content: [
          { type: "tool_result", toolUseId: "frame", content: result.output },
        ],
      },
    ];
    const png = Buffer.from(
      (await imageOutput.take(messages))!.get("frame")!.bytes,
    );
    expect(png.readUInt32BE(16)).toBe(960);
    expect(png.readUInt32BE(20)).toBe(640);
    expect(await imageOutput.take(messages)).toBeUndefined();
    expect(JSON.stringify([messages, session])).not.toContain("iVBOR");
    const invalid = await executor.execute({
      id: "failed",
      name: "create_extension",
      input: {
        operation: "preview",
        draftDigest,
        edits: [{ path: "theme.json", before: '"moon":', after: '"other":' }],
      },
    });
    expect(invalid.isError).toBe(true);
    expect(invalid.output).toContain("moon");
    expect(await imageOutput.take(messages)).toBeUndefined();
    const compact = await executor.execute({
      id: "compact",
      name: "create_extension",
      input: {
        operation: "preview",
        draftDigest,
        frame: { width: 60, height: 18 },
      },
    });
    expect(compact.output).toContain("Фон скрыт");
    expect(compact.output).toContain(draftDigest!);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}, 30000);
