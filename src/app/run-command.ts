import { randomUUID } from "node:crypto";
import { z } from "zod";
import { attestBrowserPanel } from "../browser/capability.js";
import { composeCommandProjection } from "../commands/slash.js";
import {
  loadGlobalConfig,
  loadProjectConfig,
  loadProjectInstructions,
} from "../config/load.js";
import { subagentServiceToken } from "../extensions/builtins/subagents.js";
import type { RegisteredExtensionCommand } from "../extensions/commands.js";
import type { ExtensionCommandInvocation } from "../extensions/contracts.js";
import type { WorkspaceExtensionScope } from "../extensions/host.js";
import { frozenClone, operationSignal } from "../extensions/lifecycle.js";
import { captureConversation } from "../models/context.js";
import type {
  ModelRequestPort,
  ModelRequestResult,
} from "../models/contracts.js";
import {
  type ModelInvocation,
  ModelRequestService,
} from "../models/service.js";
import { admitWorkspace } from "../projects/admission.js";
import { getProviderCatalog } from "../providers/catalog.js";
import { builtinDefinitions } from "../providers/definitions/index.js";
import { resolveProfileModel, selectProfile } from "../providers/profiles.js";
import { DEFAULT_AGENT_MODE } from "../runtime/agent-mode.js";
import { cancelled, RuntimeError } from "../runtime/errors.js";
import { RuntimeEventBus } from "../runtime/events.js";
import type { ApprovalResolver } from "../security/approval.js";
import { resolveApprovalMode } from "../security/approval-mode.js";
import { SecretRedactor } from "../security/redaction.js";
import { attachSessionRecorder } from "../sessions/checkpoints.js";
import { initializeSessionState } from "../sessions/migrations.js";
import { projectSessionStore } from "../sessions/project-store.js";
import { ToolResultSchema } from "../sessions/schema.js";
import { createSession, sessionTitleForPrompt } from "../sessions/store.js";
import { invocableSkills, loadSkills } from "../skills/skills.js";
import { delegationOutcome } from "../subagents/outcome.js";
import { subagentOutput } from "../subagents/output.js";
import { failure, normalizeResult } from "../tools/result.js";
import type { Session, ToolExecutionResult } from "../types/domain.js";
import { acquireExecutionLease, withLeaseResult } from "./execution-lease.js";
import {
  type CapturedCommandModel,
  commandModelInvocation,
} from "./model-command.js";
import {
  captureModelConfiguration,
  captureUnavailableModel,
} from "./model-runtime.js";
import type { RunEventHandlers, RunOptions } from "./run-prompt.js";
import { subagentControls } from "./subagent-inspection.js";
import { createSessionToolRuntime } from "./tool-runtime.js";
import { assertUiToolInvocation, uiToolAttachment } from "./ui-tool.js";

export interface PreparedExtensionCommand {
  readonly command: RegisteredExtensionCommand;
  readonly input: unknown;
}

/** Deterministic application operation: real tools/checkpoints, no model request/history. */
export async function runExtensionCommand(
  ...args: Parameters<typeof runExtensionCommandOwned>
): ReturnType<typeof runExtensionCommandOwned> {
  await admitWorkspace(args[1].workspaceRoot, {
    configPath: args[2].configPath,
  });
  const release = await acquireExecutionLease(args[1].workspaceRoot);
  const handlers = args[4] ?? {};
  let children: import("./subagent-binding.js").SubagentControls | undefined;
  let background:
    | import("../background/binding.js").BackgroundControls
    | undefined;
  args[4] = {
    ...handlers,
    onSubagentControls: (controls) => {
      children = controls;
      handlers.onSubagentControls?.(controls);
    },
    onBackgroundControls: (controls) => {
      background = controls;
      handlers.onBackgroundControls?.(controls);
    },
  };
  return withLeaseResult(
    () => runExtensionCommandOwned(...args),
    release,
    () => [children, background],
    Boolean(args[2].interactive),
    ({ session, result }, cleanupError) => ({
      session,
      result: { ...result, cleanupError },
    }),
  );
}

