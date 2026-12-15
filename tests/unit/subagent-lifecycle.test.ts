import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DEFAULT_PROJECT_CONFIG,
  loadGlobalConfig,
} from "../../src/config/load.js";
import { createSubagentExtension } from "../../src/extensions/builtins/subagents.js";
import { ExtensionHost } from "../../src/extensions/host.js";
import { attachExtensionTools } from "../../src/extensions/tools.js";
import { builtinDefinitions } from "../../src/providers/definitions/index.js";
import { createDriverRegistry } from "../../src/providers/drivers/index.js";
import { RuntimeError } from "../../src/runtime/errors.js";
import { ApprovalGate } from "../../src/security/approval.js";
import { SecretRedactor } from "../../src/security/redaction.js";
import { projectSessionStore } from "../../src/sessions/project-store.js";
import {
  type ChildRunInput,
  SubagentService,
} from "../../src/subagents/service.js";
import { createLocalToolRuntime } from "../../src/tools/local-runtime.js";
import { WorktreeService } from "../../src/worktrees/service.js";

test("core lifecycle: unbounded admission, queued/running cancel, duplicate operation and closed/depth/foreign owner fencing", async () => {
  const temp = await mkdtemp(join(tmpdir(), "chisel-child-lifecycle-"));
  const key = process.platform === "win32" ? "LOCALAPPDATA" : "XDG_DATA_HOME";
  const previous = process.env[key];
  process.env[key] = temp;
  const starts: ChildRunInput[] = [];
  const releases = new Map<string, () => void>();
  const service = new SubagentService(new WorktreeService(), async (input) => {
    starts.push(input);
    await new Promise<void>((resolve) => {
      releases.set(input.record.id, resolve);
      input.abort.signal.addEventListener("abort", () => resolve(), {
        once: true,
      });
    });
    if (input.record.label === "Третья" && input.abort.signal.aborted) {
      // Fault barrier: cancellation must preserve an explicitly failed cleanup.
      input.record.cleanup = {
        quiescent: false,
        incomplete: true,
        recoveryRequired: true,
      };
      input.record.error = {
        code: "SUBAGENT_RUNTIME",
        message: "Cleanup не подтверждён",
      };
      throw new RuntimeError("CANCELLED", "Operation cancelled.");
    }
    input.record.cleanup = { quiescent: true };
    input.record.status = input.abort.signal.aborted
      ? "cancelled"
      : "completed";
  });
  const host = new ExtensionHost([createSubagentExtension(service)]);
  try {
    const root = join(temp, "root");
    await mkdir(root);
    const configPath = join(temp, "global.json");
    await writeFile(
      configPath,
      JSON.stringify({
        schemaVersion: 2,
        profiles: {},
        subagents: { maxActive: 1, deadlineMs: 1 },
      }),
    );
    const global = await loadGlobalConfig(configPath);
    const scope = await host.open(root);
    const store = await projectSessionStore(root);
    const session = store.create("openai", "fixture-model");
    await store.save(session);
    const signal = new AbortController();
    const definition = builtinDefinitions.find((item) => item.id === "openai");
    if (!definition) throw new Error("Missing provider");
    const binding = {
      session,
      store,
      root,
      conversationId: session.id,
      generation: 0,
      signal: signal.signal,
      assertAvailable: () => scope.assertUsable(),
      scope,
      capturedModel: {
        definition,
        driver: createDriverRegistry().require(definition.driverId),
        profileId: "fixture",
        profile: { providerId: definition.id },
        model: "fixture-model",
        capabilities: { tokenCounting: "local_estimate" as const },
      },
      config: DEFAULT_PROJECT_CONFIG,
      global,
      options: { configPath },
      approvalMode: "default" as const,
      resolver: { requestApproval: async () => "unavailable" as const },
      redactor: new SecretRedactor(),
      instructions: "",
    };
    const waitForStarts = async (count: number) => {
      const deadline = Date.now() + 10000;
      while (starts.length < count) {
        if (Date.now() > deadline)
          throw new Error(
            `Expected ${count} running tasks, got ${starts.length}`,
          );
        await Bun.sleep(5);
      }
    };
    let queuedCancel: Promise<unknown> | undefined;
    let selectedModel = "selected-at-submit";
    const liveBinding = {
      ...binding,
      captureModel: () => ({ ...binding.capturedModel, model: selectedModel }),
      onEvent: (
        event: import("../../src/subagents/contracts.js").SubagentEvent,
      ) => {
        if (
          event.type === "accepted" &&
          event.child.label === "Отменить до старта"
        )
          queuedCancel = service
            .controlFor(session.id, session.id, 0)
            .cancel(event.child.id);
      },
    };
    const port = await service.bind(liveBinding);
    const tools = createLocalToolRuntime(
      root,
      [],
      new ApprovalGate(
        DEFAULT_PROJECT_CONFIG,
        { autoApprove: false, allowedTools: new Set(), nonInteractive: true },
        binding.resolver,
      ),
      session,
      [],
      { subagentTools: port },
    );
    const detach = await attachExtensionTools(scope, tools.catalog);
    const submit = (id: string, label: string, model?: string) =>
      tools.executor.execute({
        id,
        name: "ext:builtin.subagents:submit_readonly",
        input: {
          task: "Изучи файл",
          label,
          context: "none",
          ...(model && { model }),
        },
      });
    const names = () => tools.catalog.selectForTurn().map((tool) => tool.name);
    expect(names()).toContain("ext:builtin.subagents:submit_readonly");
    await service.applyConfiguration(root, { enabled: false });
    expect(names()).not.toContain("ext:builtin.subagents:submit_readonly");
    expect(names()).not.toContain("ext:builtin.subagents:submit_coding");
    expect(names()).toContain("ext:builtin.subagents:result");
    expect((await submit("disabled", "Отключено")).errorCode).toBe(
      "SUBAGENT_UNAVAILABLE",
    );
    await service.applyConfiguration(root, { enabled: true });
    expect(names()).toContain("ext:builtin.subagents:submit_readonly");
    const a = JSON.parse((await submit("first", "Первая")).output);
    await waitForStarts(1);
    expect(starts).toHaveLength(1);
    const b = JSON.parse(
      (await submit("second", "Вторая", "override-at-submit")).output,
    );
    const c = JSON.parse((await submit("third", "Третья")).output);
    selectedModel = "changed-after-submit";
    const control = service.controlFor(session.id, session.id, 0);
    await waitForStarts(3);
    expect(
      starts.find((input) => input.record.id === b.id)?.owner.capturedModel
        .model,
    ).toBe("override-at-submit");
    expect((await control.status(b.id)).model).toBe("override-at-submit");
    expect((await control.status(b.id)).status).not.toBe("queued");
    await control.cancel(b.id);
    expect((await control.wait([b.id], 30000))[0]?.status).toBe("cancelled");
    const queued = JSON.parse(
      (await submit("queued-cancel", "Отменить до старта")).output,
    );
    await queuedCancel;
    expect((await control.status(queued.id)).status).toBe("cancelled");
    expect(starts.some((input) => input.record.id === queued.id)).toBe(false);
    const duplicate = JSON.parse((await submit("first", "Первая")).output);
    expect(duplicate.id).toBe(a.id);
    expect(duplicate.model).toBe("selected-at-submit");
    const changedDuplicate = await submit(
      "first",
      "Первая",
      "duplicate-override",
    );
    expect(changedDuplicate.isError).toBe(true);
    expect(changedDuplicate.output).toContain(
      "PROTOCOL_ERROR_DUPLICATE_CALL_ID",
    );
    expect(await control.list()).toHaveLength(4);
    const waiting = new AbortController();
    const wait = control.wait([a.id], 30000, waiting.signal);
    waiting.abort();
    await expect(wait).rejects.toThrow();
    expect(starts[0]?.abort.signal.aborted).toBe(false);
    for (let index = 0; index < 33; index++) {
      const task = JSON.parse(
        (await submit(`extra-${index}`, `Задача ${index}`)).output,
      );
      expect(task).not.toHaveProperty("limits");
    }
    await waitForStarts(36);
    expect(await control.list()).toHaveLength(37);
    expect(starts.filter((input) => !input.abort.signal.aborted)).toHaveLength(
      35,
    );
    expect(starts[2]?.owner.capturedModel.model).toBe("selected-at-submit");
    expect(starts[2]?.record.model).toBe("selected-at-submit");
    await expect(control.status(crypto.randomUUID())).rejects.toThrow(
      "другому",
    );
    await service.closeOwner(session.id);
    expect(starts[2]?.abort.signal.aborted).toBe(true);
    expect(starts[2]?.record.status).toBe("failed");
    const saved = await store.load(session.id);
    expect(saved.children?.[c.id]?.child.cleanup.recoveryRequired).toBe(true);
    expect(saved.children?.[c.id]?.child.status).toBe("failed");
    await expect(control.list()).rejects.toThrow("закрыт");
    const child = {
      ...session,
      subagent: {
        id: crypto.randomUUID(),
        ownerId: session.id,
        parentRoot: root,
        mode: "readonly" as const,
        depth: 1 as const,
      },
    };
    await expect(service.bind({ ...binding, session: child })).rejects.toThrow(
      "делегировать",
    );
    await detach.dispose();
  } finally {
    for (const release of releases.values()) release();
    await service.dispose();
    await host.dispose();
    if (previous === undefined) delete process.env[key];
    else process.env[key] = previous;
    await rm(temp, { recursive: true, force: true });
  }
}, 20000);
