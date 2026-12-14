import type { BackgroundOwnerBinding } from "../background/service.js";
import { backgroundServiceToken } from "../extensions/builtins/background.js";
import { browserServiceToken } from "../extensions/builtins/browser.js";
import { worktreeServiceToken } from "../extensions/builtins/worktrees.js";
import type { WorkspaceExtensionScope } from "../extensions/host.js";
import { attachExtensionTools } from "../extensions/tools.js";
import { lspServiceToken } from "../lsp/service.js";
import { McpConnectionManager } from "../mcp/manager.js";
import { McpRuntimeBinding } from "../mcp/runtime.js";
import { McpConfigStore } from "../mcp/storage.js";
import type { AgentMode } from "../runtime/agent-mode.js";
import { RuntimeError } from "../runtime/errors.js";
import type { RuntimeEventBus } from "../runtime/events.js";
import { scheduleScratchSweep } from "../scratch/workspace.js";
import { ApprovalGate, type ApprovalResolver } from "../security/approval.js";
import type { ApprovalMode } from "../security/approval-mode.js";
import { SecretRedactor } from "../security/redaction.js";
import type { projectSessionStore } from "../sessions/project-store.js";
import { RemoteSkills } from "../skills/remote.js";
import { loadSkills, type Skill } from "../skills/skills.js";
import { createLocalToolRuntime } from "../tools/local-runtime.js";
import type { GlobalConfig, ProjectConfig, Session } from "../types/domain.js";
import { createWebToolProvider } from "../web/provider.js";
import { resolveWebConfig } from "../web/schema.js";
import { GitCapability } from "./git-capability.js";
import type { RunOptions } from "./run-prompt.js";

