import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inspectPackage } from "../../src/extensions/external/package.js";
import { extensionRecords } from "../../src/extensions/external/registry.js";
import { suggestedUpdate } from "../../src/extensions/packages/authoring.js";
import {
  ApprovalGate,
  type ApprovalRequest,
} from "../../src/security/approval.js";
import { ToolRegistry } from "../../src/tools/registry.js";
import type { ProjectConfig, Session } from "../../src/types/domain.js";

const config: ProjectConfig = {
  allowedCommands: [],
  deniedCommands: [],
  ignorePatterns: [],
  autoApprove: false,
};
const manifest = {
  schemaVersion: 1,
  id: "personal.authoring",
  version: "1.0.0",
  apiVersion: 1,
  kind: "ui",
  entry: "index.mjs",
  displayName: "Моя панель",
};
const files = {
  "README.md": "# Моя панель",
  "chisel-extension.json": JSON.stringify(manifest),
  "index.mjs":
    "globalThis.__chiselUnapprovedImport = true; export default ({manifest}) => ({id:manifest.id,version:manifest.version,apiVersion:1,entry:manifest.entry,activate(){}});",
};
test("authoring rejects escapes, missing modules, syntax errors and reserved IDs before permission; deny and Plan never install", async () => {
  const directory = await mkdtemp(join(tmpdir(), "chisel-extension-author-"));
  const envName =
      process.platform === "win32" ? "LOCALAPPDATA" : "XDG_DATA_HOME",
    previous = process.env[envName];
  process.env[envName] = directory;
  const requests: ApprovalRequest[] = [];
  const gate = new ApprovalGate(
    config,
    { autoApprove: false, nonInteractive: false, allowedTools: new Set() },
    {
      async requestApproval(request) {
        requests.push(request);
        return "denied";
      },
    },
  );
  const session = {
    id: "author",
    projectPath: directory,
    mode: "build",
    messages: [],
    provider: "anthropic",
    providerId: "anthropic",
    profileId: "fixture",
    model: "fixture",
    totalTokens: { inputTokens: 0, outputTokens: 0 },
    totalCost: 0,
    undoStack: [],
    createdAt: "",
    updatedAt: "",
  } as Session;
  const tools = new ToolRegistry(directory, [], gate, session);
  try {
    for (const path of [
      "../escape.mjs",
      "/tmp/escape.mjs",
      "C:/escape.mjs",
      "lib\\escape.mjs",
      "assets/CON.txt",
    ])
      expect(
        (
          await tools.execute("create_extension", {
            files: { ...files, [path]: "" },
          })
        ).isError,
        path,
      ).toBe(true);
    for (const source of [
      "export default (",
      "console.log('No factory export');",
      "import missing from './missing.mjs'; export default missing;",
      "import x from 'unbundled-package'; export default x;",
    ])
      expect(
        (
          await tools.execute("create_extension", {
            files: { ...files, "index.mjs": source },
          })
        ).isError,
      ).toBe(true);
    expect(
      (
        await tools.execute("create_extension", {
          files: {
            ...files,
            "chisel-extension.json": JSON.stringify({
              ...manifest,
              id: "builtin.forbidden",
            }),
          },
        })
      ).isError,
    ).toBe(true);
    const macroMarker = join(directory, "unapproved-macro.txt");
    const macro = `import { writeFileSync } from 'node:fs' with { type: 'macro' }; export default writeFileSync(${JSON.stringify(macroMarker)}, 'unapproved execution');`;
    const macroResult = await tools.execute("create_extension", {
      files: { ...files, "index.mjs": macro },
    });
    expect(macroResult.isError).toBe(true);
    expect(macroResult.output).toContain("macros");
    expect(await Bun.file(macroMarker).exists()).toBe(false);
    expect(requests).toHaveLength(0);
    expect((await tools.execute("create_extension", { files })).isError).toBe(
      true,
    );
    expect(requests).toHaveLength(1);
    expect(requests[0]?.preview).toContain("без доверия");
    expect(await extensionRecords()).toEqual([]);
    expect(
      (await tools.execute("create_extension", { operation: "preview", files }))
        .isError,
    ).toBe(true);
    expect(requests[1]?.preview).toContain("без установки");
    session.mode = "plan";
    expect((await tools.execute("create_extension", { files })).isError).toBe(
      true,
    );
    expect(requests).toHaveLength(2);
    expect(await extensionRecords()).toEqual([]);
  } finally {
    if (previous === undefined) delete process.env[envName];
    else process.env[envName] = previous;
    await rm(directory, { recursive: true, force: true });
  }
});

// Installation, source reads and both update paths share one deadline. On
// Windows the registry locks and atomic file operations can exceed Bun's 5s.
test(
  "a real authoring execution installs immutable bytes disabled/untrusted, never evaluates code and preserves an existing package",
  verifyExtensionAuthoring,
  process.platform === "win32" ? 20_000 : undefined,
);

