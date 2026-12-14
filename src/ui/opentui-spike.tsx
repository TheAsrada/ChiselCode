/** @jsxImportSource @opentui/react */

import { resolve } from "node:path";
import type {
  BoxRenderable,
  ClipboardService,
  ScrollBoxRenderable,
  TextareaRenderable,
} from "@opentui/core";
import { useRenderer, useTerminalDimensions } from "@opentui/react";
import React, {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { backgroundActive } from "../background/contracts.js";
import { serverOrigins } from "../browser/servers.js";
import { paneKey } from "../browser/ui.js";
import {
  type CommandProjection,
  composeCommandProjection,
  splitSlashCommand,
} from "../commands/slash.js";
import { browserServiceToken } from "../extensions/builtins/browser.js";
import type { OpenTuiMcpActions } from "../mcp/controller.js";
import {
  discardImage,
  IMAGE_LIMIT,
  IMAGE_TOTAL_BYTES,
  type ImageAttachment,
  importImage,
} from "../media/image-attachment.js";
import type {
  MigrationActions,
  MigrationInventory,
} from "../migration/contracts.js";
import { type AgentMode, nextAgentMode } from "../runtime/agent-mode.js";
import type { ApprovalRequest } from "../security/approval.js";
import {
  APPROVAL_MODE_INPUTS,
  type ApprovalMode,
  type ApprovalModeInput,
  DEFAULT_APPROVAL_MODE,
  nextApprovalMode,
  resolveApprovalMode,
} from "../security/approval-mode.js";
import { invocableSkills } from "../skills/skills.js";
import { subagentActive, subagentWaiting } from "../subagents/contracts.js";
import type { ThemeCatalog } from "../themes/catalog.js";
import { VERSION } from "../version.js";
import { AgentsSidebar } from "./agents-sidebar.js";
import { DEFAULT_THEME, type ThemeName, themePalette } from "./appearance.js";
import {
  isSlashInput,
  MAX_VISIBLE_SUGGESTIONS,
  matchingCommands,
  parseSlashCommand,
} from "./commands.js";
import { ContextSidebar } from "./context-sidebar.js";
import {
  addEditorHistory,
  createEditorState,
  navigateEditorHistory,
} from "./editor.js";
import { dispatchCoreChat, type UiToolSubmit } from "./extension-ui.js";
import { COMPACT_LOGO, LOGO_TERM_ROWS, LOGO_WIDTH } from "./logo.js";
import type { MotionPreference } from "./motion.js";
import { OpenTuiAgentDetails } from "./opentui-agent-details.js";
import { OpenTuiApproval } from "./opentui-approval.js";
import { OpenTuiBackgroundDetails } from "./opentui-background-details.js";
import { OpenTuiBackgroundTasks } from "./opentui-background-tasks.js";
import { OpenTuiClipboard, useClipboardComposer } from "./opentui-clipboard.js";
import { OpenTuiCommandFeedback } from "./opentui-command-feedback.js";
import { ContextCompactionMessage } from "./opentui-compaction.js";
import { OpenTuiComposer } from "./opentui-composer.js";
import {
  extensionPaneWidth,
  UiCompositionControls,
  UiCompositionFocusGuard,
  UiCompositionNotices,
  UiCompositionProvider,
  UiPaneRegion,
  UiSurface,
  uiCompositionNotices,
} from "./opentui-composition.js";
import { OpenTuiEffort, type OpenTuiEffortActions } from "./opentui-effort.js";
import { OpenTuiExtensionDetails } from "./opentui-extension-details.js";
import { OpenTuiMcp } from "./opentui-mcp.js";
import { migrationTotal, OpenTuiMigration } from "./opentui-migration.js";
import { OpenTuiModels, type OpenTuiModelsActions } from "./opentui-models.js";
import { OpenTuiMotion, useMotion } from "./opentui-motion.js";
import { OpenTuiHome, SessionTabs } from "./opentui-navigation.js";
import { OpenTuiPermissions } from "./opentui-permissions.js";
import { DraftPhotos, PhotosDialog } from "./opentui-photos.js";
import {
  OpenTuiProjects,
  type OpenTuiProjectsActions,
} from "./opentui-projects.js";
import { OpenTuiQuestion } from "./opentui-question.js";
import { OpenTuiQueue, QueueSummary } from "./opentui-queue.js";
import { OpenTuiRequestStatus } from "./opentui-request-status.js";
import {
  OpenTuiSessions,
  type OpenTuiSessionsActions,
} from "./opentui-sessions.js";
import {
  OpenTuiSettings,
  type OpenTuiSettingsActions,
} from "./opentui-settings.js";
import { OpenTuiSideQuery } from "./opentui-side-query.js";
import { OpenTuiSkills, type OpenTuiSkillsActions } from "./opentui-skills.js";
import { StartupIntro } from "./opentui-startup.js";
import { OpenTuiStatusOverflow } from "./opentui-status.js";
import {
  AssistantMessage,
  OpenTuiTranscript,
  TRANSCRIPT_WINDOW,
  terminalSafeText,
  visibleTranscriptWindow,
} from "./opentui-transcript.js";
import { OpenTuiUpdate, updateNotice } from "./opentui-update.js";
import { OpenTuiWorktrees } from "./opentui-worktrees.js";
import {
  capturedInputOwner,
  useOverlayInputOwner,
  useUiKeyboard,
} from "./overlay-input.js";
import {
  type SidebarMode,
  sidebarLayout,
  toggleSidebarMode,
} from "./sidebar-layout.js";
import { SidebarMenu, type SidebarMenuAction } from "./sidebar-menu.js";
import {
  SidebarPanel,
  type SidebarTab,
  sidebarChrome,
} from "./sidebar-panel.js";
import { skillCommandDraft, skillEditDraft } from "./skill-draft.js";
import type { PhotoPaste } from "./terminal-clipboard.js";
import { TerminalScrollbox } from "./terminal-decoration.js";
import { isCtrlB, isCtrlC } from "./terminal-keys.js";
import { terminalLine } from "./terminal-text.js";
import {
  actionTargets,
  createActionPresentation,
  groupToolActions,
} from "./tool-actions.js";
import type { TuiApprovalResolver } from "./tui-contract.js";
import type { TuiPresentationController as TuiController } from "./tui-controller.js";
import type { TuiWorkspace } from "./tui-workspace.js";
import type { UpdateController } from "./update-controller.js";
import { useConversationBindings } from "./use-conversation-bindings.js";
import type { WorkspaceCommandsPort } from "./workspace-commands.js";
import type { WorktreeManagerActions } from "./worktree-actions.js";

const PATCH = `diff --git a/example.ts b/example.ts
--- a/example.ts
+++ b/example.ts
@@ -1 +1 @@
-const greeting = "Hello";
+const greeting = "Привет";
`;

/** The regular agent supplies a workspace; standalone probes keep their fixture. */
export function OpenTuiSpike(
  props: Parameters<typeof OpenTuiScreen>[0] & {
    clipboard?: ClipboardService;
    motion?: MotionPreference;
    frameClock?: import("./motion.js").MotionClock;
    onMotionChange?(preference: MotionPreference): void | Promise<void>;
  },
) {
  const [, refresh] = useState(0);
  const [theme, setTheme] = useState(props.initialTheme ?? DEFAULT_THEME);
  const [previewTheme, setPreviewTheme] = useState<ThemeName>();
  useEffect(
    () => props.themeCatalog?.subscribe(() => refresh((value) => value + 1)),
    [props.themeCatalog],
  );
  const [setupOpen, setSetupOpen] = useState(props.initialSettingsOpen);
  const [bypassAllowed, setBypassAllowed] = useState(
    props.allowBypassPermissions ?? false,
  );
  useEffect(
    () => props.workspace?.subscribe(() => refresh((value) => value + 1)),
    [props.workspace],
  );
  const controller = props.workspace?.controller ?? props.controller;
  const currentScreenKey = props.workspace
    ? (props.workspace.activeKey ?? `home:${controller?.conversationId}`)
    : "probe";
  const [settingsOwnerKey, setSettingsOwnerKey] = useState<string | undefined>(
    props.initialSettingsOpen ? currentScreenKey : undefined,
  );
  return (
    <OpenTuiMotion
      frameClock={props.frameClock}
      preference={props.motion}
      onChange={props.onMotionChange}
    >
      <OpenTuiClipboard
        palette={
          props.themeCatalog?.palette(previewTheme ?? theme, props.accent) ??
          themePalette(previewTheme ?? theme, props.accent)
        }
        clipboard={props.clipboard}
      >
        <OpenTuiScreen
          key={settingsOwnerKey ?? currentScreenKey}
          {...props}
          onSettingsVisibility={(open) =>
            setSettingsOwnerKey(open ? currentScreenKey : undefined)
          }
          controller={controller}
          approvalResolver={
            props.approvalResolver ??
            (controller
              ? props.workspace?.approvalResolver(controller)
              : undefined)
          }
          onThemePreview={setPreviewTheme}
          initialTheme={theme}
          initialSettingsOpen={setupOpen}
          allowBypassPermissions={bypassAllowed}
          onBypassAvailabilityChange={
            props.onBypassAvailabilityChange
              ? async (allowed) => {
                  await props.onBypassAvailabilityChange?.(allowed);
                  setBypassAllowed(allowed);
                }
              : undefined
          }
          onInitialSettingsComplete={() => setSetupOpen(false)}
          onThemeChange={async (next) => {
            await props.onThemeChange?.(next);
            setTheme(next);
            setPreviewTheme(undefined);
          }}
        />
      </OpenTuiClipboard>
    </OpenTuiMotion>
  );
}

function OpenTuiScreen({
  onExit,
  onCancel,
  onSideCancel,
  controller,
  workspace,
  classic = false,
  initialMode,
  onModeChange,
  approvalResolver,
  onSubmit,
  onSubmitPhotos,
  onUiTool,
  uiRedactor,
  sessionPicker,
  settingsActions,
  getSettingsActions,
  onSettingsVisibility,
  updater,
  getModelsActions,
  getEffortActions,
  getDefaultModel,
  onAgentModeChange,
  onApprovalModeChange,
  allowBypassPermissions = false,
  onBypassAvailabilityChange,
  initialSettingsOpen = false,
  onboarding = false,
  onStartupIntroAccepted,
  migrationActions,
  onSetupComplete,
  onInitialSettingsComplete,
  skillsActions,
  getSkillsActions,
  commandActions,
  getWorktreeActions,
  getMcpActions,
  getProjectActions,
  initialTheme = DEFAULT_THEME,
  themeCatalog,
  accent,
  backdropColors,
  onThemeChange,
  onThemePreview,
}: {
  onExit: () => void;
  onCancel?: () => void;
  onSideCancel?: () => void;
  controller?: TuiController;
  workspace?: TuiWorkspace;
  classic?: boolean;
  initialMode?: SidebarMode;
  onModeChange?: (mode: SidebarMode) => void;
  approvalResolver?: TuiApprovalResolver;
  onSubmit?: (prompt: string, origin?: TuiController) => Promise<void>;
  onSubmitPhotos?(
    text: string,
    origin: TuiController,
    images: readonly ImageAttachment[],
    accepted: () => boolean,
  ): Promise<void>;
  onUiTool?: UiToolSubmit;
  uiRedactor?: import("../security/redaction.js").SecretRedactor;
  sessionPicker?: OpenTuiSessionsActions;
  settingsActions?: OpenTuiSettingsActions;
  getSettingsActions?: () => OpenTuiSettingsActions;
  onSettingsVisibility?: (open: boolean) => void;
  updater?: UpdateController;
  getModelsActions?: () => OpenTuiModelsActions;
  getEffortActions?: () => OpenTuiEffortActions;
  getDefaultModel?: () => string;
  onAgentModeChange?: (mode: AgentMode) => void;
  onApprovalModeChange?: (mode: ApprovalMode) => void;
  allowBypassPermissions?: boolean;
  onBypassAvailabilityChange?: (allowed: boolean) => Promise<void>;
  initialSettingsOpen?: boolean;
  onboarding?: boolean;
  onStartupIntroAccepted?: () => Promise<void>;
  migrationActions?: MigrationActions;
  onSetupComplete?: () => void;
  onInitialSettingsComplete?: () => void;
  skillsActions?: OpenTuiSkillsActions;
  getSkillsActions?: () => OpenTuiSkillsActions;
  commandActions?: WorkspaceCommandsPort;
  getWorktreeActions?: () => WorktreeManagerActions;
  getMcpActions?: (root?: string) => OpenTuiMcpActions;
  getProjectActions?: () => OpenTuiProjectsActions;
  initialTheme?: ThemeName;
  themeCatalog?: ThemeCatalog;
  accent?: string;
  backdropColors?: Record<string, Record<string, string>>;
  onThemeChange?: (theme: ThemeName) => void | Promise<void>;
  onThemePreview?: (theme: ThemeName) => void;
}) {
  const { width, height } = useTerminalDimensions();
  const nativeRenderer = useRenderer();
  const editor = React.useRef<TextareaRenderable>(null);
  const draftCursor = useRef<{ text: string; offset: number } | undefined>(
    undefined,
  );
  const bindEditor = React.useCallback((input: TextareaRenderable | null) => {
    const previous = editor.current;
    editor.current = input;
    if (!input && previous && !previous.isDestroyed)
      draftCursor.current = {
        text: previous.plainText,
        offset: previous.cursorOffset,
      };
    if (input) {
      const saved = draftCursor.current;
      draftCursor.current = undefined;
      if (saved?.text === input.plainText) input.cursorOffset = saved.offset;
    }
  }, []);
  const history = React.useRef(
    controller?.presentation.history ?? createEditorState(),
  );
  const applyingHistory = React.useRef(false);
  const acceptedCompletion = React.useRef<string | undefined>(undefined);
  const transcript = React.useRef<ScrollBoxRenderable>(null);
  const sidebar = React.useRef<BoxRenderable>(null);
  const agentLoad = useRef(0);
  const nextId = React.useRef(1);
  const [draft, setDraft] = useState(controller?.snapshot.draft ?? "");
  const [photos, setPhotos] = useState<{
    images?: readonly ImageAttachment[];
    index: number;
  }>();
  const [photoPending, setPhotoPending] = useState(false);
  const [photoError, setPhotoError] = useState<string>();
  const photoRead = useRef<AbortController | undefined>(undefined);
  const photoSubmit = useRef(false);
  useEffect(() => () => photoRead.current?.abort(), []);
  const [lines, setLines] = useState([
    { id: 0, text: "ChiselCode | OpenTUI compatibility probe" },
  ]);
  const [mode, setMode] = useState<SidebarMode>(
    controller?.presentation.sidebarMode ??
      initialMode ??
      (workspace ? "hide" : "auto"),
  );
  const [overlayDismissed, setOverlayDismissed] = useState(false);
  const [permission, setApproval] = useState<ApprovalRequest>();
  const [question, setQuestion] =
    useState<import("../tools/ask-user.js").QuestionRequest>();
  const approval = question ?? permission;
  const [queueOpen, setQueueOpen] = useState(false);
  const execution =
    workspace?.activeKey && controller === workspace.controller
      ? workspace.execution(controller)
      : undefined;
  const pending = execution?.pendingOperations;
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerOrigin = useRef<TuiController | undefined>(undefined);
  const [projects, setProjects] = useState<OpenTuiProjectsActions>();
  const [settingsOpen, setSettingsOpen] = useState(initialSettingsOpen);
  const [theme, setTheme] = useState<ThemeName>(initialTheme);
  const palette =
    themeCatalog?.palette(theme, accent) ?? themePalette(theme, accent);
  const [worktrees, setWorktrees] = useState<WorktreeManagerActions>();
  const worktreeOwner = `${controller?.conversationId}:${controller?.currentGeneration}`;
  useEffect(() => {
    if (!worktrees) return;
    if (worktrees.owner !== worktreeOwner) {
      setWorktrees(undefined);
      return;
    }
    return () => {
      if (controller?.snapshot.overlay === "worktrees") {
        controller.setOverlay();
        controller.setFocus("composer");
      }
    };
  }, [controller, worktreeOwner, worktrees]);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [mcpActions, setMcpActions] = useState<OpenTuiMcpActions>();
  const [effortDialog, setEffortDialog] = useState<{
    actions: OpenTuiEffortActions;
    owner: string;
    clear?: () => void;
  }>();
  const [modelsActions, setModelsActions] = useState<OpenTuiModelsActions>();
  const [permissionsOpen, setPermissionsOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [update, setUpdate] = useState(updater?.snapshot);
  useEffect(() => updater?.subscribe(setUpdate), [updater]);
  const [bypassAllowed, setBypassAllowed] = useState(allowBypassPermissions);
  const [commandProjection, setCommandProjection] = useState<CommandProjection>(
    () => composeCommandProjection(),
  );
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [suggestionsDismissed, setSuggestionsDismissed] = useState(false);
  const [setupPending, setSetupPending] = useState(initialSettingsOpen);
  const { enabled: motionEnabled } = useMotion();
  const [introAccepted, setIntroAccepted] = useState(false);
  const [initialMigration, setInitialMigration] =
    useState<MigrationInventory>();
  const [manualMigration, setManualMigration] = useState(false);
  const [startupMigrationOpened, setStartupMigrationOpened] = useState(false);
  useEffect(() => {
    if (!onStartupIntroAccepted || !migrationActions) return;
    let current = true;
    void migrationActions.inspect().then(
      (inventory) => {
        if (current) setInitialMigration(inventory);
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, [migrationActions, onStartupIntroAccepted]);
  const introReady = useRef(false);
  const [startupNotice, setStartupNotice] = useState<string>();
  const [homeReveal, setHomeReveal] = useState(false);
  const recordIntro = useEffectEvent(async () => onStartupIntroAccepted?.());
  useEffect(() => {
    if (!introAccepted) return;
    let mounted = true;
    void recordIntro().catch(() => {
      if (mounted)
        setStartupNotice("Не удалось сохранить отметку о показе интро.");
    });
    return () => {
      mounted = false;
    };
  }, [introAccepted]);
  const introVisible =
    setupPending && !!onStartupIntroAccepted && !introAccepted;
  const startupMigration = setupPending && startupMigrationOpened;
  const migrationOpen = startupMigration || manualMigration;
  const [capturedSettingsActions, setCapturedSettingsActions] = useState(
    () => getSettingsActions?.() ?? settingsActions,
  );
  const settingsOrigin = useRef({
    controller,
    generation: controller?.currentGeneration,
  });
  const [settingsSkills, setSettingsSkills] = useState(
    () => getSkillsActions?.() ?? skillsActions,
  );
  const settingsMcpFactory = React.useMemo(() => {
    const factory = getMcpActions;
    return factory
      ? () => factory(capturedSettingsActions?.workspaceRoot)
      : undefined;
  }, [getMcpActions, capturedSettingsActions]);
  const [settingsSelection, setSettingsSelection] = useState(0);
  const [settingsPage, setSettingsPage] = useState<
    "connection" | "appearance" | "permissions" | "web" | "builtin.lsp"
  >("connection");
  useEffect(() => {
    approvalResolver?.bind(setApproval, setQuestion);
    return () => approvalResolver?.bind(undefined);
  }, [approvalResolver]);
  const { view, setView, uiBinding } = useConversationBindings({
    transcript,
    editor,
    nativeRenderer,
    controller,
    commandActions,
    onUiTool,
    uiRedactor,
  });

  const openProjects = () => {
    if (!getProjectActions || approval || projects || otherOverlay) return;
    editor.current?.blur();
    setProjects(getProjectActions());
    controller?.setOverlay("projects");
    controller?.setFocus("modal");
  };
  const requestProjects = useEffectEvent(openProjects);
  useEffect(() => {
    if (view.projectPicker) requestProjects();
  }, [view.projectPicker]);
  const [focus, setFocus] = useState<"editor" | "transcript" | "sidebar">(
    "editor",
  );
  useEffect(() => {
    if (view.focus === "sidebar" && view.agentTree?.view === "agents") {
      setFocus("sidebar");
      setOverlayDismissed(false);
    }
  }, [view.focus, view.agentTree?.view]);
  const [uiOverflow, setUiOverflow] = useState(false);
  const [uiControls, setUiControls] = useState(false);
  const [uiFocus, setUiFocus] = useState<{
    key: string;
    nodeKey: string;
    instance?: string;
  }>();
  const focusBinding = `${controller?.conversationId}/${controller?.currentGeneration}`;
  const effortActions =
    effortDialog?.owner === focusBinding ? effortDialog.actions : undefined;
  const focusOwner = useRef(focusBinding);
  useEffect(() => {
    if (focusOwner.current !== focusBinding) {
      focusOwner.current = focusBinding;
      setUiFocus(undefined);
      setEffortDialog(undefined);
    }
  }, [focusBinding]);
  const extensionActive = !!view.extensionView && !approval;
  const modalOverlay = !!(
    photos ||
    queueOpen ||
    migrationOpen ||
    worktrees ||
    pickerOpen ||
    projects ||
    settingsOpen ||
    skillsOpen ||
    mcpActions ||
    effortActions ||
    modelsActions ||
    permissionsOpen ||
    updateOpen ||
    view.extensionView ||
    uiControls ||
    uiOverflow
  );
  const commandFeedbackActive =
    !!view.commandFeedback && !approval && !modalOverlay;
  const feedbackOwner = `command-feedback:${controller?.conversationId}:${controller?.currentGeneration}:${view.commandFeedback?.id}`;
  const otherOverlay = modalOverlay || !!view.commandFeedback;
  useEffect(() => {
    if (!commandFeedbackActive || !controller) return;
    controller.setOverlay("command-feedback");
    controller.setFocus("modal");
    return () => {
      if (controller.snapshot.overlay === "command-feedback") {
        controller.setOverlay();
        controller.setFocus("composer");
      }
    };
  }, [commandFeedbackActive, controller]);
  const sideActive = !!(
    controller &&
    view.sideView?.visible &&
    !approval &&
    !otherOverlay &&
    !view.agentView?.visible &&
    !view.backgroundView?.visible &&
    !view.backgroundPanel
  );
  const agentActive = !!(
    controller &&
    view.agentView?.visible &&
    !approval &&
    !otherOverlay &&
    !view.backgroundView?.visible &&
    !view.backgroundPanel
  );
  const backgroundPanelActive = !!(
    controller &&
    view.backgroundPanel &&
    !view.backgroundView?.visible &&
    !approval &&
    !otherOverlay
  );
  const backgroundActiveView = !!(
    controller &&
    view.backgroundView?.visible &&
    !approval &&
    !otherOverlay
  );
  const sidebarTab = view.agentTree?.view ?? "context";
  const sidebarFocused = !!(
    focus === "sidebar" &&
    !approval &&
    !otherOverlay &&
    !sideActive &&
    !agentActive &&
    !backgroundActiveView &&
    !backgroundPanelActive
  );
  const agentsFocused = sidebarFocused && sidebarTab === "agents";
  const sidebarOwner =
    sidebarTab === "agents"
      ? `agents:${controller?.conversationId}:${controller?.currentGeneration}`
      : `sidebar:${controller?.conversationId}:${controller?.currentGeneration}`;
  const sideOwner = `side:${controller?.conversationId}:${controller?.currentGeneration}`;
  const overlayOwner = photos
    ? "photos"
    : migrationOpen
      ? "migration"
      : queueOpen
        ? "queue"
        : "dialog";
  const browserService = uiBinding?.subscription
    .scopeFor(paneKey)
    ?.services.lookup(browserServiceToken);
  const browserId = controller?.conversationId;
  const browserPanel = browserService?.presentation(browserId);
  const browserFull = browserPanel?.visible && browserPanel.fullscreen;
  useEffect(() => {
    if (!browserService || !browserId || !browserPanel?.visible) return;
    browserService.suggestions(
      browserId,
      serverOrigins(view.backgroundTasks ?? [], browserId),
    );
  }, [browserService, browserId, browserPanel?.visible, view.backgroundTasks]);
  const inputOwner = approval
    ? question
      ? "question"
      : "approval"
    : commandFeedbackActive
      ? feedbackOwner
      : uiControls
        ? `ui-controls:${controller?.conversationId}:${controller?.currentGeneration}`
        : uiOverflow
          ? `ui-status:${controller?.conversationId}:${controller?.currentGeneration}`
          : extensionActive
            ? `extension-view:${controller?.conversationId}:${controller?.currentGeneration}`
            : otherOverlay
              ? overlayOwner
              : backgroundPanelActive
                ? `background:${controller?.conversationId}:${controller?.currentGeneration}`
                : backgroundActiveView
                  ? `background-view:${controller?.conversationId}:${controller?.currentGeneration}`
                  : agentActive
                    ? `agent-view:${controller?.conversationId}:${controller?.currentGeneration}`
                    : sideActive
                      ? sideOwner
                      : sidebarFocused
                        ? sidebarOwner
                        : uiFocus || browserFull
                          ? `ui-widget:${controller?.conversationId}:${controller?.currentGeneration}`
                          : "main";
  const cancelApprovalChild = approval?.owner?.childId
    ? () => {
        const request = approval;
        const origin = controller;
        const generation = origin?.currentGeneration;
        const controls = origin?.subagentControls;
        const id = request.owner?.childId;
        if (
          !origin ||
          !controls ||
          !id ||
          origin.snapshot.sessionId !== request.owner?.rootOwnerId
        )
          return;
        // Capture the addressed child; a later selection/tab cannot redirect Stop.
        void controls.port.cancel(id).catch(() => {
          if (origin.currentGeneration !== generation) return;
          origin.appendNotice("Не удалось остановить помощника", "error");
        });
      }
    : undefined;
  useEffect(() => {
    if (otherOverlay) controller?.hideSide();
    if (otherOverlay) controller?.hideAgent();
  }, [otherOverlay, controller]);

  const slashInput = isSlashInput(draft);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Opening the library also refreshes local skills.
  useEffect(() => {
    const abort = new AbortController();
    const origin = controller;
    const generation = origin?.currentGeneration;
    const root = view.projectPath;
    const current = () =>
      !abort.signal.aborted &&
      (generation === undefined || origin?.isCurrent(generation));
    const publish = () => {
      if (!current()) return;
      try {
        setCommandProjection(
          (root && commandActions?.current?.(root)?.projection) ||
            composeCommandProjection(
              skillsActions ? invocableSkills(skillsActions.load()) : [],
            ),
        );
      } catch {
        setCommandProjection(composeCommandProjection());
      }
    };
    publish();
    const detach = commandActions?.watchSkills?.(root, publish);
    if (root && commandActions)
      void commandActions
        .load(root, abort.signal)
        .then((snapshot) => {
          if (!current()) return;
          setCommandProjection(snapshot.projection);
          if (snapshot.error)
            origin?.showCommandFeedback(snapshot.error, "error");
        })
        .catch(() => {
          if (current())
            origin?.showCommandFeedback(
              "Не удалось загрузить команды проекта.",
              "error",
            );
        });
    return () => {
      abort.abort();
      detach?.();
    };
  }, [commandActions, skillsActions, controller, view.projectPath, skillsOpen]);

  useEffect(() => {
    if (!slashInput) return;
    const abort = new AbortController();
    void commandActions
      ?.discoverSkills?.(view.projectPath, abort.signal)
      .catch(() => {});
    return () => abort.abort();
  }, [commandActions, slashInput, view.projectPath]);
  const [expanded, setExpanded] = useState(
    controller?.presentation.expanded ?? false,
  );
  const [expandedDiffIds, setExpandedDiffIds] = useState<ReadonlySet<number>>(
    () => new Set(controller?.presentation.expandedDiffIds),
  );
  const [windowEnd, setWindowEnd] = useState<number | undefined>(
    controller?.presentation.windowEnd,
  );
  useLayoutEffect(() => {
    if (controller?.presentation.scrollTop !== undefined)
      transcript.current?.scrollTo(controller.presentation.scrollTop);
    return () => {
      if (controller) {
        controller.presentation.history = history.current;
        controller.presentation.scrollTop = transcript.current?.scrollTop;
      }
    };
  }, [controller]);
  useEffect(() => {
    if (controller) {
      controller.presentation.windowEnd = windowEnd;
      controller.presentation.expanded = expanded;
      controller.presentation.expandedDiffIds = new Set(expandedDiffIds);
    }
  }, [controller, windowEnd, expanded, expandedDiffIds]);
  const previousLocation = React.useRef({
    sessionId: view.sessionId,
    projectPath: view.projectPath,
  });
  useEffect(() => {
    const prior = previousLocation.current;
    if (
      prior.projectPath !== view.projectPath ||
      (prior.sessionId !== undefined && prior.sessionId !== view.sessionId)
    ) {
      setWindowEnd(undefined);
      setExpanded(false);
      setExpandedDiffIds(new Set());
    }
    previousLocation.current = {
      sessionId: view.sessionId,
      projectPath: view.projectPath,
    };
  }, [view.sessionId, view.projectPath]);
  const [transcriptTargetId, setTranscriptTargetId] = useState<
    string | undefined
  >();
  const fallbackActions = useRef(createActionPresentation());
  const actions = controller?.presentation.actions ?? fallbackActions.current;
  const actionRows = React.useMemo(
    () => groupToolActions(view.transcript),
    [view.transcript],
  );
  const transcriptTargets = actionTargets(
    visibleTranscriptWindow(actionRows, windowEnd).entries,
    actions,
  );
  if (view.draftImages?.length)
    transcriptTargets.unshift({ id: "draft-photos", photos: view.draftImages });
  const focusedTarget =
    focus === "transcript"
      ? transcriptTargets.find((target) => target.id === transcriptTargetId)
      : undefined;
  const focusedSideId =
    focusedTarget &&
    !focusedTarget.photos &&
    !focusedTarget.group &&
    !focusedTarget.action
      ? focusedTarget.id
      : undefined;
  const focusedActionId =
    focusedTarget && !focusedSideId && focusedTarget.id !== "draft-photos"
      ? focusedTarget.id
      : undefined;
  useLayoutEffect(() => {
    if (focus === "transcript" && focusedActionId)
      transcript.current?.scrollChildIntoView(
        focusedActionId.startsWith("action-group:")
          ? `${focusedActionId}-toggle`
          : focusedActionId,
      );
  }, [focus, focusedActionId]);
  const activateTranscriptTarget = () => {
    if (!focusedTarget) return;
    if (focusedTarget.photos)
      setPhotos({
        images:
          focusedTarget.id === "draft-photos"
            ? undefined
            : focusedTarget.photos,
        index: 0,
      });
    else if (focusedSideId) controller?.openSide(focusedSideId);
    else controller?.activateAction(focusedTarget);
  };
  useLayoutEffect(() => {
    if (
      sideActive ||
      agentActive ||
      backgroundActiveView ||
      backgroundPanelActive ||
      uiFocus ||
      commandFeedbackActive
    )
      editor.current?.blur();
    else if (!approval && !otherOverlay && focus === "editor")
      editor.current?.focus();
  }, [
    sideActive,
    agentActive,
    backgroundActiveView,
    backgroundPanelActive,
    approval,
    otherOverlay,
    focus,
    uiFocus,
    commandFeedbackActive,
  ]);
  const home = !!workspace && !workspace.activeKey;
  const tabRows = workspace?.tabs.length ? 3 : 0;
  const layout = sidebarLayout(
    width,
    view.agentTree?.temporary
      ? "show"
      : browserFull || ((home || browserPanel?.visible) && mode === "auto")
        ? "hide"
        : mode,
    overlayDismissed,
  );
  const showSidebar = layout.placement !== "hidden";
  const contextOnly = layout.placement === "fullscreen";
  const sidebarDrawer = layout.placement === "overlay";
  const pendingSidebarMode = useRef<SidebarMode | undefined>(undefined);
  useLayoutEffect(() => {
    pendingSidebarMode.current = undefined;
  });
  const notices = uiCompositionNotices(view.uiContributions ?? [], height);
  const panelHeight = Math.max(1, height - tabRows - notices.length);
  const panelWidth = layout.sidebarWidth;
  const showSidebarHints = home || !workspace;
  const chrome = sidebarChrome(panelHeight, showSidebarHints);
  const panelBodyHeight = Math.max(
    1,
    panelHeight - chrome.header - chrome.footer,
  );
  const hasExtensionPane = (view.uiContributions ?? []).some(
    (item) =>
      item.descriptor.slot === "pane" &&
      item.descriptor.placement === "sidebar" &&
      item.snapshot.render?.mode !== "hide",
  );
  const dockExtensionPane =
    browserFull ||
    (!home &&
      !contextOnly &&
      !sidebarDrawer &&
      width >= 100 &&
      layout.feedWidth -
        extensionPaneWidth(layout.feedWidth, browserPanel?.visible) >=
        42 &&
      hasExtensionPane);
  const textWidth = Math.max(
    1,
    layout.feedWidth -
      (dockExtensionPane && !browserFull
        ? extensionPaneWidth(layout.feedWidth, browserPanel?.visible)
        : 0),
  );
  const openQueue = () => {
    if (pending?.length && inputOwner === "main") setQueueOpen(true);
  };
  const composerWidth = home
    ? Math.max(1, Math.min(86, textWidth - 4))
    : Math.max(1, textWidth - 2);
  const homeHeight = panelHeight;
  const identity =
    textWidth >= 50 && homeHeight >= 10
      ? `ChiselCode ${VERSION}`
      : "ChiselCode";
  const fullHomeLogo = home && textWidth >= LOGO_WIDTH + 4 && homeHeight >= 18;
  const homeCompact = homeHeight < 12;
  const notice = homeHeight >= 12 ? updateNotice(update) : undefined;
  const homeFixedRows =
    (notice ? 1 : 0) +
    (fullHomeLogo ? LOGO_TERM_ROWS : 1) +
    (homeCompact ? 1 : 2) +
    (homeHeight >= 10 ? 1 : 0) +
    (homeHeight >= 18 ? 1 : 0) +
    4 +
    (textWidth >= 64 && homeHeight >= 28 ? 2 : 0);
  const editorLimit = Math.max(
    1,
    Math.min(6, height - tabRows - (home ? homeFixedRows : 8)),
  );
  const editorHeight = workspace
    ? Math.min(
        editorLimit,
        Math.max(
          2,
          draft
            .split("\n")
            .reduce(
              (rows, line) =>
                rows +
                Math.max(
                  1,
                  Math.ceil([...line].length / Math.max(1, composerWidth - 6)),
                ),
              0,
            ),
        ),
      )
    : Math.min(4, Math.max(2, height - 8));
  const suggestions =
    height >= 12 &&
    isSlashInput(draft) &&
    !draft.includes("\n") &&
    !draft.trim().includes(" ") &&
    !suggestionsDismissed
      ? matchingCommands(draft, commandProjection)
      : [];
  const suggestionLimit = Math.min(
    MAX_VISIBLE_SUGGESTIONS,
    Math.max(0, height - tabRows - editorHeight - (home ? homeFixedRows : 7)),
  );
  const selectedSuggestionIndex = suggestions.length
    ? suggestionIndex % suggestions.length
    : 0;
  const suggestionStart = suggestionLimit
    ? Math.floor(selectedSuggestionIndex / suggestionLimit) * suggestionLimit
    : 0;
  const visibleSuggestions = suggestions.slice(
    suggestionStart,
    suggestionStart + suggestionLimit,
  );
  const selectedSuggestion = suggestions[selectedSuggestionIndex];
  const showLogo = !workspace && height >= 22 && textWidth >= 46;
  let newestDiffId: number | undefined;
  for (let index = view.transcript.length - 1; index >= 0; index--) {
    const entry = view.transcript[index];
    if (entry?.fileDiff) {
      newestDiffId = entry.id;
      break;
    }
  }

  const toggleDiff = (id: number) => {
    transcript.current?.scrollChildIntoView(`file-diff-${id}-toggle`);
    setExpandedDiffIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const shiftWindow = (direction: "up" | "down") => {
    const total = actionRows.length;
    const current = windowEnd ?? total;
    if (direction === "up" && current > TRANSCRIPT_WINDOW)
      setWindowEnd(
        Math.max(TRANSCRIPT_WINDOW, current - TRANSCRIPT_WINDOW / 2),
      );
    if (direction === "down" && current < total) {
      const next = Math.min(total, current + TRANSCRIPT_WINDOW / 2);
      setWindowEnd(next === total ? undefined : next);
    }
  };

  const navigationShortcut = (shortcut: string) =>
    (view.uiContributions ?? []).find(
      (item) =>
        item.descriptor.slot === "menu_entry" &&
        item.descriptor.shortcut === shortcut &&
        item.snapshot.action &&
        uiBinding?.subscription.action(
          item.key,
          item.snapshot.action,
          item.snapshot.revision,
        )?.type !== "tool",
    );

  const changeMode = (next: SidebarMode) => {
    setMode(next);
    setOverlayDismissed(false);
    if (controller) controller.presentation.sidebarMode = next;
    onModeChange?.(next);
  };

  const changeAgentMode = (next: AgentMode) => {
    if (controller) controller.setAgentMode(next);
    else setView((current) => ({ ...current, agentMode: next }));
    onAgentModeChange?.(next);
  };
  const toggleAgentMode = () =>
    changeAgentMode(
      nextAgentMode(controller?.snapshot.agentMode ?? view.agentMode),
    );
  const changeApprovalMode = (next: ApprovalMode) => {
    if (next === "bypassPermissions" && !bypassAllowed) return;
    if (controller) controller.setApprovalMode(next);
    else setView((current) => ({ ...current, approvalMode: next }));
    onApprovalModeChange?.(next);
  };

  const browseHistory = (direction: -1 | 1) => {
    const input = editor.current;
    if (!input) return;
    const next = navigateEditorHistory(history.current, direction);
    if (next === history.current) return;
    history.current = next;
    applyingHistory.current = true;
    try {
      input.setText(next.value);
      input.cursorOffset = next.cursor;
    } finally {
      applyingHistory.current = false;
    }
    setDraft(next.value);
    controller?.setDraft(next.value);
  };

  const acceptSuggestion = (): boolean => {
    if (!selectedSuggestion) return false;
    const input = editor.current;
    if (!input) return false;
    const name = selectedSuggestion.name;
    const needsArgs =
      name === "/cwd" ||
      name === "/resume" ||
      selectedSuggestion.source.type !== "builtin";
    const filled = needsArgs ? `${name} ` : name;
    acceptedCompletion.current = filled;
    input.setText(filled);
    input.cursorOffset = filled.length;
    setDraft(filled);
    controller?.setDraft(filled);
    setSuggestionsDismissed(true);
    return true;
  };

  useEffect(() => {
    if (
      !approval &&
      !worktrees &&
      !pickerOpen &&
      !settingsOpen &&
      !migrationOpen &&
      !skillsOpen &&
      !mcpActions &&
      !effortActions &&
      !modelsActions &&
      !permissionsOpen &&
      !updateOpen &&
      !backgroundActiveView &&
      !backgroundPanelActive &&
      !uiFocus &&
      !uiControls &&
      !uiOverflow &&
      !extensionActive &&
      !contextOnly
    ) {
      if (focus === "editor") editor.current?.focus();
      else if (focus === "transcript") transcript.current?.focus();
      else if (sidebarTab !== "context") sidebar.current?.focus();
    }
  }, [
    approval,
    worktrees,
    pickerOpen,
    settingsOpen,
    migrationOpen,
    skillsOpen,
    mcpActions,
    modelsActions,
    effortActions,
    permissionsOpen,
    updateOpen,
    backgroundActiveView,
    backgroundPanelActive,
    contextOnly,
    sidebarTab,
    focus,
    uiFocus,
    uiControls,
    uiOverflow,
    extensionActive,
  ]);
  useEffect(() => {
    if (focus === "sidebar" && !showSidebar) {
      setFocus("editor");
      controller?.setFocus("composer");
    }
  }, [focus, showSidebar, controller]);

  const openSettings = (
    page: "connection" | "appearance" | "permissions" | "web" | "builtin.lsp",
    selection = 0,
  ) => {
    editor.current?.blur();
    setCapturedSettingsActions(getSettingsActions?.() ?? settingsActions);
    setSettingsSkills(getSkillsActions?.() ?? skillsActions);
    settingsOrigin.current = {
      controller,
      generation: controller?.currentGeneration,
    };
    setSettingsSelection(selection);
    setSettingsPage(page);
    setSettingsOpen(true);
    onSettingsVisibility?.(true);
    controller?.setOverlay("settings");
    controller?.setFocus("modal");
  };
  const handledLspMenu = useRef(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: A core request captures Settings actions exactly once.
  useEffect(() => {
    if (!view.lspMenuRequest || view.lspMenuRequest === handledLspMenu.current)
      return;
    handledLspMenu.current = view.lspMenuRequest;
    if (!settingsOpen) openSettings("builtin.lsp");
  }, [view.lspMenuRequest]);
  const closePermissions = () => {
    setPermissionsOpen(false);
    controller?.setOverlay();
    controller?.setFocus(focus === "editor" ? "composer" : focus);
  };
  const openPermissions = () => {
    if (
      approval ||
      pickerOpen ||
      settingsOpen ||
      migrationOpen ||
      skillsOpen ||
      mcpActions ||
      effortActions ||
      modelsActions ||
      updateOpen
    )
      return;
    editor.current?.blur();
    setPermissionsOpen(true);
    controller?.setOverlay("permissions");
    controller?.setFocus("modal");
  };
  const changeBypassAvailability = async (allowed: boolean) => {
    if (!onBypassAvailabilityChange)
      throw new Error("Сохранение разрешений недоступно.");
    await onBypassAvailabilityChange(allowed);
    setBypassAllowed(allowed);
    if (!allowed) {
      const targets = workspace
        ? [workspace.home, ...workspace.tabs.map((tab) => tab.controller)]
        : controller
          ? [controller]
          : [];
      for (const target of targets) {
        if (target.snapshot.approvalMode === "bypassPermissions")
          target.setApprovalMode(DEFAULT_APPROVAL_MODE);
      }
      if (!controller && view.approvalMode === "bypassPermissions")
        setView((current) => ({
          ...current,
          approvalMode: DEFAULT_APPROVAL_MODE,
        }));
    }
  };
  const openModels = () => {
    if (
      !getModelsActions ||
      approval ||
      pickerOpen ||
      settingsOpen ||
      migrationOpen ||
      skillsOpen ||
      mcpActions ||
      effortActions ||
      modelsActions ||
      permissionsOpen ||
      updateOpen
    )
      return;
    editor.current?.blur();
    setModelsActions(getModelsActions());
    controller?.setOverlay("models");
    controller?.setFocus("modal");
  };

  const openUpdate = () => {
    if (
      !updater ||
      approval ||
      pickerOpen ||
      settingsOpen ||
      migrationOpen ||
      skillsOpen ||
      mcpActions ||
      effortActions ||
      modelsActions ||
      permissionsOpen ||
      updateOpen
    )
      return;
    editor.current?.blur();
    setUpdateOpen(true);
    controller?.setOverlay("update");
    controller?.setFocus("modal");
    void updater.check();
  };

  const addPhotos = async (input: PhotoPaste, parentSignal: AbortSignal) => {
    if (
      !controller ||
      !onSubmitPhotos ||
      photoRead.current ||
      photoSubmit.current
    )
      return;
    const sources = input instanceof Uint8Array ? [input] : input;
    const previous = controller.snapshot.draftImages ?? [];
    if (previous.length + sources.length > IMAGE_LIMIT) {
      setPhotoError(`Можно прикрепить до ${IMAGE_LIMIT} фото.`);
      return;
    }
    const read = new AbortController();
    photoRead.current = read;
    const generation = controller.currentGeneration;
    const signal = AbortSignal.any([
      read.signal,
      controller.ownerSignal,
      parentSignal,
    ]);
    setPhotoPending(true);
    setPhotoError(undefined);
    const imported: ImageAttachment[] = [];
    let committed = false;
    try {
      const root = controller.snapshot.projectPath ?? process.cwd();
      let totalBytes = previous.reduce((size, item) => size + item.size, 0);
      for (const source of sources) {
        const image = await importImage(
          typeof source === "string" ? resolve(root, source) : source,
          signal,
        );
        imported.push(image);
        totalBytes += image.size;
        if (totalBytes > IMAGE_TOTAL_BYTES)
          throw new Error("Общий размер фото превышает 20 МиБ.");
      }
      if (signal.aborted || !controller.isCurrent(generation)) return;
      const existing = controller.snapshot.draftImages ?? [];
      controller.setDraftImages([...existing, ...imported]);
      committed = true;
    } catch (error) {
      if (!signal.aborted)
        setPhotoError(
          error instanceof Error
            ? error.message
            : "Не удалось прикрепить фото.",
        );
    } finally {
      if (!committed) await Promise.allSettled(imported.map(discardImage));
      photoRead.current = undefined;
      setPhotoPending(false);
    }
  };
  const removePhoto = (id: string) => {
    if (!controller) return;
    const images = controller.snapshot.draftImages ?? [];
    const removed = images.find((image) => image.id === id);
    if (!removed) return;
    const remaining = images.filter((image) => image.id !== id);
    controller.setDraftImages(remaining);
    if (!remaining.length && transcriptTargetId === "draft-photos") {
      setTranscriptTargetId(undefined);
      setFocus("editor");
      controller.setFocus("composer");
    }
    void discardImage(removed).catch(() => {});
    setPhotoError(undefined);
  };

  useClipboardComposer(
    () => {
      if (introVisible || inputOwner !== "main") return null;
      setFocus("editor");
      controller?.setFocus("composer");
      editor.current?.focus();
      return editor.current;
    },
    (target) =>
      !!onSubmitPhotos &&
      !introVisible &&
      inputOwner === "main" &&
      target === editor.current,
    addPhotos,
  );

  useOverlayInputOwner(inputOwner, (key) => {
    if (
      introVisible ||
      (inputOwner !== "main" &&
        inputOwner !== sidebarOwner &&
        !inputOwner.startsWith("ui-widget:")) ||
      !isCtrlB(key)
    )
      return;
    key.preventDefault();
    key.stopPropagation();
    if (key.repeated || key.eventType !== "press") return;

    // A terminal can deliver several presses before React commits a frame.
    const pending = pendingSidebarMode.current;
    const next = toggleSidebarMode(
      mode,
      width,
      pending === undefined ? showSidebar : pending === "show",
    );
    pendingSidebarMode.current = next;
    changeMode(next);
    if (next === "show" && width < 120) {
      setUiFocus(undefined);
      focusSidebar();
    } else if (next === "hide") {
      if (sidebarFocused || (pending === "show" && width < 120))
        backFromSidebar();
      else if (view.agentTree?.temporary)
        controller?.setAgentSidebar(sidebarTab, false);
    }
  });

  useUiKeyboard((key) => {
    if (capturedInputOwner(key) !== inputOwner || commandFeedbackActive) return;
    if (
      browserFull &&
      !approval &&
      inputOwner.startsWith("ui-widget:") &&
      key.name === "escape"
    ) {
      key.preventDefault();
      key.stopPropagation();
      setUiFocus(undefined);
      browserService?.setPresentation(browserId, { fullscreen: false });
      return;
    }
    if (inputOwner === "queue") {
      if (key.ctrl && key.name === "tab" && workspace) {
        key.preventDefault();
        key.stopPropagation();
        workspace.cycle(key.shift ? -1 : 1);
      }
      return;
    }
    if (
      (key.option || key.meta) &&
      key.name === "q" &&
      inputOwner === "main" &&
      pending?.length
    ) {
      key.preventDefault();
      key.stopPropagation();
      openQueue();
      return;
    }
    if (introVisible) {
      key.preventDefault();
      key.stopPropagation();
      if (
        (!motionEnabled || introReady.current) &&
        key.eventType === "press" &&
        !key.repeated
      ) {
        setStartupMigrationOpened(
          !!migrationActions &&
            (!initialMigration ||
              !!initialMigration.unavailable.length ||
              Object.values(initialMigration.counts).some(migrationTotal)),
        );
        setIntroAccepted(true);
      }
      return;
    }
    if (inputOwner === "migration" || inputOwner === "photos") return;
    if (effortActions && !approval && !isCtrlC(key)) return;
    if (
      inputOwner.startsWith("ui-widget:") &&
      !(
        isCtrlC(key) ||
        (key.ctrl && ["tab", "w", "g", "t", ",", "comma"].includes(key.name)) ||
        (key.ctrl && key.shift && key.name === "n") ||
        ((key.meta || key.option) &&
          ["u", "left", "right", "n"].includes(key.name)) ||
        /^f[4-9]$/.test(key.name)
      )
    )
      return;
    if (uiControls) {
      if (isCtrlC(key)) {
        key.preventDefault();
        key.stopPropagation();
      }
      return;
    }
    if (!approval && (projects || pickerOpen)) return;
    if (
      (key.option || key.meta) &&
      key.name === "u" &&
      !approval &&
      !otherOverlay &&
      !sideActive &&
      !agentActive &&
      !backgroundPanelActive &&
      !backgroundActiveView
    ) {
      key.preventDefault();
      key.stopPropagation();
      setUiControls(true);
      return;
    }
    if (question && isCtrlC(key)) return;
    if (isCtrlC(key) && !key.shift) {
      key.preventDefault();
      if (
        uiOverflow ||
        extensionActive ||
        agentActive ||
        backgroundActiveView ||
        backgroundPanelActive ||
        sidebarFocused ||
        approval?.owner?.childId
      ) {
        key.stopPropagation();
        return;
      }
      onCancel?.();
      key.stopPropagation();
      return;
    }
    // Core tab navigation captures the origin before a viewer can consume Tab/arrows.
    if (
      workspace &&
      (extensionActive ||
        uiOverflow ||
        agentActive ||
        backgroundPanelActive ||
        backgroundActiveView ||
        sidebarFocused)
    ) {
      if (key.ctrl && key.name === "tab") {
        key.preventDefault();
        key.stopPropagation();
        workspace.cycle(key.shift ? -1 : 1);
        return;
      }
      if (
        (key.option || key.meta) &&
        (key.name === "left" || key.name === "right")
      ) {
        key.preventDefault();
        key.stopPropagation();
        workspace.cycle(key.name === "left" ? -1 : 1);
        return;
      }
    }
    if (
      uiOverflow ||
      extensionActive ||
      agentActive ||
      backgroundActiveView ||
      backgroundPanelActive ||
      sideActive
    )
      return;
    if (key.name === "f8" && !approval && !otherOverlay) {
      key.preventDefault();
      key.stopPropagation();
      const tasks = navigationShortcut("/tasks");
      if (tasks?.snapshot.action)
        void uiBinding?.dispatch(
          tasks.key,
          tasks.snapshot.action,
          tasks.snapshot.revision,
        );
      return;
    }
    if (key.name === "f9" && !approval && !otherOverlay) {
      key.preventDefault();
      key.stopPropagation();
      setUiOverflow(true);
      return;
    }
    if (sidebarFocused) {
      if (
        nativeRenderer.currentFocusedRenderable?.id === "sidebar-menu-search" &&
        !key.ctrl &&
        !key.meta &&
        !key.option
      )
        return;
      if (key.ctrl && (key.name === "t" || key.name === ",")) {
        key.preventDefault();
        key.stopPropagation();
        openSettings(key.name === "t" ? "appearance" : "connection");
      } else if (key.ctrl && key.name === "n" && key.shift && workspace) {
        key.preventDefault();
        key.stopPropagation();
        workspace.newDraft();
      }
      return;
    }
    if (key.name === "f6" && !approval && !otherOverlay) {
      key.preventDefault();
      controller?.openSide();
      return;
    }
    if (key.name === "f7" && !approval && !otherOverlay && controller) {
      key.preventDefault();
      controller.setAgentSidebar("agents", true);
      setOverlayDismissed(false);
      setFocus("sidebar");
      controller.setFocus("sidebar");
      return;
    }
    // A pending approval belongs to its tab; users can visit another tab first.
    if (
      !approval &&
      (worktrees ||
        pickerOpen ||
        settingsOpen ||
        migrationOpen ||
        skillsOpen ||
        mcpActions ||
        effortActions ||
        modelsActions ||
        permissionsOpen ||
        updateOpen)
    )
      return;
    if (
      workspace &&
      (key.option || key.meta) &&
      (key.name === "left" || key.name === "right" || key.name === "n")
    ) {
      key.preventDefault();
      if (key.name === "n") workspace.newDraft();
      else workspace.cycle(key.name === "left" ? -1 : 1);
      return;
    }
    if (workspace && key.ctrl) {
      if (key.name === "tab") {
        key.preventDefault();
        workspace.cycle(key.shift ? -1 : 1);
        return;
      }
      if (key.name === "w") {
        key.preventDefault();
        workspace.close();
        return;
      }
      if (key.name === "g") {
        key.preventDefault();
        workspace.select();
        return;
      }
      if (key.name === "n" && key.shift) {
        key.preventDefault();
        workspace.newDraft();
        return;
      }
    }
    if (question) return;
    if (approval && "tool" in approval) {
      if (key.ctrl || key.meta || key.option) return;
      const answer = key.name.toLowerCase();
      if (answer === "s" && cancelApprovalChild) {
        key.preventDefault();
        key.stopPropagation();
        cancelApprovalChild();
        return;
      }
      if (approval.network && (answer === "a" || answer === "ф"))
        approvalResolver?.resolve("approved_session", approval);
      if (answer === "y" || answer === "н")
        approvalResolver?.resolve("approved", approval);
      if (answer === "n" || answer === "т" || answer === "escape")
        approvalResolver?.resolve("denied", approval);
      return;
    }
    if (
      pickerOpen ||
      projects ||
      settingsOpen ||
      migrationOpen ||
      skillsOpen ||
      mcpActions ||
      effortActions ||
      modelsActions ||
      permissionsOpen ||
      updateOpen ||
      extensionActive ||
      uiOverflow
    )
      return;
    if (
      key.name === "f4" &&
      !key.ctrl &&
      !key.shift &&
      !key.meta &&
      !key.option &&
      focus === "editor" &&
      !contextOnly
    ) {
      key.preventDefault();
      changeApprovalMode(
        nextApprovalMode(
          controller?.snapshot.approvalMode ?? view.approvalMode,
          bypassAllowed,
        ),
      );
      return;
    }
    if (
      key.name === "tab" &&
      key.shift &&
      !key.ctrl &&
      !key.meta &&
      !key.option &&
      focus === "editor" &&
      !contextOnly
    ) {
      key.preventDefault();
      toggleAgentMode();
      return;
    }
    if (skillsActions && key.ctrl && key.name === "s") {
      key.preventDefault();
      submit("/skills");
      return;
    }
    if (
      key.ctrl &&
      (key.name === "t" || key.name === "," || key.name === "comma")
    ) {
      key.preventDefault();
      openSettings(key.name === "t" ? "appearance" : "connection");
      return;
    }
    if (suggestions.length > 0 && focus === "editor" && !contextOnly) {
      if (key.name === "escape") {
        key.preventDefault();
        setSuggestionsDismissed(true);
        return;
      }
      if (key.name === "up" || key.name === "down") {
        key.preventDefault();
        setSuggestionIndex(
          (current) =>
            (current + (key.name === "up" ? -1 : 1) + suggestions.length) %
            suggestions.length,
        );
        return;
      }
      if (key.name === "tab") {
        key.preventDefault();
        acceptSuggestion();
        return;
      }
    }
    if (
      focusedTarget &&
      (key.name === "return" || key.name === "enter" || key.name === "space")
    ) {
      key.preventDefault();
      key.stopPropagation();
      activateTranscriptTarget();
      return;
    }
    if (focusedTarget && ["up", "down"].includes(key.name)) {
      key.preventDefault();
      key.stopPropagation();
      const index = transcriptTargets.findIndex(
        (target) => target.id === focusedTarget.id,
      );
      setTranscriptTargetId(
        transcriptTargets[
          (index + (key.name === "up" ? -1 : 1) + transcriptTargets.length) %
            transcriptTargets.length
        ]?.id,
      );
      return;
    }
    if (key.name === "escape") {
      if (contextOnly || sidebarDrawer) setOverlayDismissed(true);
      else if (expanded || expandedDiffIds.size) {
        setExpanded(false);
        setExpandedDiffIds(new Set());
      } else if (focus !== "editor") {
        setFocus("editor");
        controller?.setFocus("composer");
      } else if (workspace && !home) workspace.select();
      return;
    }
    if (key.name === "tab" && !contextOnly) {
      key.preventDefault();
      if (focus === "transcript" && transcriptTargetId !== undefined) {
        const current = transcriptTargets.findIndex(
          (target) => target.id === transcriptTargetId,
        );
        const index = current + (key.shift ? -1 : 1);
        if (index >= 0 && index < transcriptTargets.length)
          setTranscriptTargetId(transcriptTargets[index]?.id);
        else {
          setTranscriptTargetId(undefined);
          if (index < 0) {
            setFocus("editor");
            controller?.setFocus("composer");
          } else {
            setFocus(showSidebar ? "sidebar" : "editor");
            controller?.setFocus(showSidebar ? "sidebar" : "composer");
          }
        }
        return;
      }
      setTranscriptTargetId(
        focus === "editor" ? transcriptTargets[0]?.id : undefined,
      );
      const next =
        focus === "editor"
          ? home && view.transcript.length === 0 && !transcriptTargets.length
            ? showSidebar
              ? "sidebar"
              : "editor"
            : "transcript"
          : focus === "transcript" && showSidebar
            ? "sidebar"
            : "editor";
      setFocus(next);
      controller?.setFocus(next === "editor" ? "composer" : next);
      return;
    }
    if (key.ctrl && key.name === "d") {
      key.preventDefault();
      if (classic || !controller) setExpanded((value) => !value);
      else if (newestDiffId !== undefined) toggleDiff(newestDiffId);
      return;
    }
    if (focus === "editor" && !contextOnly && key.ctrl && key.name === "p") {
      key.preventDefault();
      browseHistory(-1);
      return;
    }
    if (focus === "editor" && !contextOnly && key.ctrl && key.name === "n") {
      key.preventDefault();
      browseHistory(1);
      return;
    }
    if (
      focus === "editor" &&
      !contextOnly &&
      key.name === "up" &&
      editor.current?.logicalCursor.row === 0
    ) {
      key.preventDefault();
      browseHistory(-1);
      return;
    }
    if (
      focus === "editor" &&
      !contextOnly &&
      key.name === "down" &&
      editor.current?.logicalCursor.row ===
        (editor.current?.plainText.split("\n").length ?? 1) - 1
    ) {
      key.preventDefault();
      browseHistory(1);
      return;
    }
    if (key.name === "pageup") shiftWindow("up");
    if (key.name === "pagedown") shiftWindow("down");
    if (key.name === "end") {
      setWindowEnd(undefined);
      transcript.current?.scrollTo(Number.MAX_SAFE_INTEGER);
    }
  });

  const closeWorktrees = () => {
    setWorktrees(undefined);
    controller?.setOverlay();
    controller?.setFocus("composer");
    editor.current?.focus();
  };
  const openWorktrees = () => {
    if (!view.projectPath && getProjectActions) {
      openProjects();
      return;
    }
    if (!getWorktreeActions || approval || otherOverlay) return;
    try {
      setWorktrees(getWorktreeActions());
      editor.current?.blur();
      controller?.setOverlay("worktrees");
      controller?.setFocus("modal");
    } catch (error) {
      controller?.append(String(error), "error");
    }
  };
  const submit = (command?: string) => {
    if (
      approval ||
      queueOpen ||
      skillsOpen ||
      mcpActions ||
      settingsOpen ||
      migrationOpen ||
      pickerOpen ||
      projects ||
      worktrees ||
      effortActions ||
      modelsActions ||
      permissionsOpen ||
      updateOpen ||
      view.commandFeedback
    )
      return;
    const value = command ?? editor.current?.plainText.trim() ?? "";
    const images =
      !command && !isSlashInput(value)
        ? controller?.snapshot.draftImages
        : undefined;
    if (!value && !images?.length) return;
    if (!command && (photoRead.current || photoSubmit.current)) return;
    if (value === "/exit") return onExit();
    if (!command && selectedSuggestion && value !== selectedSuggestion.name) {
      acceptSuggestion();
      return;
    }
    history.current = addEditorHistory(history.current, value);
    if (controller) controller.presentation.history = history.current;
    if (value === "/cwd") {
      if (getProjectActions) {
        if (!command) {
          controller?.setDraft("");
          editor.current?.setText("");
          setDraft("");
        }
        openProjects();
      } else {
        editor.current?.setText("/cwd ");
        if (editor.current) editor.current.cursorOffset = 5;
        setDraft("/cwd ");
        controller?.setDraft("/cwd ");
      }
      return;
    }
    if (
      !view.projectPath &&
      getProjectActions &&
      !/^\/(settings|model|effort|skills|update|resume|import|clear|cwd|permissions|plan|build|mcp|compact)(\s|$)/.test(
        value,
      )
    ) {
      controller?.setDraft(editor.current?.plainText ?? draft);
      controller?.requestProjectPicker("Выберите папку для этой задачи");
      return;
    }
    const clearInput = () => {
      if (command) return;
      controller?.setDraft("");
      editor.current?.setText("");
      setDraft("");
    };
    if (migrationActions && value === "/import") {
      clearInput();
      editor.current?.blur();
      setManualMigration(true);
      controller?.setOverlay("migration");
      controller?.setFocus("modal");
      return;
    }
    if (value === "/worktree" && getWorktreeActions && view.projectPath) {
      clearInput();
      openWorktrees();
      return;
    }
    // Renderer owns core UI commands only. Extension callbacks belong to application dispatch.
    const resolved = parseSlashCommand(value, commandProjection);
    const parsed =
      commandProjection.commands.find(
        (command) => command.name === resolved?.name,
      )?.source.type === "builtin"
        ? resolved
        : undefined;
    if (parsed?.name === "/permissions") {
      const requested = parsed.args;
      clearInput();
      if (!requested) return openPermissions();
      if (APPROVAL_MODE_INPUTS.includes(requested as ApprovalModeInput)) {
        try {
          changeApprovalMode(
            resolveApprovalMode({
              approvalMode: requested as ApprovalModeInput,
              allowBypassPermissions: bypassAllowed,
            }),
          );
        } catch (error) {
          controller?.append(
            error instanceof Error ? error.message : String(error),
            "warn",
          );
        }
      } else {
        controller?.append(
          "/permissions открывает выбор. Режимы: default, acceptEdits, dontAsk, bypassPermissions. Bypass включается в Settings / Разрешения. F4 переключает следующий запрос.",
          "warn",
        );
      }
      return;
    }
    if (parsed && ["/plan", "/build"].includes(parsed.name)) {
      if (!parsed.args) {
        changeAgentMode(parsed.name.slice(1) as AgentMode);
      } else {
        controller?.append(
          "Режим: /plan или /build. Shift+Tab переключает режим следующего запроса.",
          "warn",
        );
      }
      clearInput();
      return;
    }
    if (sessionPicker && value === "/resume") {
      pickerOrigin.current = controller;
      setPickerOpen(true);
      controller?.setOverlay("sessions");
      controller?.setFocus("modal");
      clearInput();
      return;
    }
    const registeredNavigation = value.startsWith("/")
      ? navigationShortcut(value)
      : undefined;
    if (registeredNavigation?.snapshot.action) {
      clearInput();
      void uiBinding?.dispatch(
        registeredNavigation.key,
        registeredNavigation.snapshot.action,
        registeredNavigation.snapshot.revision,
      );
      return;
    }
    const slash = splitSlashCommand(value);
    if (getEffortActions && slash?.name === "/effort") {
      const actions = getEffortActions();
      if (slash.args) {
        clearInput();
        void actions
          .select(slash.args)
          .then((level) =>
            controller?.appendNotice(`Глубина рассуждений: ${level}`, "info"),
          )
          .catch((error) => controller?.appendNotice(String(error), "warn"));
      } else {
        editor.current?.blur();
        setEffortDialog({ actions, owner: focusBinding, clear: clearInput });
        controller?.setOverlay("effort");
        controller?.setFocus("modal");
      }
      return;
    }
    if (getModelsActions && value === "/model") {
      openModels();
      clearInput();
      return;
    }
    if (updater && value === "/update") {
      clearInput();
      openUpdate();
      return;
    }
    if ((settingsActions || getSettingsActions) && value === "/settings") {
      openSettings("connection");
      clearInput();
      return;
    }
    if (skillsActions && value === "/skills") {
      editor.current?.blur();
      setSkillsOpen(true);
      controller?.setOverlay("skills");
      controller?.setFocus("modal");
      clearInput();
      return;
    }
    if (getMcpActions && value === "/mcp") {
      editor.current?.blur();
      setMcpActions(getMcpActions());
      controller?.setOverlay("mcp");
      controller?.setFocus("modal");
      clearInput();
      return;
    }
    if (images?.length && controller && onSubmitPhotos) {
      const revision = controller.currentDraftRevision;
      const generation = controller.currentGeneration;
      photoSubmit.current = true;
      setPhotoError(undefined);
      let accepted = false;
      void onSubmitPhotos(value, controller, images, () => {
        if (
          !controller.isCurrent(generation) ||
          controller.currentDraftRevision !== revision
        )
          return false;
        controller.setDraftImages([]);
        accepted = true;
        photoSubmit.current = false;
        clearInput();
        return true;
      })
        .catch((error) => {
          if (controller.isCurrent(generation))
            setPhotoError(
              error instanceof Error
                ? error.message
                : "Не удалось отправить фото.",
            );
        })
        .finally(() => {
          if (!accepted) photoSubmit.current = false;
        });
      return;
    }
    if (onSubmit)
      void onSubmit(value).catch((error) =>
        controller?.append(String(error), "error"),
      );
    else {
      controller?.append(`> ${value}`, "user");
      setLines((current) => [
        ...current,
        { id: nextId.current++, text: `> ${value}` },
      ]);
    }
    clearInput();
  };

  const migrationDialog =
    migrationOpen && migrationActions ? (
      <OpenTuiMigration
        actions={migrationActions}
        initialInventory={startupMigration ? initialMigration : undefined}
        width={width}
        height={height}
        palette={palette}
        onboarding={startupMigration}
        active={!approval}
        onClose={() => {
          if (startupMigration) {
            setStartupMigrationOpened(false);
            return;
          }
          setManualMigration(false);
          controller?.setOverlay();
          controller?.setFocus("composer");
          setFocus("editor");
        }}
      />
    ) : undefined;
  const settingsDialog = settingsOpen ? (
    <OpenTuiSettings
      actions={capturedSettingsActions}
      active={!introVisible && !approval && !mcpActions && !skillsOpen}
      shown={!introVisible}
      onboarding={onboarding && setupPending}
      handoff={!!onStartupIntroAccepted && onboarding && setupPending}
      startupNotice={startupNotice}
      getMcpActions={settingsMcpFactory}
      skillsActions={settingsSkills}
      onChooseSkill={(skill) =>
        prepareSettingsSkill(() =>
          skillCommandDraft(skill.name, draft, settingsSkills?.load() ?? []),
        )
      }
      onCreateSkill={
        settingsSkills
          ? () =>
              prepareSettingsSkill(() =>
                skillCommandDraft(
                  "skill-creator",
                  draft,
                  settingsSkills.load(),
                ),
              )
          : undefined
      }
      onEditSkill={
        settingsSkills?.editSource
          ? (skill) =>
              prepareSettingsSkill(() =>
                skillEditDraft(
                  skill.name,
                  settingsSkills.editSource?.(skill.name) ?? "",
                  draft,
                ),
              )
          : undefined
      }
      width={width}
      height={height}
      palette={palette}
      initialSelection={settingsSelection}
      initialPage={settingsPage}
      onChooseProject={
        getProjectActions ? () => controller?.requestProjectPicker() : undefined
      }
      theme={initialTheme}
      themeCatalog={themeCatalog}
      setup={setupPending}
      onThemePreview={(next) => {
        setTheme(next);
        onThemePreview?.(next);
      }}
      onThemeChange={onThemeChange}
      allowBypassPermissions={bypassAllowed}
      onBypassAvailabilityChange={
        onBypassAvailabilityChange ? changeBypassAvailability : undefined
      }
      onClose={(outcome) => {
        if (setupPending && outcome === "saved") {
          onSetupComplete?.();
          setHomeReveal(true);
          setFocus("editor");
        }
        onInitialSettingsComplete?.();
        setSetupPending(false);
        setSettingsOpen(false);
        onSettingsVisibility?.(false);
        controller?.setOverlay();
        controller?.setFocus(
          setupPending || focus === "editor" ? "composer" : focus,
        );
      }}
    />
  ) : undefined;
  const closeSkills = () => {
    setSkillsOpen(false);
    controller?.setOverlay();
    controller?.setFocus(focus === "editor" ? "composer" : focus);
  };
  const prepareSkill = (value: string) => {
    acceptedCompletion.current = value;
    editor.current?.setText(value);
    if (editor.current) editor.current.cursorOffset = value.length;
    setDraft(value);
    controller?.setDraft(value);
    setSuggestionsDismissed(true);
    closeSkills();
    setFocus("editor");
    controller?.setFocus("composer");
  };

  const prepareSettingsSkill = (createDraft: () => string) => {
    const origin = settingsOrigin.current;
    if (
      origin.controller !== controller ||
      (origin.controller && !origin.controller.isCurrent(origin.generation!))
    ) {
      controller?.append(
        "Беседа изменилась. Откройте навыки заново для текущей беседы.",
        "error",
      );
      return;
    }
    try {
      prepareSkill(createDraft());
    } catch (cause) {
      controller?.append(terminalSafeText(String(cause)), "error");
    }
  };

  const loadAgent = (id: string, section: "history" | "changes") => {
    const origin = controller;
    const generation = origin?.currentGeneration;
    const controls = origin?.subagentControls;
    if (!origin || generation === undefined) return;
    if (!controls) {
      origin.setAgentView({ loading: true, notice: undefined });
      return;
    }
    const request = ++agentLoad.current;
    origin.setAgentView({ loading: true, notice: undefined });
    void controls.inspect(id, section).then(
      (result) => {
        if (
          origin.isCurrent(generation) &&
          origin.snapshot.agentView?.id === id &&
          origin.snapshot.agentView.section === section &&
          request === agentLoad.current
        )
          origin.setAgentView({
            loading: false,
            history: result.text,
            diffs: result.diffs,
          });
      },
      (error) => {
        if (
          origin.isCurrent(generation) &&
          origin.snapshot.agentView?.id === id &&
          request === agentLoad.current
        )
          origin.setAgentView({
            loading: false,
            notice:
              error instanceof Error
                ? error.message
                : "Не удалось открыть результат.",
          });
      },
    );
  };
  const stopAgent = (id: string) => {
    const origin = controller;
    const generation = origin?.currentGeneration;
    const port = origin?.subagentControls?.port;
    if (!origin || !port || generation === undefined) return;
    void port.cancel(id).catch((error) => {
      if (origin.isCurrent(generation) && origin.snapshot.agentView?.id === id)
        origin.setAgentView({
          notice:
            error instanceof Error
              ? error.message
              : "Не удалось остановить помощника.",
        });
    });
  };
  const openAgent = (id: string) => {
    if (approvalResolver?.openQuestion(id)) return;
    controller?.openAgent(id);
    loadAgent(id, "history");
  };
  // A saved conversation becomes visible before its core owner binding finishes loading.
  // biome-ignore lint/correctness/useExhaustiveDependencies: Retry only when the verified core port arrives, not on streaming/view updates.
  useEffect(() => {
    const active = controller?.snapshot.agentView;
    if (
      controller?.subagentControls &&
      active?.visible &&
      !active.history &&
      active.section !== "result"
    )
      loadAgent(active.id, active.section ?? "history");
  }, [
    controller,
    controller?.subagentControls,
    view.agentView?.id,
    view.agentView?.visible,
  ]);
  const statuses = (view.uiContributions ?? []).filter(
    (item) => item.descriptor.slot === "status",
  );
  if (setupPending && settingsOpen)
    return (
      <box width={width} height={height} backgroundColor={palette.bg}>
        {introVisible && (
          <StartupIntro
            width={width}
            height={height}
            palette={palette}
            onReady={() => {
              introReady.current = true;
            }}
          />
        )}
        {migrationDialog ?? settingsDialog}
        {uiOverflow && !approval && (
          <OpenTuiStatusOverflow
            items={statuses}
            width={width}
            height={height}
            palette={palette}
            owner={`ui-status:${controller?.conversationId}:${controller?.currentGeneration}`}
            onClose={() => setUiOverflow(false)}
            onOpen={(item) => {
              setUiOverflow(false);
              if (item.snapshot.action)
                void uiBinding?.dispatch(
                  item.key,
                  item.snapshot.action,
                  item.snapshot.revision,
                );
              else uiBinding?.refresh();
            }}
          />
        )}
        {extensionActive && controller && (
          <OpenTuiExtensionDetails
            controller={controller}
            width={width}
            height={height}
            palette={palette}
          />
        )}
      </box>
    );
  const backFromSidebar = () => {
    controller?.setAgentSidebar(sidebarTab, false);
    setOverlayDismissed(true);
    setFocus("editor");
    controller?.setFocus("composer");
  };
  const focusSidebar = () => {
    editor.current?.blur();
    setFocus("sidebar");
    controller?.setFocus("sidebar");
  };
  const selectSidebar = (tab: SidebarTab) => {
    if (controller)
      controller.setAgentSidebar(tab, view.agentTree?.temporary ?? false);
    else
      setView((current) => ({
        ...current,
        agentTree: {
          view: tab,
          manual: true,
          collapsed: false,
          temporary: false,
        },
      }));
  };
  const menuActions: SidebarMenuAction[] = [
    ...(!view.projectPath && (getSettingsActions || settingsActions?.lsp)
      ? [
          {
            id: "lsp",
            label: "Анализ кода · LSP",
            detail: "Общие настройки и выбор проекта",
            shortcut: "",
            group: "ПРОЕКТ",
            run: () => openSettings("builtin.lsp"),
          },
        ]
      : []),
    {
      id: "services",
      label: "Состояние сервисов",
      detail: "Анализ кода, фоновые задачи и расширения",
      shortcut: "F9",
      group: "ПРОЕКТ",
      run: () => setUiOverflow(true),
    },
    ...(sessionPicker
      ? [
          {
            id: "sessions",
            label: "История бесед",
            detail: "Открыть сохранённую сессию",
            shortcut: "/resume",
            group: "БЕСЕДА",
            run: () => submit("/resume"),
          },
        ]
      : []),
    ...(getModelsActions
      ? [
          {
            id: "models",
            label: "Модель",
            detail: "Провайдер и модель для задачи",
            shortcut: "/model",
            group: "БЕСЕДА",
            run: openModels,
          },
        ]
      : []),
    ...(getWorktreeActions
      ? [
          {
            id: "worktrees",
            label: "Рабочие копии",
            detail: "Создать, открыть, перенести результат и закрыть",
            shortcut: "/worktree",
            group: "ПРОЕКТ",
            run: openWorktrees,
          },
        ]
      : []),
    {
      id: "project",
      label: "Обзор проекта",
      detail: "Контекст, ветка и изменения Git",
      shortcut: "2",
      group: "ПРОЕКТ",
      run: () => selectSidebar("context"),
    },
    {
      id: "appearance",
      label: "Внешний вид",
      detail: "Тема и оформление терминала",
      shortcut: "Ctrl+T",
      group: "НАСТРОЙКИ",
      run: () => openSettings("appearance"),
    },
    {
      id: "permissions",
      label: "Разрешения",
      detail: "Режим доступа к инструментам",
      shortcut: "/permissions",
      group: "НАСТРОЙКИ",
      run: openPermissions,
    },
    ...(settingsActions || getSettingsActions
      ? [
          {
            id: "connection",
            label: "Подключение",
            detail: "Профили, ключи и провайдеры",
            shortcut: "/settings",
            group: "НАСТРОЙКИ",
            run: () => openSettings("connection"),
          },
        ]
      : []),
    ...(skillsActions
      ? [
          {
            id: "skills",
            label: "Навыки",
            detail: "Инструкции и команды навыков",
            shortcut: "/skills",
            group: "РАСШИРЕНИЯ",
            run: () => submit("/skills"),
          },
        ]
      : []),
    ...(getMcpActions
      ? [
          {
            id: "mcp",
            label: "MCP-серверы",
            detail: "Подключённые инструменты",
            shortcut: "/mcp",
            group: "РАСШИРЕНИЯ",
            run: () => submit("/mcp"),
          },
        ]
      : []),
  ];
  for (const item of view.uiContributions ?? []) {
    if (item.descriptor.slot !== "menu_entry") continue;
    menuActions.push({
      id: item.key,
      label: item.descriptor.title,
      detail:
        item.snapshot.state === "unavailable"
          ? "Данные недоступны · повторите получение"
          : (item.snapshot.detail ??
            item.descriptor.description ??
            "Данные недоступны"),
      shortcut: item.descriptor.shortcut ?? "",
      group: {
        conversation: "БЕСЕДА",
        project: "ПРОЕКТ",
        extensions: "РАСШИРЕНИЯ",
      }[item.descriptor.group ?? "extensions"],
      run: () => {
        if (item.snapshot.action)
          void uiBinding?.dispatch(
            item.key,
            item.snapshot.action,
            item.snapshot.revision,
          );
        else uiBinding?.refresh();
      },
    });
  }
  const groupOrder = ["БЕСЕДА", "ПРОЕКТ", "НАСТРОЙКИ", "РАСШИРЕНИЯ"];
  menuActions.sort(
    (a, b) => groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group),
  );
  const activeChildren = (view.children ?? []).filter((child) =>
    subagentActive(child.status),
  ).length;
  const composer = (
    <OpenTuiComposer
      width={width}
      dockExtensionPane={dockExtensionPane}
      visibleSuggestions={visibleSuggestions}
      suggestionStart={suggestionStart}
      selectedSuggestionIndex={selectedSuggestionIndex}
      palette={palette}
      composerWidth={composerWidth}
      home={home}
      reveal={home && homeReveal}
      height={height}
      promptFocused={
        !commandFeedbackActive &&
        !photos &&
        !pickerOpen &&
        focus === "editor" &&
        !skillsOpen &&
        !mcpActions &&
        !settingsOpen &&
        !effortActions &&
        !modelsActions &&
        !permissionsOpen &&
        !updateOpen &&
        !approval &&
        !sideActive &&
        !agentActive &&
        !backgroundPanelActive &&
        !backgroundActiveView &&
        !browserFull &&
        !uiFocus
      }
      editorFocused={
        !commandFeedbackActive &&
        !photos &&
        !pickerOpen &&
        focus === "editor" &&
        !skillsOpen &&
        !mcpActions &&
        !settingsOpen &&
        !effortActions &&
        !modelsActions &&
        !permissionsOpen &&
        !updateOpen &&
        !approval &&
        !sideActive &&
        !agentActive &&
        !backgroundPanelActive &&
        !backgroundActiveView &&
        !extensionActive &&
        !uiOverflow &&
        !uiControls &&
        !browserFull &&
        !uiFocus
      }
      draft={draft}
      acceptsPhotos={!!onSubmitPhotos}
      photoControls={
        onSubmitPhotos && (
          <DraftPhotos
            images={view.draftImages ?? []}
            width={composerWidth}
            height={height}
            palette={palette}
            pending={photoPending}
            focused={focusedTarget?.id === "draft-photos"}
            error={photos ? undefined : photoError}
            onOpen={(index) => setPhotos({ index })}
            onRemove={removePhoto}
          />
        )
      }
      view={view}
      onToggleMode={() => {
        if (!sideActive && !agentActive && !approval && !otherOverlay)
          toggleAgentMode();
      }}
      openPermissions={openPermissions}
      onModelSelect={getModelsActions ? openModels : undefined}
      submit={submit}
      editor={bindEditor}
      editorHeight={editorHeight}
      conversationId={controller?.conversationId}
      onEditorFocus={() => {
        if (!approval && !otherOverlay) {
          setFocus("editor");
          controller?.setFocus("composer");
          setUiFocus(undefined);
        }
      }}
      onDraftChange={() => {
        const next = editor.current?.plainText ?? "";
        if (
          applyingHistory.current ||
          (history.current.historyIndex >= 0 && next === history.current.value)
        )
          return;
        if (next !== acceptedCompletion.current) {
          setSuggestionIndex(0);
          setSuggestionsDismissed(false);
        }
        acceptedCompletion.current = undefined;
        history.current = {
          ...history.current,
          value: next,
          cursor: editor.current?.cursorOffset ?? next.length,
          historyIndex: -1,
          historyDraft: "",
        };
        setDraft(next);
        controller?.setDraft(next);
      }}
      defaultModel={getDefaultModel?.()}
      approvalPending={!!approval}
      queueSummary={
        pending?.length ? (
          <QueueSummary
            items={pending}
            palette={palette}
            width={composerWidth}
            onOpen={openQueue}
          />
        ) : undefined
      }
    />
  );

  if (
    !view.projectPath &&
    (width < 28 || height < 10) &&
    !approval &&
    !otherOverlay
  )
    return (
      <box
        id="compact-terminal"
        width={width}
        height={height}
        flexDirection="column"
        backgroundColor={palette.bg}
        paddingLeft={1}
      >
        <text fg={palette.accent} height={1}>
          ChiselCode
        </text>
        <text fg={palette.text} height={1}>
          Увеличьте терминал
        </text>
        <text fg={palette.muted} height={1}>
          {width}×{height} · минимум 40×12
        </text>
        <text fg={palette.muted} height={1}>
          Текст в черновике
        </text>
      </box>
    );
  return (
    <UiCompositionProvider
      value={{
        binding: `${controller?.conversationId}/${controller?.currentGeneration}`,
        drafts: controller?.uiFormDrafts,
        paneState: controller?.uiCollapsedPanes,
        browser:
          browserService && browserId
            ? {
                service: browserService,
                id: browserId,
                build: view.agentMode === "build",
                full: !!browserFull,
              }
            : undefined,
        items: view.uiContributions ?? [],
        feedback: view.extensionFeedback,
        palette,
        interactive:
          inputOwner === "main" || inputOwner.startsWith("ui-widget:"),
        focus: uiFocus,
        setFocus: setUiFocus,
        owner: inputOwner,
        event: (key, nodeKey, event, revision, presentation) => {
          void uiBinding?.event(key, nodeKey, event, revision, presentation);
        },
        dispatch: (key, use, revision, presentation) => {
          void uiBinding?.dispatch(key, use, revision, false, presentation);
        },
      }}
    >
      <UiCompositionFocusGuard />
      <box
        width={width}
        height={height}
        flexDirection="column"
        backgroundColor={palette.bg}
      >
        <UiSurface name="App" preserveNative>
          {workspace && (
            <UiSurface name="WorkspaceTabs">
              <SessionTabs
                workspace={workspace}
                width={width}
                palette={palette}
              />
            </UiSurface>
          )}
          <UiSurface name="Main" preserveNative>
            <box width={width} height={panelHeight} flexDirection="row">
              {!contextOnly &&
                (home ? (
                  <UiSurface name="Home" preserveNative>
                    <OpenTuiHome
                      projectPath={view.projectPath}
                      width={textWidth}
                      height={panelHeight}
                      palette={palette}
                      theme={theme}
                      objectColors={backdropColors?.[theme]}
                      paused={!!approval || otherOverlay || sidebarDrawer}
                      updateNotice={notice}
                      onUpdate={openUpdate}
                      onSettings={() => openSettings("connection")}
                      onModels={getModelsActions ? openModels : undefined}
                      onSessions={
                        sessionPicker ? () => submit("/resume") : undefined
                      }
                      onProjects={getProjectActions ? openProjects : undefined}
                    >
                      {composer}
                    </OpenTuiHome>
                  </UiSurface>
                ) : (
                  <box
                    width={textWidth}
                    height={panelHeight}
                    flexDirection="column"
                    paddingLeft={1}
                    paddingRight={1}
                  >
                    {workspace && height >= 16 && <UiSurface name="Header" />}
                    {!workspace && (
                      <UiSurface name="Header">
                        {showLogo &&
                          COMPACT_LOGO.map((row) => (
                            <text
                              key={row}
                              fg={palette.accent}
                              height={1}
                              flexShrink={0}
                            >
                              {row}
                            </text>
                          ))}
                        <text fg={palette.accent} height={1} flexShrink={0}>
                          {onSubmit
                            ? `[i] ${showLogo ? "" : "ChiselCode  |  "}${terminalLine(view.sessionTitle ?? "новый сеанс", Math.max(12, textWidth - 32))}  |  ${palette.label}`
                            : `[i] ChiselCode | probe | ${width}x${height} | ${palette.label}`}
                        </text>
                        <box
                          width="100%"
                          height={1}
                          flexShrink={0}
                          flexDirection="row"
                          justifyContent="space-between"
                        >
                          <text fg={palette.muted}>
                            {terminalSafeText(
                              view.projectPath ?? "Проект не выбран",
                              Math.max(8, textWidth - 23),
                            )}
                          </text>
                          {/* biome-ignore lint/a11y/noStaticElementInteractions: Ctrl+comma also opens settings. */}
                          <box
                            backgroundColor={palette.raised}
                            paddingLeft={1}
                            paddingRight={1}
                            onMouseUp={(event) => {
                              if (event.button !== 0) return;
                              openSettings("connection");
                            }}
                          >
                            <text fg={palette.accent}>Настройки Ctrl+,</text>
                          </box>
                        </box>
                      </UiSurface>
                    )}
                    {height >= 12 && (
                      <UiSurface
                        name="Transcript"
                        preserveNative={view.transcript.some(
                          (entry) =>
                            entry.tone === "error" ||
                            entry.tone === "warn" ||
                            (entry.toolAction &&
                              [
                                "failed",
                                "denied",
                                "cancelled",
                                "interrupted",
                              ].includes(entry.toolAction.state)),
                        )}
                      >
                        <TerminalScrollbox
                          ref={transcript}
                          flexGrow={1}
                          minHeight={0}
                          stickyScroll={
                            !home &&
                            expandedDiffIds.size === 0 &&
                            !expanded &&
                            actions.expanded.size === 0
                          }
                          stickyStart={home ? "top" : "bottom"}
                          viewportCulling
                          onMouseScroll={(event) => {
                            const box = transcript.current;
                            if (!box) return;
                            if (
                              event.scroll?.direction === "up" &&
                              box.scrollTop <= 0
                            )
                              shiftWindow("up");
                            if (
                              event.scroll?.direction === "down" &&
                              box.scrollTop >=
                                box.scrollHeight - box.viewport.height
                            )
                              shiftWindow("down");
                          }}
                        >
                          {controller ? (
                            <OpenTuiTranscript
                              photoViewport={transcript}
                              focusedPhotoId={
                                focusedTarget?.photos && focusedTarget.id
                              }
                              onOpenPhotos={(images, index) =>
                                setPhotos({ images, index })
                              }
                              onOpenSide={(id) => controller?.openSide(id)}
                              onCardAction={(action, extensionId) => {
                                if (controller)
                                  void (uiBinding
                                    ? uiBinding.chat(
                                        action.target,
                                        action.action,
                                        extensionId,
                                      )
                                    : dispatchCoreChat(
                                        controller,
                                        action.target,
                                        action.action,
                                      ));
                              }}
                              onOpenCard={(target, extensionId) => {
                                if (controller)
                                  void (uiBinding
                                    ? uiBinding.chat(
                                        target,
                                        "open",
                                        extensionId,
                                      )
                                    : dispatchCoreChat(controller, target));
                              }}
                              focusedSideId={focusedSideId}
                              focusedActionId={focusedActionId}
                              actionPresentation={actions}
                              onActionSelect={(target) => {
                                controller?.activateAction(target);
                                if (focus === "editor") editor.current?.focus();
                              }}
                              entries={
                                classic
                                  ? focus === "transcript"
                                    ? view.transcript
                                    : expanded
                                      ? view.transcript.filter(
                                          (entry) => entry.id === newestDiffId,
                                        )
                                      : []
                                  : view.transcript
                              }
                              contentWidth={textWidth - 2}
                              expandedId={
                                classic && expanded ? newestDiffId : undefined
                              }
                              expandedIds={
                                classic ? undefined : expandedDiffIds
                              }
                              onToggleDiff={
                                classic ? () => setExpanded(false) : toggleDiff
                              }
                              windowEnd={classic ? undefined : windowEnd}
                              palette={palette}
                            />
                          ) : (
                            <React.Fragment>
                              {lines.map((line) => (
                                <text key={line.id} fg={palette.text}>
                                  {line.text}
                                </text>
                              ))}
                              <text fg={palette.muted}>
                                example.ts | +1 -1 | Ctrl+D: diff
                              </text>
                              {expanded && (
                                <diff
                                  diff={PATCH}
                                  view={
                                    textWidth - 2 >= 100 ? "split" : "unified"
                                  }
                                  height={5}
                                />
                              )}
                            </React.Fragment>
                          )}
                          {controller && view.streaming && (
                            <UiSurface
                              name="AssistantMessage"
                              instanceId="streaming"
                              values={{
                                text: view.streaming,
                                state: "streaming",
                              }}
                            >
                              <AssistantMessage
                                id="streaming-message"
                                streaming
                                content={view.streaming}
                                palette={palette}
                                width={textWidth - 2}
                                showAuthor={
                                  view.transcript.at(-1)?.tone !== "assistant"
                                }
                              />
                            </UiSurface>
                          )}
                          {controller && view.toolActivity && (
                            <UiSurface
                              name="ToolProgress"
                              values={{ text: view.toolActivity }}
                            >
                              {view.requestStartedAt === undefined && (
                                <text fg={palette.muted}>
                                  {terminalSafeText(view.toolActivity, 2_000)}
                                </text>
                              )}
                            </UiSurface>
                          )}
                          {controller && view.compaction && (
                            <ContextCompactionMessage
                              text={
                                "Сжимаю контекст...\nСохраняю задачу, решения и результаты работы"
                              }
                              palette={palette}
                            />
                          )}
                        </TerminalScrollbox>
                      </UiSurface>
                    )}
                    {controller &&
                      view.requestStartedAt !== undefined &&
                      !approval && (
                        <UiSurface name="RequestStatus">
                          <OpenTuiRequestStatus
                            controller={controller}
                            palette={palette}
                            width={textWidth - 2}
                            minimal={!!workspace}
                          />
                        </UiSurface>
                      )}
                    {composer}
                  </box>
                ))}
              {dockExtensionPane && (
                <UiPaneRegion
                  key={controller?.conversationId}
                  placement="sidebar"
                  width={layout.feedWidth}
                />
              )}
              {showSidebar && (
                <UiSurface name="Sidebar">
                  <box
                    ref={sidebar}
                    width={contextOnly ? panelWidth : panelWidth + 1}
                    height={panelHeight}
                    position={sidebarDrawer ? "absolute" : "relative"}
                    right={sidebarDrawer ? 0 : undefined}
                    top={sidebarDrawer ? 0 : undefined}
                    flexDirection="row"
                    focusable
                  >
                    {!contextOnly && (
                      <box
                        width={1}
                        backgroundColor={
                          sidebarFocused ? palette.accent : palette.border
                        }
                      />
                    )}
                    <SidebarPanel
                      tab={sidebarTab}
                      width={panelWidth}
                      height={panelHeight}
                      palette={palette}
                      focused={sidebarFocused}
                      owner={sidebarOwner}
                      showHints={showSidebarHints}
                      running={activeChildren}
                      approvals={
                        (view.children ?? []).filter((child) =>
                          subagentWaiting(child.status),
                        ).length
                      }
                      busy={
                        view.busy ||
                        activeChildren > 0 ||
                        (view.backgroundTasks ?? []).some((task) =>
                          backgroundActive(task.state),
                        )
                      }
                      onFocus={focusSidebar}
                      onSelect={selectSidebar}
                      onBack={backFromSidebar}
                      onHide={() => {
                        changeMode("hide");
                        backFromSidebar();
                      }}
                    >
                      {sidebarTab === "menu" ? (
                        <UiSurface name="SidebarMenu">
                          <SidebarMenu
                            key={controller?.conversationId}
                            actions={menuActions}
                            controller={controller}
                            width={panelWidth}
                            height={panelBodyHeight}
                            palette={palette}
                            focused={sidebarFocused}
                            owner={sidebarOwner}
                            onFocus={focusSidebar}
                          />
                        </UiSurface>
                      ) : controller && sidebarTab === "agents" ? (
                        <UiSurface name="AgentTree">
                          <AgentsSidebar
                            embedded
                            controller={controller}
                            state={view}
                            width={panelWidth}
                            height={panelBodyHeight}
                            palette={palette}
                            focused={agentsFocused}
                            onFocus={focusSidebar}
                            onBack={backFromSidebar}
                            onContext={() => selectSidebar("context")}
                            onOpen={openAgent}
                            onStop={stopAgent}
                          />
                        </UiSurface>
                      ) : (
                        <UiSurface name="ContextPanel">
                          <ContextSidebar
                            key={controller?.conversationId}
                            state={view}
                            onWorktrees={
                              getWorktreeActions ? openWorktrees : undefined
                            }
                            width={panelWidth}
                            height={panelBodyHeight}
                            focused={sidebarFocused}
                            palette={palette}
                            presentation={controller?.sidebarPresentation}
                            onAction={(item) => {
                              if (item.snapshot.action)
                                void uiBinding?.dispatch(
                                  item.key,
                                  item.snapshot.action,
                                  item.snapshot.revision,
                                );
                              else uiBinding?.refresh();
                            }}
                          />
                        </UiSurface>
                      )}
                    </SidebarPanel>
                  </box>
                </UiSurface>
              )}
            </box>
          </UiSurface>
        </UiSurface>
        {home &&
          !contextOnly &&
          !sidebarDrawer &&
          !approval &&
          !otherOverlay &&
          (view.uiContributions ?? []).some(
            (item) =>
              item.snapshot.state === "ready" &&
              ["render", "pane"].includes(item.descriptor.slot),
          ) && (
            <text
              id="home-identity"
              position="absolute"
              zIndex={1}
              left={Math.max(0, textWidth - 1 - identity.length)}
              top={
                textWidth >= 50 && panelHeight >= 10
                  ? tabRows + panelHeight - 1
                  : tabRows
              }
              width={identity.length}
              height={1}
              fg={palette.muted}
              bg={palette.bg}
              selectable={false}
            >
              {identity}
            </text>
          )}
        {!!notices.length && (
          <box
            position="absolute"
            bottom={0}
            width={width}
            height={notices.length}
            flexDirection="column"
            backgroundColor={palette.bg}
          >
            <UiCompositionNotices notices={notices} width={width} />
          </box>
        )}
        {pickerOpen && sessionPicker && !approval && (
          <OpenTuiSessions
            actions={sessionPicker}
            width={width}
            height={height}
            palette={palette}
            onClose={() => {
              setPickerOpen(false);
              pickerOrigin.current?.setOverlay();
              pickerOrigin.current?.setFocus("composer");
              pickerOrigin.current = undefined;
              controller?.setOverlay();
              controller?.setFocus(focus === "editor" ? "composer" : focus);
            }}
          />
        )}
        {projects && !approval && (
          <OpenTuiProjects
            actions={projects}
            width={width}
            height={height}
            palette={palette}
            message={view.projectPicker?.message}
            onClose={() => {
              setProjects(undefined);
              controller?.setOverlay();
              controller?.setFocus("composer");
              setFocus("editor");
            }}
          />
        )}
        {commandFeedbackActive && view.commandFeedback && controller && (
          <OpenTuiCommandFeedback
            key={view.commandFeedback.id}
            feedback={view.commandFeedback}
            owner={feedbackOwner}
            width={width}
            height={height}
            palette={palette}
            onAction={({ action, extensionId }) => {
              void (uiBinding
                ? uiBinding.chat(action.target, action.action, extensionId)
                : dispatchCoreChat(controller, action.target, action.action));
            }}
            onClose={() => {
              const id = view.commandFeedback?.id;
              if (id !== undefined) controller.dismissCommandFeedback(id);
              setFocus("editor");
            }}
          />
        )}
        {uiControls && !approval && (
          <UiCompositionControls
            width={width}
            height={height}
            owner={inputOwner}
            onClose={() => setUiControls(false)}
          />
        )}
        {worktrees && (
          <OpenTuiWorktrees
            actions={worktrees}
            width={width}
            height={height}
            palette={palette}
            active={!approval}
            onClose={closeWorktrees}
          />
        )}
        {migrationDialog ?? settingsDialog}
        {uiOverflow && !approval && (
          <OpenTuiStatusOverflow
            items={statuses}
            width={width}
            height={height}
            palette={palette}
            owner={`ui-status:${controller?.conversationId}:${controller?.currentGeneration}`}
            onClose={() => setUiOverflow(false)}
            onOpen={(item) => {
              setUiOverflow(false);
              if (item.snapshot.action)
                void uiBinding?.dispatch(
                  item.key,
                  item.snapshot.action,
                  item.snapshot.revision,
                );
              else uiBinding?.refresh();
            }}
          />
        )}
        {extensionActive && controller && (
          <OpenTuiExtensionDetails
            controller={controller}
            width={width}
            height={height}
            palette={palette}
          />
        )}
        {backgroundPanelActive && controller && (
          <OpenTuiBackgroundTasks
            controller={controller}
            view={view}
            width={width}
            height={height}
            palette={palette}
          />
        )}
        {backgroundActiveView && controller && (
          <OpenTuiBackgroundDetails
            controller={controller}
            view={view}
            width={width}
            height={height}
            palette={palette}
            onRetry={(id) => {
              void onSubmit?.(`/tasks retry ${id}`, controller);
            }}
          />
        )}
        {agentActive && controller && (
          <OpenTuiAgentDetails
            controller={controller}
            view={view}
            width={width}
            height={height}
            palette={palette}
            onLoad={loadAgent}
            onStop={stopAgent}
            onApply={(id) => {
              const origin = controller;
              const generation = origin.currentGeneration;
              const controls = origin.subagentControls;
              if (!controls) return;
              void controls.port
                .status(id)
                .then((child) => {
                  if (
                    !origin.isCurrent(generation) ||
                    origin.snapshot.agentView?.id !== id ||
                    !child.worktree ||
                    !child.cleanup.quiescent ||
                    subagentActive(child.status)
                  )
                    return;
                  return onSubmit?.(
                    `/worktree apply ${child.worktree.id}`,
                    origin,
                  );
                })
                .catch((error) => {
                  if (
                    origin.isCurrent(generation) &&
                    origin.snapshot.agentView?.id === id
                  )
                    origin.setAgentView({
                      notice:
                        error instanceof Error
                          ? error.message
                          : "Не удалось подготовить перенос.",
                    });
                });
            }}
          />
        )}
        {updateOpen && updater && !approval && (
          <OpenTuiUpdate
            updater={updater}
            width={width}
            height={height}
            palette={palette}
            onClose={() => {
              setUpdateOpen(false);
              controller?.setOverlay();
              controller?.setFocus(focus === "editor" ? "composer" : focus);
            }}
          />
        )}
        {permissionsOpen && !approval && (
          <OpenTuiPermissions
            width={width}
            height={height}
            palette={palette}
            mode={view.approvalMode}
            allowBypassPermissions={bypassAllowed}
            onClose={closePermissions}
            onSelect={(next) => {
              changeApprovalMode(next);
              closePermissions();
            }}
            onSettings={() => {
              setPermissionsOpen(false);
              openSettings("permissions");
            }}
          />
        )}
        {effortActions && !approval && (
          <OpenTuiEffort
            actions={effortActions}
            width={width}
            height={height}
            palette={palette}
            onClose={(applied) => {
              if (applied) effortDialog?.clear?.();
              setEffortDialog(undefined);
              controller?.setOverlay();
              controller?.setFocus(focus === "editor" ? "composer" : focus);
            }}
          />
        )}
        {modelsActions && !approval && (
          <OpenTuiModels
            actions={modelsActions}
            width={width}
            height={height}
            palette={palette}
            onClose={() => {
              setModelsActions(undefined);
              controller?.setOverlay();
              controller?.setFocus(focus === "editor" ? "composer" : focus);
            }}
            onSettings={() => {
              setModelsActions(undefined);
              openSettings("connection");
            }}
          />
        )}
        {queueOpen && !approval && execution && (
          <OpenTuiQueue
            items={execution.pendingOperations}
            width={width}
            height={height}
            palette={palette}
            onRemove={(item) => execution.removeQueued(item)}
            onClose={() => {
              setQueueOpen(false);
              if (focus === "editor") editor.current?.focus();
            }}
          />
        )}
        {question && (
          <OpenTuiQuestion
            key={question.question.id}
            request={question}
            width={width}
            height={height}
            palette={palette}
            onAnswer={(answer) => approvalResolver?.answer(question, answer)}
          />
        )}
        {approval && "tool" in approval && (
          <OpenTuiApproval
            request={approval}
            width={width}
            height={height}
            bottomInset={
              workspace && !home && height >= 19 && !approval.owner?.childId
                ? Math.min(
                    height - 13,
                    editorHeight + (composerWidth >= 72 ? 4 : 5),
                  )
                : undefined
            }
            palette={palette}
            onApprove={() => approvalResolver?.resolve("approved", approval)}
            onSessionApprove={() =>
              approvalResolver?.resolve("approved_session", approval)
            }
            onAlwaysApprove={() =>
              approvalResolver?.resolve("approved_always", approval)
            }
            onDeny={() => approvalResolver?.resolve("denied", approval)}
            onCancelChild={cancelApprovalChild}
          />
        )}
        {mcpActions && !approval && (
          <OpenTuiMcp
            actions={mcpActions}
            width={width}
            height={height}
            palette={palette}
            onClose={() => {
              setMcpActions(undefined);
              controller?.setOverlay();
              controller?.setFocus(focus === "editor" ? "composer" : focus);
            }}
          />
        )}
        {skillsOpen && skillsActions && !approval && (
          <OpenTuiSkills
            actions={skillsActions}
            width={width}
            height={height}
            palette={palette}
            onClose={closeSkills}
            onChoose={(skill) =>
              prepareSkill(
                skillCommandDraft(skill.name, draft, skillsActions.load()),
              )
            }
            onCreate={() =>
              prepareSkill(
                skillCommandDraft("skill-creator", draft, skillsActions.load()),
              )
            }
            onEdit={
              skillsActions.editSource
                ? (skill) =>
                    prepareSkill(
                      skillEditDraft(
                        skill.name,
                        skillsActions.editSource?.(skill.name) ?? "",
                        draft,
                      ),
                    )
                : undefined
            }
          />
        )}
        {photos && !approval && (
          <PhotosDialog
            width={width}
            height={height}
            palette={palette}
            images={photos.images ?? view.draftImages ?? []}
            index={photos.index}
            active={inputOwner === "photos"}
            onClose={() => setPhotos(undefined)}
            onSelect={(index) => setPhotos({ ...photos, index })}
            onRemove={
              photos.images
                ? undefined
                : (id) => {
                    removePhoto(id);
                    const remaining =
                      controller?.snapshot.draftImages?.length ?? 0;
                    setPhotos(
                      remaining
                        ? { index: Math.min(photos.index, remaining - 1) }
                        : undefined,
                    );
                  }
            }
          />
        )}
        {sideActive && controller && (
          <OpenTuiSideQuery
            controller={controller}
            view={view}
            width={width}
            height={height}
            palette={palette}
            onStop={() => onSideCancel?.()}
            onSubmit={(question) => {
              void onSubmit?.(`/btw ${question}`, controller);
            }}
          />
        )}
      </box>
    </UiCompositionProvider>
  );
}