async function runExtensionCommandOwned(
  prepared: PreparedExtensionCommand,
  scope: WorkspaceExtensionScope,
  options: RunOptions,
  resolver: ApprovalResolver,
  handlers: RunEventHandlers = {},
  operation?: AbortSignal,
  modelOptions: {
    captured?: CapturedCommandModel;
    service?: ModelRequestService;
    recordPresentation?: boolean;
    onToolInvocation?(invocationId: string): void;
  } = {},
): Promise<{ session: Session; result: ToolExecutionResult }> {
  scope.assertUsable();
  const uiInvocation = assertUiToolInvocation(prepared, scope);
  const uiAttachment = uiToolAttachment(prepared, scope);
  if (prepared.command.executionPolicy !== "foreground")
    throw new Error("Side command requires the side-query dispatch lane.");
  const extensionActivation =
    uiAttachment?.handler?.extensionActivation ??
    scope.activation(prepared.command.source.extensionId);
  const acceptedAt = Date.now();
  const signal = operationSignal(
    extensionActivation?.signal ?? scope.signal,
    uiAttachment
      ? AbortSignal.any([
          uiAttachment.signal,
          ...(operation ? [operation] : []),
        ])
      : operation,
  );
  cancelled(signal);
  const root = scope.workspaceRoot;
  const config = await loadProjectConfig(root);
  const global = await loadGlobalConfig(options.configPath);
  const store = await projectSessionStore(root);
  let session = options.resume
    ? await store.load((await store.resolve(options.resume)).id)
    : undefined;
  if (session?.subagent || session?.backgroundExecution)
    throw new RuntimeError(
      "SUBAGENT_RECOVERY_REQUIRED",
      "История помощника открывается только для просмотра; обычные команды не расширяют его права.",
    );
  if (!session) {
    const { registry } = await getProviderCatalog();
    if (Object.keys(global.profiles).length) {
      const selected = selectProfile(global, {
        profile: options.profile,
        provider: options.provider,
      });
      session = createSession(
        root,
        selected.profile.providerId,
        resolveProfileModel(selected.profile, registry, options.model),
      );
      session.profileId = selected.profileId;
    } else {
      // Ordinary session metadata only: local commands can precede model/profile setup.
      const definition = registry.require(
        options.provider ??
          builtinDefinitions[0]?.id ??
          registry.list()[0]?.id ??
          "",
      );
      session = createSession(
        root,
        definition.id,
        options.model ?? definition.defaults.model ?? "",
      );
    }
    session.title = sessionTitleForPrompt(
      uiInvocation ? "Действие интерфейса" : `/${prepared.command.name}`,
    );
  }
  const mode = options.mode ?? session.mode ?? DEFAULT_AGENT_MODE;
  const approvalMode = resolveApprovalMode({
    ...options,
    saved: session.approvalMode,
    autoApprove: config.autoApprove,
    allowBypassPermissions:
      global.permissions?.allowBypassPermissions === true &&
      (options.isBypassAllowed?.() ?? true),
  });
  initializeSessionState(session);
  const suspended =
    session.runtime?.state === "awaiting_question" ||
    session.runtime?.state === "awaiting_approval";
  if (!suspended) {
    session.mode = mode;
    session.approvalMode = approvalMode;
  }
  const invocationId = randomUUID();
  // A separate command is not the answer to an outstanding question or approval.
  if (session.runtime && !suspended) {
    session.runtime.turnId = invocationId;
    session.runtime.turnMode = mode;
    session.runtime.turnApprovalMode = approvalMode;
  }
  const bus = new RuntimeEventBus(session.id, invocationId);
  const redactor = new SecretRedactor();
  await store.save(session);
  const subagents = scope.services.lookup(subagentServiceToken);
  const subagentOwner = options.subagentOwner ?? {
    conversationId: session.id,
    generation: 0,
    signal,
    assertAvailable: () => scope.assertUsable(),
  };
  let subagentTools:
    | import("../subagents/service.js").SubagentToolBinding
    | undefined;
  if (subagents) {
    const { registry } = await getProviderCatalog();
    const childOwner = {
      extensionId: prepared.command.source.extensionId,
      session,
      store,
      root,
      ...subagentOwner,
      scope,
      capturedModel:
        modelOptions.captured?.model ??
        (Object.keys(global.profiles).length
          ? captureModelConfiguration(global, registry, options, session)
          : captureUnavailableModel(registry, session)),
      captureModel: options.subagentOwner?.modelOptions
        ? () =>
            captureModelConfiguration(
              global,
              registry,
              { ...options, ...options.subagentOwner?.modelOptions?.() },
              session,
            )
        : undefined,
      config,
      global,
      options,
      approvalMode,
      resolver,
      redactor,
      instructions: await loadProjectInstructions(root),
      onEvent: handlers.onSubagent,
    };
    subagentTools = await subagents.bind(childOwner);
    handlers.onSubagentControls?.(subagentControls(subagents, childOwner));
  }
  const tools = await createSessionToolRuntime({
    uiTool: uiAttachment?.handler,
    extensionActivation,
    subagentTools,
    backgroundOwner: { redactor },
    onBackground: handlers.onBackground,
    onBackgroundControls: handlers.onBackgroundControls,
    root,
    session,
    store,
    config,
    global,
    options,
    mode,
    approvalMode,
    scope,
    events: bus,
    resolver: subagents?.foregroundResolver(resolver) ?? resolver,
    signal,
    sanitizeExtra: (value) => redactor.value(value),
  });
  if (
    uiInvocation &&
    prepared.command.source.extensionId === "builtin.browser" &&
    tools.executor.context.conversationOwner
  )
    attestBrowserPanel(tools.executor.context.conversationOwner);
  const detachRecorder = attachSessionRecorder(session, bus, undefined, {
    recordTurnState: !suspended,
  });
  const detach = bus.subscribe(async (event) => {
    await handlers.onEvent?.(event);
    if (event.type === "tool_started")
      handlers.onToolStart?.(
        event.name ?? "",
        event.input ?? {},
        event.toolSource,
        event.invocationId,
      );
    if (
      (event.type === "tool_completed" || event.type === "tool_failed") &&
      event.result
    )
      handlers.onToolResult?.(
        event.name ?? "",
        event.result,
        event.invocationId,
      );
  });
  const outstanding = new Set<Promise<ToolExecutionResult>>();
  let blocked: ToolExecutionResult | undefined;
  const normalizedArtifacts = new Map<string, string>();
  let finished = false;
  let callbackClosed = false;
  const modelService = modelOptions.service ?? new ModelRequestService();
  const conversationCapture =
    modelOptions.captured?.capture ?? captureConversation(session);
  let modelInvocation: ModelInvocation | undefined;
  const modelRequests = new Set<Promise<ModelRequestResult>>();
  const model: ModelRequestPort = Object.freeze({
    request: (
      input: Parameters<ModelRequestPort["request"]>[0],
      observer?: Parameters<ModelRequestPort["request"]>[1],
    ) => {
      if (finished || callbackClosed)
        return Promise.reject(
          new RuntimeError("CANCELLED", "Model invocation is closed."),
        );
      const work = (async () => {
        if (!modelInvocation) {
          const { registry } = await getProviderCatalog();
          if (finished || signal.aborted)
            throw new RuntimeError("CANCELLED", "Model invocation is closed.");
          modelInvocation ??= commandModelInvocation({
            service: modelService,
            scope,
            session,
            store,
            prepared,
            signal,
            redactor,
            captured: modelOptions.captured
              ? { ...modelOptions.captured, invocationId }
              : {
                  model: captureModelConfiguration(
                    global,
                    registry,
                    options,
                    session,
                  ),
                  capture: conversationCapture,
                  acceptedAt,
                  conversationId: session.id,
                  generation: 0,
                  invocationId,
                },
          });
        }
        return modelInvocation.port.request(input, observer);
      })();
      modelRequests.add(work);
      void work.finally(() => modelRequests.delete(work)).catch(() => {});
      return work;
    },
  });
  const linkedSubagents: import("../subagents/contracts.js").SubagentPort =
    Object.freeze({
      submit: async (
        input: import("../subagents/contracts.js").SubagentInput,
      ) => {
        const { mode, ...values } = input;
        const result = await invocation.tools.execute(
          `ext:builtin.subagents:${mode === "coding" ? "submit_coding" : "submit_readonly"}`,
          values as import("../types/domain.js").JsonObject,
        );
        if (result.isError || result.requiresApproval)
          throw new RuntimeError("SUBAGENT_UNAVAILABLE", result.output);
        return frozenClone(JSON.parse(result.output));
      },
      list: async () => {
        const result = await invocation.tools.execute(
          "ext:builtin.subagents:list",
          {},
        );
        if (result.isError)
          throw new RuntimeError("SUBAGENT_UNAVAILABLE", result.output);
        return frozenClone(JSON.parse(result.output));
      },
      status: async (id: string) => {
        const result = await invocation.tools.execute(
          "ext:builtin.subagents:status",
          { id },
        );
        if (result.isError)
          throw new RuntimeError("SUBAGENT_UNAVAILABLE", result.output);
        return frozenClone(JSON.parse(result.output));
      },
      result: async (id: string) => {
        const result = await invocation.tools.execute(
          "ext:builtin.subagents:result",
          { id },
        );
        if (result.isError)
          throw new RuntimeError("SUBAGENT_UNAVAILABLE", result.output);
        return frozenClone(JSON.parse(result.output));
      },
      cancel: async (id: string) => {
        const result = await invocation.tools.execute(
          "ext:builtin.subagents:cancel",
          { id },
        );
        if (result.isError)
          throw new RuntimeError("SUBAGENT_UNAVAILABLE", result.output);
        return frozenClone(JSON.parse(result.output));
      },
      wait: async (ids: readonly string[], timeoutMs = 30000) => {
        const result = await invocation.tools.execute(
          "ext:builtin.subagents:wait",
          { ids: [...ids], timeoutMs },
        );
        if (result.isError)
          throw new RuntimeError("SUBAGENT_UNAVAILABLE", result.output);
        return frozenClone(JSON.parse(result.output));
      },
    });
  const openWorktree = (id?: string): Promise<ToolExecutionResult> => {
    const work = (async () => {
      if (finished || callbackClosed)
        return failure(
          new RuntimeError("CANCELLED", "Command invocation is closed."),
        );
      try {
        cancelled(signal);
        scope.assertUsable();
        const port = tools.context.worktrees;
        if (!port)
          throw new RuntimeError(
            "WORKTREE_UNAVAILABLE",
            "Worktree capability is not available.",
          );
        const opened = await (id === undefined
          ? port.openOrigin()
          : port.open(id));
        try {
          const descriptor = opened.descriptor;
          cancelled(signal);
          scope.assertUsable();
          await handlers.onOpenWorktree?.(descriptor);
          return tools.sanitize({
            output: `${descriptor.kind === "origin" ? "Основной проект" : "Рабочая копия"} «${descriptor.label}»\n${descriptor.path}\n${handlers.onOpenWorktree ? "Открыта в новой вкладке." : `Запуск CLI: chisel --cwd ${JSON.stringify(descriptor.path)}`}`,
            details: { worktree: JSON.parse(JSON.stringify(descriptor)) },
          });
        } finally {
          await opened.dispose();
        }
      } catch (error) {
        return tools.sanitize(failure(error));
      }
    })();
    outstanding.add(work);
    void work.finally(() => outstanding.delete(work)).catch(() => {});
    return work;
  };
  const invocation: ExtensionCommandInvocation = Object.freeze({
    ...(subagentTools ? { subagents: linkedSubagents } : {}),
    worktrees: Object.freeze({
      open: (id: string) => openWorktree(id),
      openOrigin: () => openWorktree(),
    }),
    workspaceRoot: root,
    sessionId: session.id,
    invocationId,
    mode,
    approvalMode,
    signal,
    model,
    tools: Object.freeze({
      execute: (
        name: string,
        input: import("../types/domain.js").JsonObject,
        expectedSource?: "mcp",
      ) => {
        if (finished || callbackClosed)
          return Promise.resolve(
            failure(
              new RuntimeError("CANCELLED", "Command invocation is closed."),
            ),
          );
        // Capture input before waiting/refresh; the model/tool fingerprint sees this same value.
        const call = { id: randomUUID(), name, input: structuredClone(input) };
        modelOptions.onToolInvocation?.(call.id);
        const work = (async () => {
          let result: ToolExecutionResult;
          try {
            cancelled(signal);
            scope.assertUsable();
            await tools.refresh();
            if (
              expectedSource &&
              tools.catalog.get(name).spec.source?.type !== expectedSource
            )
              throw new RuntimeError(
                "PERMISSION_DENIED",
                "Источник инструмента не соответствует запросу расширения.",
              );
            result =
              (await tools.scheduler.execute([call], signal))[0] ??
              failure(
                new RuntimeError(
                  "TOOL_EXECUTION_FAILURE",
                  "Tool returned no result.",
                ),
              );
          } catch (error) {
            result = tools.sanitize(failure(error));
          }
          const snapshot = frozenClone(result);
          if (snapshot.artifact)
            normalizedArtifacts.set(snapshot.artifact.uri, snapshot.output);
          if (snapshot.isError || snapshot.requiresApproval)
            blocked ??= snapshot;
          return snapshot;
        })();
        outstanding.add(work);
        void work.finally(() => outstanding.delete(work)).catch(() => {});
        return work;
      },
    }),
  });
  let result: ToolExecutionResult;
  try {
    await tools.saveCheckpoint();
    handlers.onConversation?.(
      Object.freeze({
        sessionId: session.id,
        capture: () => captureConversation(session),
      }),
    );
    await bus.emit({ type: "checkpoint_saved" });
    cancelled(signal);
    const uiAction = assertUiToolInvocation(prepared, scope);
    const current = uiAction
      ? prepared.command
      : scope.commands.get(prepared.command.name);
    if (current !== prepared.command)
      throw new RuntimeError(
        "INVALID_TOOL_INPUT",
        "Command owner is no longer available.",
      );
    composeCommandProjection(
      invocableSkills(loadSkills(root)),
      scope.commands.descriptors(),
    );
    const execute = () => prepared.command.execute(invocation, prepared.input);
    const callbackResult = await (extensionActivation
      ? extensionActivation.run(execute)
      : execute());
    // Validate the existing result DTO, preserving pending/error/artifact semantics.
    result = ToolResultSchema.extend({
      rawOutput: z.string().optional(),
      details: z.record(z.string(), z.json()).optional(),
    }).parse(callbackResult);
  } catch (error) {
    result = failure(error);
  } finally {
    callbackClosed = true;
    // Already started requests remain owned even if the callback did not await.
    await Promise.allSettled([...modelRequests]);
    await modelInvocation?.close();
    if (!modelOptions.service) await modelService.dispose();
    finished = true;
    // A callback cannot relinquish conversation ownership with core tools still in flight.
    await Promise.allSettled([...outstanding]);
  }
  try {
    if (signal.aborted)
      result = failure(new RuntimeError("CANCELLED", "Command cancelled."));
    else if (blocked) result = blocked;
    result = tools.sanitize({
      ...result,
      details: {
        ...result.details,
        command: {
          name: prepared.command.name,
          extensionId: prepared.command.source.extensionId,
        },
      },
    });
    // Already normalized tool artifacts retain their identity and are not copied.
    if (
      !result.artifact ||
      result.rawOutput !== undefined ||
      normalizedArtifacts.get(result.artifact.uri) !== result.output
    )
      result = await normalizeResult(
        result,
        tools.context.artifacts,
        config.context?.maxInlineToolResultTokens,
      );
    if (
      modelOptions.recordPresentation !== false &&
      result.presentation &&
      !result.isError &&
      !result.requiresApproval
    ) {
      session.chatPresentations ??= [];
      session.chatPresentations.push({
        afterMessage: session.messages.length,
        presentation: result.presentation,
      });
    } else if (
      modelOptions.recordPresentation !== false &&
      result.output &&
      !result.requiresApproval
    ) {
      session.chatPresentations ??= [];
      session.chatPresentations.push({
        afterMessage: session.messages.length,
        presentation: {
          extensionId: prepared.command.source.extensionId,
          view: {
            summary: `/${prepared.command.name}\n\n${result.output}`.slice(
              0,
              2000,
            ),
          },
        },
      });
    }
    await tools.saveCheckpoint();
    const commandSucceeded = !result.isError && !result.requiresApproval;
    if (subagents && !options.interactive) {
      await subagents.drain(session.id);
      const children = Object.values(session.children ?? {}).map(
        (receipt) => receipt.child,
      );
      const delegation = delegationOutcome(children, invocationId);
      // A manual submission returns the final descriptor, not just its acceptance ("queued").
      const ownedSubmit =
        prepared.command.source.extensionId === "builtin.subagents" &&
        prepared.command.name === "agent" &&
        !result.isError &&
        !result.requiresApproval &&
        (result.details?.subagentAction === "submit_readonly" ||
          result.details?.subagentAction === "submit_coding");
      const accepted = result.details?.subagents;
      const submitted =
        ownedSubmit &&
        accepted &&
        typeof accepted === "object" &&
        "id" in accepted
          ? children.find(
              (child) =>
                child.id === accepted.id && child.parentTurnId === invocationId,
            )
          : undefined;
      if (ownedSubmit && !submitted) {
        result = {
          ...result,
          ...failure(
            new RuntimeError(
              "SUBAGENT_RECOVERY_REQUIRED",
              "Не удалось подтвердить результат принятого поручения.",
            ),
          ),
          artifact: undefined,
          details: result.details,
        };
      }
      result = tools.sanitize({
        ...result,
        ...(submitted && {
          output: subagentOutput("status", submitted),
          contentTrust: "untrusted_external",
          artifact: undefined,
        }),
        details: {
          ...result.details,
          ...(submitted && { subagents: submitted }),
          children,
          delegation,
        },
        ...(!result.isError &&
          !result.requiresApproval &&
          delegation.blockingIds.length > 0 && {
            isError: true,
            errorCode: "SUBAGENT_UNAVAILABLE",
          }),
      });
      if (submitted)
        result = await normalizeResult(
          result,
          tools.context.artifacts,
          config.context?.maxInlineToolResultTokens,
        );
    }
    if (tools.backgrounds && !options.interactive) {
      const tasks = await tools.context.background!.port.list();
      for (const task of tasks)
        if (task.kind === "service" && !task.finishedAt)
          await tools.context.background!.port.stop(task.id);
      const budget = Math.max(
        0,
        Math.min(
          7200000,
          ...tasks
            .filter((task) => !task.finishedAt)
            .map((task) => Date.parse(task.deadline) - Date.now()),
        ),
      );
      if (tasks.some((task) => !task.finishedAt))
        await tools.backgrounds.drainOwner(session.id, budget);
      await tools.backgrounds.cancelOwner(session.id);
      const outcomes = await tools.context.background!.port.list();
      result.details = { ...result.details, backgroundTasks: outcomes };
      if (
        !result.isError &&
        !result.requiresApproval &&
        outcomes.some(
          (task) => task.state !== "completed" || !task.cleanup.confirmed,
        )
      ) {
        result.isError = true;
        result.errorCode = "BACKGROUND_RECOVERY_REQUIRED";
      }
      await tools.saveCheckpoint();
    }
    if (
      commandSucceeded &&
      signal.aborted &&
      (!result.isError || result.errorCode === "SUBAGENT_UNAVAILABLE")
    ) {
      result = {
        ...result,
        ...failure(new RuntimeError("CANCELLED", "Команда отменена.")),
        details: result.details,
      };
    }
    return { session, result };
  } finally {
    detach();
    detachRecorder();
    await tools.dispose();
  }
}