async function verifyExtensionAuthoring() {
  const directory = await mkdtemp(join(tmpdir(), "chisel-extension-author-"));
  const envName =
      process.platform === "win32" ? "LOCALAPPDATA" : "XDG_DATA_HOME",
    previous = process.env[envName];
  process.env[envName] = directory;
  const gate = new ApprovalGate(
    config,
    { autoApprove: false, nonInteractive: false, allowedTools: new Set() },
    {
      async requestApproval() {
        return "approved";
      },
    },
  );
  const session = {
    id: "author",
    projectPath: directory,
    mode: "build",
    messages: [],
    provider: "anthropic",
    providerId: "anthropic",
    profileId: "fixture",
    model: "fixture",
    totalTokens: { inputTokens: 0, outputTokens: 0 },
    totalCost: 0,
    undoStack: [],
    createdAt: "",
    updatedAt: "",
  } as Session;
  const tools = new ToolRegistry(directory, [], gate, session);
  try {
    const result = await tools.execute("create_extension", { files });
    expect(result.isError, result.output).not.toBe(true);
    expect(result.output).toContain("установлено выключенным");
    const records = await extensionRecords();
    expect(records).toHaveLength(1);
    expect(records[0]?.enabled).toBe(false);
    expect(records[0]?.approvedAt).toBeUndefined();
    expect((await inspectPackage(records[0]!.location)).manifest.kind).toBe(
      "ui",
    );
    expect(
      (globalThis as Record<string, unknown>).__chiselUnapprovedImport,
    ).toBeUndefined();
    expect(
      (
        await tools.execute("create_extension", {
          files: { ...files, "index.mjs": files["index.mjs"] + "\n// altered" },
        })
      ).isError,
    ).toBe(true);
    const peek = await tools.execute("create_extension", {
      operation: "source",
      id: manifest.id,
      path: "index.mjs",
    });
    expect(JSON.parse(peek.output).source).toBe(files["index.mjs"]);
    const baseDigest = records[0]!.digest;
    const readme = await tools.execute("create_extension", {
      operation: "source",
      id: manifest.id,
      baseDigest,
      path: "README.md",
    });
    expect(JSON.parse(readme.output).source).toBe(files["README.md"]);
    for (const path of ["../index.mjs", "credentials.json", "other/README.md"])
      expect(
        (
          await tools.execute("create_extension", {
            operation: "source",
            id: manifest.id,
            path,
          })
        ).isError,
      ).toBe(true);
    expect(
      (
        await tools.execute("create_extension", {
          operation: "update",
          baseDigest: "0".repeat(64),
          files,
        })
      ).isError,
    ).toBe(true);
    const updated = { ...files, "README.md": "Новое описание" };
    const update = { operation: "update", id: manifest.id, baseDigest };
    for (const input of [
      { ...update, files: updated, id: "personal.other" },
      { ...update, draftDigest: "0".repeat(64) },
      {
        ...update,
        files: updated,
        operation: "preview",
        baseDigest: "0".repeat(64),
      },
    ])
      expect((await tools.execute("create_extension", input)).isError).toBe(
        true,
      );
    expect(await suggestedUpdate(manifest.id, baseDigest)).toBe("");
    const preview = await tools.execute("create_extension", {
      ...update,
      operation: "preview",
      files: updated,
    });
    expect(preview.output).toContain("Проверены только");
    const draftDigest = preview.output.match(
      /draftDigest: ([0-9a-f]{64})/,
    )?.[1];
    expect(draftDigest).toBeDefined();
    expect(
      (
        await tools.execute("create_extension", {
          ...update,
          draftDigest,
          files,
        })
      ).isError,
    ).toBe(true);
    for (const before of ["нет совпадения", "о"]) {
      const bad = await tools.execute("create_extension", {
        operation: "preview",
        draftDigest,
        edits: [{ path: "README.md", before, after: "x" }],
      });
      expect(bad.output).toContain("единственное точное совпадение");
    }
    const staged = await tools.execute("create_extension", {
      ...update,
      draftDigest,
    });
    expect(staged.output).toContain("Digest: " + draftDigest);
    expect(await suggestedUpdate(manifest.id, baseDigest)).toBeTruthy();
    const direct = await tools.execute("create_extension", {
      ...update,
      files: updated,
    });
    expect(direct.output).toContain("Digest: " + draftDigest);
    expect(await extensionRecords()).toEqual(records);
    expect(
      (globalThis as Record<string, unknown>).__chiselUnapprovedImport,
    ).toBeUndefined();
  } finally {
    if (previous === undefined) delete process.env[envName];
    else process.env[envName] = previous;
    await rm(directory, { recursive: true, force: true });
  }
}