/** Shared composition for model turns and deterministic commands; no model adapter. */
export async function createSessionToolRuntime(input: {
  extensionActivation?: import("../extensions/activation.js").ExtensionActivation;
  root: string;
  session: Session;
  store: Awaited<ReturnType<typeof projectSessionStore>>;
  config: ProjectConfig;
  global: GlobalConfig;
  options: RunOptions;
  mode: AgentMode;
  approvalMode: ApprovalMode;
  scope: WorkspaceExtensionScope;
  events: RuntimeEventBus;
  askUser?: import("../tools/ask-user.js").AskUser;
  resolver: ApprovalResolver;
  signal: AbortSignal;
  agentEvents?: import("../extensions/agent-events.js").AgentEventPort;
  sanitizeExtra?: <T>(value: T) => T;
  childPolicy?: import("../subagents/policy.js").ChildToolPolicy;
  approvalOwner?: import("../tools/types.js").ToolContext["approvalOwner"];
  backgroundOwner?: Partial<
    import("../background/service.js").BackgroundOwnerBinding
  >;
  onBackground?: (
    event: import("../background/contracts.js").BackgroundEvent,
  ) => void;
  onBackgroundControls?: (
    controls: import("../background/binding.js").BackgroundControls,
  ) => void;
  subagentTools?: import("../subagents/service.js").SubagentToolBinding;
  /** An attested UI-owned handler, added to a normal core-scoped execution only. */
  uiTool?: import("../tools/types.js").ToolHandler;
  invokedSkill?: () => Skill | undefined;
  mcpSkillName?: string;
  mcpSkillApproval?: string;
  imageOutput?: import("../tools/image-output.js").ToolImageOutput;
}) {
  const {
    root,
    session,
    store,
    config,
    global,
    options,
    mode,
    approvalMode,
    scope,
    events,
    resolver,
    signal,
  } = input;
  const web = await createWebToolProvider(
    resolveWebConfig(global.web, config.web),
  );
  const mcp =
    !input.childPolicy &&
    (input.mcpSkillName ||
      global.mcp ||
      config.mcp ||
      options.mcpManager?.list().length)
      ? (options.mcpManager ??
        new McpConnectionManager(
          new McpConfigStore(root, { globalPath: options.configPath }),
        ))
      : undefined;
  const redactor = input.backgroundOwner?.redactor ?? new SecretRedactor();
  const sanitize = <T>(value: T): T => {
    const clean = redactor.value(
      web.redactor.value(mcp ? mcp.redactor.value(value) : value),
    );
    return input.sanitizeExtra?.(clean) ?? clean;
  };
  events.sanitize = sanitize;
  const persistCheckpoint = () => {
    session.messages = sanitize(session.messages);
    if (session.title) session.title = sanitize(session.title);
    if (session.context?.activeCheckpoint)
      Object.assign(
        session.context.activeCheckpoint.summary,
        sanitize(session.context.activeCheckpoint.summary),
      );
    for (const record of Object.values(session.runtime?.invocations ?? {})) {
      record.input = sanitize(record.input);
      if (record.toolSource) record.toolSource = sanitize(record.toolSource);
      if (record.result) record.result = sanitize(record.result);
      if (record.originalResult)
        record.originalResult = sanitize(record.originalResult);
      if (record.approvalPreview)
        record.approvalPreview = sanitize(record.approvalPreview);
    }
    return store.save(session);
  };
  let checkpointWrites = Promise.resolve();
  const saveCheckpoint = () => {
    const write = checkpointWrites.catch(() => {}).then(persistCheckpoint);
    checkpointWrites = write;
    return write;
  };
  const invocationLifetime = new AbortController();
  let mcpBinding: McpRuntimeBinding | undefined;
  let extensionBinding:
    | import("../extensions/contracts.js").Disposable
    | undefined;
  let detachBrowser: (() => void) | undefined;
  let disposal: Promise<void> | undefined;
  const dispose = () =>
    (disposal ??= (async () => {
      detachBrowser?.();
      invocationLifetime.abort();
      const failures: unknown[] = [];
      for (const cleanup of [
        () => extensionBinding?.dispose(),
        () => mcpBinding?.dispose(),
        () => (mcp && !options.mcpManager ? mcp.dispose() : undefined),
      ]) {
        try {
          await cleanup();
        } catch (error) {
          failures.push(error);
        }
      }
      if (failures.length)
        throw new AggregateError(
          failures,
          "Tool resource cleanup failed; all cleanup operations were attempted.",
        );
    })());
  try {
    if (input.mcpSkillName && !mcp)
      throw new RuntimeError("MCP_SERVER_UNAVAILABLE", "MCP-навык недоступен.");
    const mcpSkill = input.mcpSkillName
      ? await mcp?.loadSkill(input.mcpSkillName, signal)
      : undefined;
    const gate = new ApprovalGate(
      config,
      {
        mcpSkill: mcpSkill?.name ?? input.mcpSkillApproval,
        autoApprove: !input.childPolicy && Boolean(options.yes),
        approvalMode,
        allowBypassPermissions: () =>
          !input.childPolicy &&
          global.permissions?.allowBypassPermissions === true &&
          (options.isBypassAllowed?.() ?? true),
        allowedTools: new Set(
          (options.allow ?? "")
            .split(",")
            .map((name) => name.trim())
            .filter(Boolean),
        ),
        nonInteractive:
          options.interactive === undefined
            ? !process.stdin.isTTY
            : !options.interactive,
        network: {
          scope: `${root}:${session.id}`,
          config: () =>
            resolveWebConfig(
              options.getWebConfig?.() ?? global.web,
              config.web,
            ),
        },
      },
      resolver,
    );
    const backgrounds = scope.services.lookup(backgroundServiceToken);
    const owner = options.subagentOwner;
    for (const value of [
      ...web.redactor.knownValues(),
      ...(mcp?.redactor.knownValues() ?? []),
    ])
      redactor.add(value);
    const backgroundBinding: BackgroundOwnerBinding = {
      session,
      store,
      root: scope.workspaceRoot,
      scope,
      config,
      global,
      conversationId:
        owner?.conversationId ?? session.subagent?.ownerId ?? session.id,
      generation: input.approvalOwner?.generation ?? owner?.generation ?? 0,
      signal: owner?.signal ?? signal,
      assertAvailable: owner?.assertAvailable ?? (() => scope.assertUsable()),
      configPath: options.configPath,
      interactive: options.interactive === true,
      redactor,
      currentMode: () => session.mode ?? mode,
      onEvent: input.onBackground,
      ...input.backgroundOwner,
    };
    const background = backgrounds
      ? await backgrounds.bind(backgroundBinding)
      : undefined;
    if (backgrounds && !session.subagent)
      input.onBackgroundControls?.(
        backgrounds.controls(session.id, backgroundBinding.generation),
      );
    const skills = loadSkills(root);
    const git = new GitCapability(root, signal);
    const lsp = scope.services.lookup(lspServiceToken);
    const tools = createLocalToolRuntime(
      root,
      config.ignorePatterns,
      gate,
      session,
      skills,
      {
        askUser: input.askUser,
        events,
        extensionActivation: input.extensionActivation,
        skillsCatalog: () => loadSkills(root),
        activeSkills: { mcp: mcpSkill, local: input.invokedSkill },
        remoteSkills: new RemoteSkills(web.http),
        mode,
        approvalMode,
        signal,
        maxInlineTokens: config.context?.maxInlineToolResultTokens,
        maxParallelReads: config.tools?.maxParallelReads,
        requireFreshRead: config.editing?.requireFreshRead,
        checkpoint: saveCheckpoint,
        sanitizeResult: sanitize,
        sanitizeApproval: sanitize,
        toolGuards: scope.toolGuards,
        agentEvents: input.agentEvents ?? scope.events,
        executionConstraint: input.childPolicy,
        approvalOwner: input.approvalOwner,
        imageOutput: input.imageOutput,
        conversationOwner:
          options.subagentOwner && !input.childPolicy
            ? {
                id: options.subagentOwner.conversationId,
                signal: options.subagentOwner.signal,
              }
            : {
                id: session.id,
                signal: AbortSignal.any([signal, invocationLifetime.signal]),
              },
        subagentTools: input.subagentTools,
        background,
        worktrees: scope.services.lookup(worktreeServiceToken),
        modelVisible: ({ spec }) =>
          spec.source?.type !== "extension" ||
          spec.source.extensionId !== "builtin.lsp" ||
          lsp?.mode === "auto" ||
          lsp?.mode === "custom",
        unavailable: (handler) => git.reason(handler),
      },
    );
    const browserOwner = tools.executor.context.conversationOwner;
    if (browserOwner)
      detachBrowser = events.subscribe((event) => {
        if (!event.name?.startsWith("ext:builtin.browser:")) return;
        scope.services
          .lookup(browserServiceToken)
          ?.observe(browserOwner, event);
      });
    await tools.catalog.addProvider(web);
    mcpBinding = mcp ? new McpRuntimeBinding(mcp, tools.catalog) : undefined;
    extensionBinding = await attachExtensionTools(scope, tools.catalog);
    if (input.uiTool) tools.catalog.register(input.uiTool);
    input.childPolicy?.seal(tools.catalog.handlersSnapshot());
    scheduleScratchSweep();
    return {
      ...tools,
      backgrounds,
      skills,
      mcpSkill,
      sanitize,
      saveCheckpoint,
      dispose,
      instructionsForTurn: (
        selected: readonly import("../types/domain.js").ToolDefinition[],
      ) => tools.catalog.instructionsForTurn(selected) + git.instructions(),
      refresh: async () => {
        await git.refresh();
        await mcpBinding?.refresh(signal);
        // Mode is updated before cleanup. A failed cleanup must not expose disabled tools.
        await lsp?.refreshConfiguration().catch(() => {});
      },
    };
  } catch (error) {
    try {
      await dispose();
    } catch (cleanup) {
      throw new AggregateError(
        [error, cleanup],
        "Tool setup and cleanup failed.",
      );
    }
    throw error;
  }
}
