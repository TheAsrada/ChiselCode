/** @jsxImportSource @opentui/react */

import { flushSync } from "@opentui/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { backgroundSettings } from "../extensions/builtins/background.js";
import { lspSettings } from "../extensions/builtins/lsp.js";
import { subagentsSettings } from "../extensions/builtins/subagents.js";
import type { ManagedExtension } from "../extensions/management.js";
import type { OpenTuiMcpActions } from "../mcp/controller.js";
import type { SkillCatalogItem } from "../skills/mcp.js";
import type { Skill } from "../skills/skills.js";
import { ThemeCatalog } from "../themes/catalog.js";
import {
  DEFAULT_THEME,
  type Palette,
  THEMES,
  type ThemeName,
} from "./appearance.js";
import {
  type MenuAction,
  MenuActions,
  useMenuNavigation,
} from "./menu-navigation.js";
import { OpenTuiBackgroundSettings } from "./opentui-background-settings.js";
import { DialogAction, dialogLayout, OpenTuiDialog } from "./opentui-dialog.js";
import { OpenTuiExtensions } from "./opentui-extensions.js";
import { OpenTuiLspSettings } from "./opentui-lsp-settings.js";
import { OpenTuiMcp } from "./opentui-mcp.js";
import {
  ActivityIndicator,
  LogoDecoration,
  useMotion,
} from "./opentui-motion.js";
import {
  cleanSettingsInput,
  SettingsSecretInput,
} from "./opentui-settings-input.js";
import { OpenTuiSkills, type OpenTuiSkillsActions } from "./opentui-skills.js";
import { HANDOFF_MS } from "./opentui-startup.js";
import { OpenTuiSubagentSettings } from "./opentui-subagent-settings.js";
import { terminalSafeText } from "./opentui-transcript.js";
import { OpenTuiWebSettings } from "./opentui-web-settings.js";
import { useUiKeyboard } from "./overlay-input.js";
import { useSettingsAutosave } from "./settings-autosave.js";
import {
  extensionSettingsRoute,
  searchSettings,
  settingsSections,
} from "./settings-catalog.js";
import {
  labels,
  type OpenTuiSettingsActions,
  type Page,
  type Screen,
  safeNotice,
} from "./settings-contracts.js";
import { SettingsNavigation } from "./settings-navigation.js";
import type { SettingsPanelControl } from "./settings-panel.js";
import { TerminalScrollbox } from "./terminal-decoration.js";
import { isCtrlC } from "./terminal-keys.js";
import { terminalLine } from "./terminal-text.js";
import { useConnectionSettings } from "./use-connection-settings.js";

export type { OpenTuiSettingsActions } from "./settings-contracts.js";

export function OpenTuiSettings({
  actions,
  width,
  height,
  palette = THEMES[DEFAULT_THEME],
  onClose,
  initialSelection = 0,
  initialPage = "connection",
  theme = DEFAULT_THEME,
  themeCatalog,
  onThemePreview,
  onThemeChange,
  allowBypassPermissions = false,
  onBypassAvailabilityChange,
  setup = false,
  onboarding = false,
  shown = true,
  handoff = false,
  startupNotice,
  active = true,
  getMcpActions,
  skillsActions,
  onChooseSkill,
  onCreateSkill,
  onEditSkill,
  onChooseProject,
}: {
  actions?: OpenTuiSettingsActions;
  width: number;
  height: number;
  palette?: Palette;
  onClose: (outcome?: "saved") => void;
  initialSelection?: number;
  initialPage?: Page;
  theme?: ThemeName;
  themeCatalog?: ThemeCatalog;
  onThemePreview?: (theme: ThemeName) => void;
  onThemeChange?: (theme: ThemeName) => void | Promise<void>;
  allowBypassPermissions?: boolean;
  onBypassAvailabilityChange?: (allowed: boolean) => Promise<void>;
  setup?: boolean;
  onboarding?: boolean;
  shown?: boolean;
  handoff?: boolean;
  startupNotice?: string;
  active?: boolean;
  getMcpActions?: () => OpenTuiMcpActions;
  skillsActions?: OpenTuiSkillsActions;
  onChooseSkill?: (skill: SkillCatalogItem) => void;
  onCreateSkill?: () => void;
  onEditSkill?: (skill: Skill) => void;
  onChooseProject?(): void;
}) {
  const motion = useMotion();
  const changeMotion = () => {
    void motion
      .change?.(motion.preference === "full" ? "reduced" : "full")
      .catch(
        (error: unknown) =>
          isMounted() &&
          setMessage(
            `Не удалось сохранить анимации: ${error instanceof Error ? error.message : String(error)}`,
            "error",
          ),
      );
  };

  const [page, setPage] = useState<Page>(
    actions || initialPage === "permissions" ? initialPage : "appearance",
  );
  const [shellFocus, setShellFocus] = useState<
    "search" | "navigation" | "content" | "secret-visibility" | "actions"
  >("content");
  const [settingsQuery, setSettingsQuery] = useState("");
  const [navigationIndex, setNavigationIndex] = useState(0);
  const [compactDetail, setCompactDetail] = useState(
    setup || initialPage !== "connection",
  );
  const [fieldTarget, setFieldTarget] = useState<string>();
  const afterClose = useRef<(() => void) | undefined>(undefined);
  const completeClose = (outcome?: "saved") => {
    const next = afterClose.current;
    afterClose.current = undefined;
    onClose(outcome);
    next?.();
  };
  const recordDirty = useCallback((_dirty: boolean) => {}, []);
  const [mcp, setMcp] = useState<OpenTuiMcpActions>();
  const mcpControls = useRef<SettingsPanelControl | undefined>(undefined);
  const skillsControls = useRef<SettingsPanelControl | undefined>(undefined);
  const [skillsVisited, setSkillsVisited] = useState(
    initialPage === "tools.skills",
  );

  const extensionsControls = useRef<SettingsPanelControl | undefined>(
    undefined,
  );
  const sectionControls = useRef<SettingsPanelControl | undefined>(undefined);
  const backgroundControls = useRef<SettingsPanelControl | undefined>(
    undefined,
  );
  const subagentControls = useRef<SettingsPanelControl | undefined>(undefined);
  const webControls = useRef<SettingsPanelControl | undefined>(undefined);

  const lspControls = useRef<SettingsPanelControl | undefined>(undefined);
  const catalog = useMemo(
    () => themeCatalog ?? new ThemeCatalog(),
    [themeCatalog],
  );
  const [themeSearch, setThemeSearch] = useState("");
  const [themeSearchFocus, setThemeSearchFocus] = useState(false);
  const themes = catalog
    .list()
    .filter((item) =>
      `${item.name} ${item.source} ${item.description} ${item.variant === "light" ? "светлая" : "тёмная"}`
        .toLocaleLowerCase()
        .includes(themeSearch.toLocaleLowerCase()),
    );
  const names = themes.map((item) => item.key);
  const [themeIndex, setThemeIndexState] = useState(
    Math.max(0, names.indexOf(theme)),
  );
  const themeIndexRef = useRef(Math.max(0, names.indexOf(theme)));
  const setThemeIndex = (value: number | ((current: number) => number)) => {
    const next =
      typeof value === "function" ? value(themeIndexRef.current) : value;
    themeIndexRef.current = next;
    setThemeIndexState(next);
  };
  const [savedTheme, setSavedTheme] = useState(theme);
  const [chosenTheme, setChosenTheme] = useState(theme);
  const [savedBypass, setSavedBypass] = useState(allowBypassPermissions);
  const [bypassAllowed, setBypassAllowed] = useState(allowBypassPermissions);
  const restore = useRef({ theme, preview: onThemePreview });
  restore.current.preview = onThemePreview;
  const maxHeight = onboarding ? 18 : 30;
  const maxWidth = onboarding ? 82 : 104;
  const {
    popupHeight,
    innerWidth: surfaceWidth,
    roomy,
    tiny,
  } = dialogLayout(width, height, maxHeight, maxWidth);

  const {
    values,
    profiles,
    hasKey,
    setupProfile,
    loaded,
    challenge,
    connectionConfirm,
    setConnectionConfirm,
    connectionChoice,
    setConnectionChoice,
    screen,
    setScreen,
    selected,
    selectedRef,
    setSelected,
    query,
    setQuery,
    editing,
    setEditing,
    notice,
    setNotice,
    noticeKind,
    busy,
    working,
    isMounted,
    reloadBaseline,
    activate,
    definition,
    subscription,
    rows,
    menuIndex,
    choices,
    choiceIndex,
    selector,
    field,
    dirty,
    setMessage,
    cancelWork,
    connectionAutosave,
    save,
    check,
    login,
    switchProfile,
    newProfile,
    open,
    back,
    acceptField,
    choose,
    confirmConnection,
  } = useConnectionSettings({
    onOpenContent: () => {
      setCompactDetail(true);
      setShellFocus("content");
    },
    actions,
    initialSelection,
    setup,
  });
  const submitField = (raw: unknown) => {
    const input = typeof raw === "string" ? cleanSettingsInput(raw) : editing;
    if (input !== editing) flushSync(() => setEditing(input));
    acceptField(input);
  };
  const emptyOnboarding =
    onboarding &&
    screen === "profiles" &&
    loaded &&
    !Object.keys(profiles).length;
  const noProfiles =
    screen === "profiles" && loaded && !Object.keys(profiles).length;
  const showConnectionHeader = !onboarding || !selector;
  useEffect(() => {
    if (page === "tools.skills") setSkillsVisited(true);
    if (page === "tools.mcp" && !mcp && getMcpActions) {
      try {
        setMcp(getMcpActions());
      } catch (cause) {
        setNotice(String(cause));
      }
    }
  }, [page, mcp, getMcpActions, setNotice]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Смена actions завершает предпросмотр прежнего окна, как и unmount.
  useEffect(
    () => () => {
      restore.current.preview?.(restore.current.theme);
    },
    [actions],
  );
  const split = !onboarding && width >= 100 && height >= 26;
  const navigationWidth = split ? 26 : surfaceWidth;
  const innerWidth = split
    ? Math.max(1, surfaceWidth - navigationWidth - 1)
    : surfaceWidth;
  const management = actions?.extensions;
  const settingsRoot = actions?.workspaceRoot;
  const [inventory, setInventory] = useState<{
    root?: string;
    items: ManagedExtension[];
  }>();
  useEffect(() => {
    if (!management) return;
    let revision = 0;
    const refresh = (hide?: { id: string; root?: string }) => {
      if (hide && (!hide.root || hide.root === settingsRoot))
        setInventory(
          (previous) =>
            previous && {
              ...previous,
              items: previous.items.map((item) =>
                item.id === hide.id
                  ? { ...item, settingsSection: undefined }
                  : item,
              ),
            },
        );
      const token = ++revision;
      void management
        .list(settingsRoot)
        .then(({ items }) => {
          if (token === revision) setInventory({ root: settingsRoot, items });
        })
        .catch((error) => {
          if (token === revision)
            setNotice(terminalSafeText(error.message, 600));
        });
    };
    const unsubscribe = management.subscribe(refresh);
    refresh();
    return () => {
      revision++;
      unsubscribe();
    };
  }, [management, settingsRoot, setNotice]);
  const currentInventory =
    inventory?.root === settingsRoot ? inventory : undefined;
  const sections = useMemo(
    () =>
      settingsSections(
        management ? (currentInventory?.items ?? []) : [],
        management?.connectionContribution(),
      ),
    [management, currentInventory],
  );
  // Explicit settings ports can also be mounted by embedded clients and renderer tests.
  const standaloneSections = useMemo(
    () => [
      ...(actions?.background
        ? [
            {
              ...backgroundSettings,
              id: "builtin.background" as const,
              group: "Инструменты",
            },
          ]
        : []),
      ...(actions?.subagents
        ? [
            {
              ...subagentsSettings,
              id: "builtin.subagents" as const,
              group: "Инструменты",
            },
          ]
        : []),
      ...(actions?.lsp
        ? [{ ...lspSettings, id: "builtin.lsp" as const, group: "Инструменты" }]
        : []),
    ],
    [actions],
  );
  const availableSections = useMemo(
    () =>
      management
        ? sections
        : [
            ...sections.filter((section) => section.group !== "Инструменты"),
            ...standaloneSections,
            ...sections.filter((section) => section.group === "Инструменты"),
          ],
    [management, sections, standaloneSections],
  );
  const catalogue = searchSettings(settingsQuery, availableSections);
  useEffect(() => {
    setNavigationIndex((index) =>
      Math.max(0, Math.min(index, catalogue.length - 1)),
    );
  }, [catalogue.length]);
  const selectedExtension = page.startsWith("extension:")
    ? currentInventory?.items.find(
        (item) => extensionSettingsRoute(item) === page,
      )
    : undefined;
  const ownedPage =
    page.startsWith("extension:") || page.startsWith("builtin.");
  const showNavigation = split || !compactDetail || !!settingsQuery;
  const navigationOnly = !!settingsQuery || (!split && !compactDetail);
  const route = page === "web" ? "tools.web" : page;
  const section = availableSections.find((item) => item.id === route);
  const sectionsRef = useRef(availableSections);
  sectionsRef.current = availableSections;
  useEffect(() => {
    if (management && currentInventory && ownedPage && !section) {
      setPage("extensions");
      setFieldTarget(undefined);
      if (!settingsQuery) setShellFocus("navigation");
    }
  }, [management, currentInventory, ownedPage, section, settingsQuery]);
  useEffect(() => {
    if (!settingsQuery)
      setNavigationIndex(
        Math.max(
          0,
          availableSections.findIndex((item) => item.id === route),
        ),
      );
  }, [route, settingsQuery, availableSections]);
  const simpleFooter =
    navigationOnly ||
    ownedPage ||
    ["extensions", "tools.mcp", "tools.skills", "web"].includes(page);
  const showHint = popupHeight >= 8 && !simpleFooter;
  const contentHeight = Math.max(
    1,
    popupHeight -
      (tiny ? 0 : 2) -
      (roomy ? 2 : 0) -
      (onboarding
        ? 1
        : tiny && compactDetail && shellFocus !== "search"
          ? 0
          : 2) -
      (showHint ? 2 : 1) -
      (notice || startupNotice ? 1 : 0),
  );
  const bodyHeight = Math.max(1, contentHeight - (split ? 2 : 0));
  const wide = !onboarding && innerWidth >= 70 && roomy;
  const listWidth = wide
    ? Math.min(38, Math.floor(innerWidth * 0.43))
    : innerWidth;
  const rowHeight = roomy ? 2 : 1;
  const visibleCount = Math.max(
    1,
    Math.floor(
      (bodyHeight -
        (wide && page === "connection" && screen !== "profiles" ? 3 : 0) -
        Number(showConnectionHeader) -
        Number(selector && !emptyOnboarding) -
        Number(noProfiles)) /
        rowHeight,
    ),
  );
  const themeVisibleCount = Math.max(
    1,
    Math.floor(
      Math.max(
        1,
        bodyHeight - (roomy ? 3 : height >= 12 || themeSearchFocus ? 1 : 0),
      ) / rowHeight,
    ),
  );
  const themeFirst = Math.max(
    0,
    Math.min(
      themeIndex - themeVisibleCount + 1,
      names.length - themeVisibleCount,
    ),
  );
  const currentTheme = names[themeIndex] ?? savedTheme;
  const currentColors = catalog.palette(currentTheme);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Preview follows selection, not the callback identity.
  useEffect(() => {
    if (page === "appearance" && names.length) onThemePreview?.(currentTheme);
  }, [page, currentTheme]);
  const flushPanels = async () => {
    if (!(await connectionAutosave.flush())) return false;
    if (!(await themeAutosave.flush()) || !(await bypassAutosave.flush()))
      return false;
    for (const control of [
      webControls,
      lspControls,
      subagentControls,
      backgroundControls,
      extensionsControls,
      sectionControls,
      mcpControls,
    ]) {
      if (control.current?.flush && !(await control.current.flush()))
        return false;
    }
    return true;
  };
  const close = (next?: () => void) => {
    void (async () => {
      if (!(await flushPanels())) return;
      afterClose.current = next;
      cancelWork();
      completeClose();
    })();
  };
  const changePage = (next: Page, target?: string) => {
    void (async () => {
      if (!(await flushPanels())) return;
      if (
        working() === "save" ||
        working() === "theme" ||
        working() === "permissions"
      )
        return;
      if (next === "connection" && !actions) return;
      if (
        (next.startsWith("builtin.") || next.startsWith("extension:")) &&
        !sectionsRef.current.some((section) => section.id === next)
      )
        return;
      if (working() !== "load") cancelWork();
      setNavigationIndex(
        Math.max(
          0,
          sectionsRef.current.findIndex(
            (item) => item.id === (next === "web" ? "tools.web" : next),
          ),
        ),
      );
      setPage(next === "tools.web" ? "web" : next);
      setCompactDetail(true);
      setShellFocus("content");
      setFieldTarget(next === "connection" ? undefined : target);
      setSettingsQuery("");
      setNotice("");
      if (next === "connection" && target) open(target as Screen);
    })();
  };
  const themeAutosave = useSettingsAutosave(
    chosenTheme !== savedTheme ? chosenTheme : undefined,
    async () => {
      await onThemeChange?.(chosenTheme);
      restore.current.theme = chosenTheme;
      setSavedTheme(chosenTheme);
      setMessage("Тема сохранена", "success");
    },
    (error) =>
      setMessage(
        String(error instanceof Error ? error.message : error),
        "error",
      ),
    0,
    chosenTheme,
  );
  const applyTheme = () => {
    const chosen = names[themeIndexRef.current];
    if (chosen) setChosenTheme(chosen);
  };
  const bypassAutosave = useSettingsAutosave(
    bypassAllowed !== savedBypass ? String(bypassAllowed) : undefined,
    async () => {
      await onBypassAvailabilityChange?.(bypassAllowed);
      setSavedBypass(bypassAllowed);
      setMessage("Настройка разрешений сохранена", "success");
    },
    (error) =>
      setMessage(
        String(error instanceof Error ? error.message : error),
        "error",
      ),
    0,
    String(bypassAllowed),
  );
  const toggleBypass = () => {
    if (onBypassAvailabilityChange) setBypassAllowed((value) => !value);
  };
  const saveCurrent = () => {
    if (page === "appearance") void themeAutosave.flush();
    else if (page === "permissions") void bypassAutosave.flush();
    else if (page === "builtin.lsp") lspControls.current?.save();
    else if (page === "builtin.subagents") subagentControls.current?.save();
    else if (page === "builtin.background") backgroundControls.current?.save();
    else if (page === "extensions") extensionsControls.current?.save();
    else if (selectedExtension) sectionControls.current?.save();
    else if (page === "web") webControls.current?.save();
    else if (page === "tools.mcp") mcpControls.current?.save();
    else if (page === "connection") {
      if (field) acceptField();
      else save();
    }
  };
  const connectionPage = page === "connection";
  const keyField = connectionPage && screen === "key" && !navigationOnly;
  const guided = setup || setupProfile;
  const readyToUse =
    hasKey &&
    !!values.model &&
    !!profiles[values.profileId ?? ""] &&
    (!definition?.endpoint.required ||
      !!(values.baseUrl || definition.endpoint.defaultBaseUrl));
  const settingsMenuActions: MenuAction[] = emptyOnboarding
    ? []
    : page === "tools.skills"
      ? [{ id: "settings-close", label: "Закрыть настройки", run: close }]
      : page === "appearance"
        ? [
            {
              id: "settings-motion-action",
              label: `Анимации: ${motion.preference === "full" ? "плавные" : "минимум"}`,
              disabled: !!busy,
              run: changeMotion,
            },
          ]
        : page === "permissions"
          ? [
              {
                id: "settings-bypass-action",
                label: bypassAllowed ? "Выключить Bypass" : "Включить Bypass",
                disabled: !!busy || !onBypassAvailabilityChange,
                run: toggleBypass,
              },
            ]
          : page === "connection" && (field || selector || screen === "login")
            ? [
                ...(noticeKind === "error" && values.profileId
                  ? [
                      {
                        id: "settings-reload-field",
                        label: "Обновить данные",
                        run: () =>
                          reloadBaseline(
                            "Данные обновлены; ввод сохранён. Повторите выход из поля.",
                          ),
                      },
                    ]
                  : []),
                {
                  id: "settings-back",
                  label: "Назад",
                  disabled: busy === "save",
                  run: back,
                },
                ...(screen === "login"
                  ? [
                      {
                        id: "settings-login",
                        label: "Войти по коду",
                        primary: true,
                        disabled: !!busy,
                        run: login,
                      },
                    ]
                  : [
                      {
                        id: "settings-confirm",
                        label: field
                          ? guided
                            ? "Продолжить"
                            : "Готово"
                          : "Выбрать",
                        primary: true,
                        disabled:
                          !!busy &&
                          !(
                            busy === "models" &&
                            choices[
                              Math.min(
                                selected,
                                Math.max(0, choices.length - 1),
                              )
                            ]?.id === "__manual"
                          ),
                        run: () => {
                          if (field) submitField(editing);
                          else choose();
                        },
                      },
                    ]),
              ]
            : [
                ...(page === "connection"
                  ? [
                      ...(subscription
                        ? [
                            {
                              id: "settings-login",
                              label: hasKey
                                ? "Войти заново"
                                : `Войти в ${definition?.label ?? "аккаунт"}`,
                              disabled: !!busy,
                              run: login,
                            },
                          ]
                        : []),
                      {
                        id: "settings-check",
                        label: "Проверить подключение",
                        shortLabel: "Проверить",
                        disabled: !!busy || (guided && !readyToUse),
                        run: check,
                      },
                    ]
                  : []),
                ...(page === "connection" &&
                values.profileId &&
                profiles[values.profileId]
                  ? [
                      {
                        id: "settings-use-profile",
                        label: "Использовать подключение",
                        shortLabel: "Использовать",
                        disabled: !!busy || (guided && !readyToUse),
                        primary: readyToUse,
                        run: () =>
                          activate(
                            setup ? () => completeClose("saved") : undefined,
                          ),
                      },
                    ]
                  : []),
                ...(noticeKind === "error"
                  ? [
                      {
                        id: "settings-retry",
                        label: "Повторить",
                        run: saveCurrent,
                      },
                      {
                        id: "settings-reload",
                        label: "Обновить данные",
                        run: () =>
                          reloadBaseline(
                            "Данные обновлены; введённые значения сохранены. Повторите запись.",
                          ),
                      },
                    ]
                  : []),
              ];
  if (
    noticeKind === "error" &&
    !settingsMenuActions.some((item) => item.id === "settings-retry")
  )
    settingsMenuActions.push({
      id: "settings-retry",
      label: "Повторить",
      run: saveCurrent,
    });
  if (connectionPage && screen !== "profiles" && !onboarding)
    settingsMenuActions.push({
      id: "settings-profiles-action",
      label: "Подключения",
      run: () => {
        void connectionAutosave.flush().then((ok) => {
          if (ok) {
            setScreen("profiles");
            setSelected(0);
            setQuery("");
          }
        });
      },
    });
  if (onboarding) {
    if (emptyOnboarding) settingsMenuActions.length = 0;
    settingsMenuActions.push({
      id: "settings-later",
      label: "Настроить позже",
      run: close,
    });
  }
  const actionNavigation = useMenuNavigation(
    ["actions"],
    settingsMenuActions,
    "actions",
  );
  const review = guided && connectionPage && screen === "menu" && readyToUse;
  const previousScreen = useRef(screen);
  const selectAction = actionNavigation.setActionId;
  useLayoutEffect(() => {
    const changed = previousScreen.current !== screen;
    previousScreen.current = screen;
    if (!connectionPage || navigationOnly) return;
    if (review) {
      selectAction("settings-use-profile");
      setShellFocus("actions");
    } else if (changed) {
      selectAction("");
      setShellFocus((focus) =>
        focus === "actions" || focus === "secret-visibility"
          ? "content"
          : focus,
      );
    }
  }, [screen, review, connectionPage, navigationOnly, selectAction]);
  const selectRoute = (index: number) => {
    const item = catalogue[index];
    if (!item) return;
    setNavigationIndex(index);
    changePage(item.section.id, item.field);
  };
  useUiKeyboard((key) => {
    if (!active) return;
    const name = key.name.toLowerCase();
    if (key.repeated && name === "return") {
      key.preventDefault();
      key.stopPropagation();
      return;
    }
    if (isCtrlC(key)) return;
    if (key.ctrl && name === "f" && !onboarding) {
      key.preventDefault();
      if (page === "builtin.lsp" && shellFocus === "content")
        lspControls.current?.search?.();
      else setShellFocus("search");
      return;
    }
    if (connectionConfirm) {
      key.preventDefault();
      if (name === "escape") setConnectionConfirm(undefined);
      else if (["up", "down", "tab"].includes(name))
        setConnectionChoice(
          (i) => (i + (name === "up" || key.shift ? 1 : 1)) % 2,
        );
      else if (name === "return") confirmConnection(connectionChoice);
      return;
    }
    if (page === "appearance" && !navigationOnly) {
      if (
        name === "/" &&
        !key.ctrl &&
        !themeSearchFocus &&
        shellFocus !== "search"
      ) {
        key.preventDefault();
        setShellFocus("content");
        setThemeSearchFocus(true);
        return;
      }
      if (themeSearchFocus) {
        if (["return", "escape", "down", "tab"].includes(name)) {
          key.preventDefault();
          setThemeSearchFocus(false);
          setShellFocus("content");
        }
        return;
      }
    }
    if (name === "tab") {
      key.preventDefault();
      key.stopPropagation();
      if (
        shellFocus === "content" &&
        (page === "tools.skills" || page === "tools.mcp") &&
        (page === "tools.skills"
          ? skillsControls.current
          : mcpControls.current
        )?.tab?.(key.shift)
      )
        return;
      const zonesWithActions = onboarding
        ? (["content", "actions"] as const)
        : navigationOnly
          ? (["search", "navigation"] as const)
          : split
            ? (["search", "navigation", "content", "actions"] as const)
            : compactDetail
              ? (["content", "actions", "search"] as const)
              : (["search", "navigation"] as const);
      const zones = zonesWithActions
        .flatMap((zone) =>
          zone === "content" && keyField
            ? (["content", "secret-visibility"] as const)
            : [zone],
        )
        .filter(
          (zone) =>
            zone !== "actions" ||
            settingsMenuActions.some((item) => !item.disabled),
        );
      const index = zones.indexOf(shellFocus);
      const nextFocus =
        zones[(index + (key.shift ? -1 : 1) + zones.length) % zones.length] ??
        "content";
      if (
        field &&
        nextFocus !== "secret-visibility" &&
        !(shellFocus === "secret-visibility" && nextFocus === "content")
      )
        void connectionAutosave.flush();
      if (connectionPage) flushSync(() => setShellFocus(nextFocus));
      else setShellFocus(nextFocus);
      return;
    }
    if (
      (shellFocus === "navigation" ||
        shellFocus === "search" ||
        (!split && !compactDetail)) &&
      !key.ctrl
    ) {
      if (name === "escape") {
        key.preventDefault();
        if (settingsQuery) {
          setSettingsQuery("");
          setNavigationIndex(0);
          setShellFocus(compactDetail ? "content" : "navigation");
        } else close();
      } else if (
        [
          "up",
          "down",
          "pageup",
          "pagedown",
          ...(shellFocus === "search" ? [] : ["home", "end"]),
        ].includes(name)
      ) {
        key.preventDefault();
        const delta =
          name === "home"
            ? -catalogue.length
            : name === "end"
              ? catalogue.length
              : name === "up"
                ? -1
                : name === "down"
                  ? 1
                  : name === "pageup"
                    ? -6
                    : 6;
        setNavigationIndex((i) =>
          Math.max(0, Math.min(catalogue.length - 1, i + delta)),
        );
      } else if (name === "return") {
        key.preventDefault();
        selectRoute(navigationIndex);
      }
      return;
    }
    if (key.ctrl && name === "s") {
      key.preventDefault();
      return;
    }
    if (shellFocus === "actions" && actionNavigation.handle(key)) return;
    if (
      page === "tools.mcp" ||
      page === "tools.skills" ||
      page === "extensions" ||
      page === "builtin.lsp" ||
      page === "builtin.subagents" ||
      ownedPage
    ) {
      if (name === "escape") {
        key.preventDefault();
        if (
          !(
            page === "tools.mcp"
              ? mcpControls.current
              : page === "tools.skills"
                ? skillsControls.current
                : page === "extensions"
                  ? extensionsControls.current
                  : page === "builtin.background"
                    ? backgroundControls.current
                    : page === "builtin.subagents"
                      ? subagentControls.current
                      : page === "builtin.lsp"
                        ? lspControls.current
                        : sectionControls.current
          )?.back()
        ) {
          if (!split) {
            setCompactDetail(false);
            setShellFocus("navigation");
          } else close();
        }
      }
      return;
    }
    if (page === "web") {
      if (name === "escape") {
        key.preventDefault();
        if (!webControls.current?.back()) {
          if (!split) {
            setCompactDetail(false);
            setShellFocus("navigation");
          } else close();
        }
      }
      return;
    }
    if (name === "escape") {
      key.preventDefault();
      if (page === "connection" && screen === "profiles") close();
      else if (page === "connection" && screen !== "menu") back();
      else if (onboarding) close();
      else if (!split && compactDetail) {
        setCompactDetail(false);
        setShellFocus("navigation");
      } else close();
      return;
    }
    if (shellFocus === "actions") {
      if (name === "return") {
        key.preventDefault();
        saveCurrent();
      }
      return;
    }
    if (working() && working() !== "models") {
      if (name === "return" || name === "tab") key.preventDefault();
      return;
    }
    if (key.ctrl || key.meta || key.option) return;
    if (page === "permissions") {
      if (name === "return" || name === "space") {
        key.preventDefault();
        toggleBypass();
      }
      return;
    }
    if (page === "appearance") {
      if (name === "/") {
        key.preventDefault();
        setThemeSearchFocus(true);
        return;
      }
      if (themeSearchFocus) {
        if (name === "return" || name === "escape" || name === "down") {
          key.preventDefault();
          setThemeSearchFocus(false);
        }
        return;
      }
      if (
        name === "up" ||
        name === "down" ||
        name === "left" ||
        name === "right" ||
        name === "home" ||
        name === "end"
      ) {
        key.preventDefault();
        setNotice("");
        setThemeIndex(
          (i) =>
            (i +
              (name === "home"
                ? -i
                : name === "end"
                  ? names.length - 1 - i
                  : name === "up" || name === "left"
                    ? -1
                    : 1) +
              Math.max(1, names.length)) %
            Math.max(1, names.length),
        );
      } else if (name === "return") {
        key.preventDefault();
        applyTheme();
      }
      return;
    }
    if (field) return;
    if (
      name === "up" ||
      name === "down" ||
      name === "pageup" ||
      name === "pagedown"
    ) {
      key.preventDefault();
      const count = selector ? choices.length : rows.length;
      const delta =
        name === "up"
          ? -1
          : name === "down"
            ? 1
            : name === "pageup"
              ? -visibleCount
              : visibleCount;
      setSelected((i) => Math.max(0, Math.min(count - 1, i + delta)));
    } else if (name === "return") {
      key.preventDefault();
      if (selector) choose();
      else if (screen === "login") login();
      else {
        const row = rows[Math.min(selectedRef.current, rows.length - 1)];
        if (row) open(row.screen);
      }
    }
  });

  const start = (index: number, count: number) =>
    Math.max(0, Math.min(index - visibleCount + 1, count - visibleCount));
  const list = selector
    ? choices
    : rows.map((r) => ({ id: r.screen, label: r.label, hint: r.value }));
  const index = selector ? choiceIndex : menuIndex;
  const first = start(index, list.length);
  const safeValue = (value: string) =>
    safeNotice(value, values, editing, screen === "key");
  const help = rows[menuIndex]?.help ?? "";
  return (
    <OpenTuiDialog
      id="settings"
      width={width}
      height={height}
      palette={palette}
      onClose={close}
      maxHeight={maxHeight}
      maxWidth={maxWidth}
      shown={shown}
      shadow={!onboarding}
      surfaceKey={page}
      handoff={handoff}
      revealDuration={handoff ? HANDOFF_MS : undefined}
    >
      {onboarding ? (
        <text
          id="settings-onboarding-title"
          height={1}
          flexShrink={0}
          fg={palette.accent}
        >
          <strong>
            {terminalLine(
              review
                ? "Подключение готово"
                : screen === "providers" || screen === "model-list"
                  ? labels[screen]
                  : "Настройка подключения",
              surfaceWidth,
            )}
          </strong>
        </text>
      ) : (
        !(tiny && compactDetail && shellFocus !== "search") && (
          <>
            <box
              height={1}
              flexShrink={0}
              flexDirection="row"
              justifyContent="space-between"
            >
              <text fg={palette.accent} height={1}>
                <strong>
                  {terminalLine(
                    split || !compactDetail
                      ? "Настройки ChiselCode"
                      : `Настройки > ${section?.title ?? ""}`,
                    surfaceWidth - 7,
                  )}
                </strong>
              </text>
              <DialogAction
                id="settings-close"
                label="Esc x"
                palette={palette}
                onSelect={close}
              />
            </box>
            <box height={1} flexShrink={0} backgroundColor={palette.raised}>
              <input
                id="settings-global-search"
                value={settingsQuery}
                focused={
                  active && !connectionConfirm && shellFocus === "search"
                }
                placeholder="Поиск настроек · Ctrl+F"
                backgroundColor={palette.raised}
                focusedBackgroundColor={palette.raised}
                textColor={palette.text}
                focusedTextColor={palette.text}
                placeholderColor={palette.muted}
                onMouseDown={() => setShellFocus("search")}
                onInput={(value) => {
                  if (value === settingsQuery) return;
                  setSettingsQuery(cleanSettingsInput(value));
                  setNavigationIndex(0);
                }}
              />
            </box>
          </>
        )
      )}
      <box
        flexDirection="row"
        height={contentHeight}
        flexShrink={0}
        width="100%"
        gap={split && !settingsQuery ? 1 : 0}
      >
        {showNavigation && (
          <SettingsNavigation
            results={catalogue}
            selected={navigationIndex}
            height={contentHeight}
            width={settingsQuery ? surfaceWidth : navigationWidth}
            separated={split && !settingsQuery}
            palette={palette}
            query={settingsQuery}
            focused={
              shellFocus === "navigation" ||
              shellFocus === "search" ||
              !compactDetail
            }
            onMove={setNavigationIndex}
            onSelect={selectRoute}
          />
        )}
        <box
          width={settingsQuery ? 0 : innerWidth}
          height="100%"
          flexDirection="column"
          visible={
            (split && !settingsQuery) || (compactDetail && !settingsQuery)
          }
        >
          {split && (
            <box height={2} flexShrink={0} flexDirection="column">
              <text fg={palette.accent} height={1}>
                <strong>
                  {terminalLine(
                    section?.group === section?.title
                      ? (section?.title ?? "")
                      : `${section?.group ?? ""} > ${section?.title ?? ""}`,
                    innerWidth,
                  )}
                </strong>
              </text>
              <text fg={palette.muted} height={1}>
                {terminalLine(section?.description ?? "", innerWidth)}
              </text>
            </box>
          )}
          <box
            height={
              ownedPage ||
              ["extensions", "web", "tools.mcp", "tools.skills"].includes(page)
                ? 0
                : bodyHeight
            }
            visible={
              !ownedPage &&
              !["extensions", "web", "tools.mcp", "tools.skills"].includes(page)
            }
            flexShrink={0}
            flexDirection="column"
            overflow="hidden"
          >
            {page === "connection" &&
              loaded &&
              wide &&
              screen !== "profiles" && (
                <TerminalScrollbox
                  id="settings-profile-list"
                  height={3}
                  flexShrink={0}
                  width="100%"
                >
                  {Object.entries(profiles).map(([id, profile]) => (
                    <DialogAction
                      key={id}
                      id={`settings-profile-${id}`}
                      label={profile.label || id}
                      active={values.profileId === id}
                      palette={palette}
                      onSelect={() => {
                        void connectionAutosave.flush().then((ok) => {
                          if (ok) switchProfile(id);
                        });
                      }}
                    />
                  ))}
                </TerminalScrollbox>
              )}
            {page === "connection" &&
              loaded &&
              !wide &&
              !onboarding &&
              (field || screen === "login") && (
                <box height={tiny ? 1 : 2} flexShrink={0} flexDirection="row">
                  <DialogAction
                    id="settings-profile-switcher"
                    label={
                      values.label || values.profileId || "Нет подключений"
                    }
                    palette={palette}
                    onSelect={() => {
                      void connectionAutosave.flush().then((ok) => {
                        if (ok) {
                          setScreen("profiles");
                          setSelected(0);
                        }
                      });
                    }}
                  />
                  <DialogAction
                    id="settings-add-profile"
                    label="Добавить подключение"
                    palette={palette}
                    onSelect={() => newProfile()}
                  />
                </box>
              )}
            {page === "connection" &&
              loaded &&
              !onboarding &&
              screen === "profiles" &&
              !Object.keys(profiles).length && (
                <text height={1} fg={palette.muted}>
                  Нет подключений
                </text>
              )}
            {page === "web" && actions?.web ? null : page === "permissions" ? (
              <TerminalScrollbox width="100%" height="100%">
                <box flexDirection="column" gap={roomy ? 1 : 0}>
                  <text height={1} fg={palette.accent}>
                    <strong>Доступ к Bypass</strong>
                  </text>
                  <DialogAction
                    id="settings-bypass-toggle"
                    label={`[${bypassAllowed ? "* Вкл" : "o Выкл"}] Разрешить Bypass`}
                    palette={palette}
                    active={bypassAllowed}
                    disabled={!!busy || !onBypassAvailabilityChange}
                    onSelect={toggleBypass}
                  />
                  <text fg={palette.text}>
                    Переключатель добавляет Bypass в меню разрешений и цикл F4.
                    Сам режим выбирается отдельно.
                  </text>
                  <text fg={palette.yellow}>
                    В Bypass правки и команды выполняются без подтверждения, с
                    правами процесса ChiselCode.
                  </text>
                  <text fg={palette.muted}>
                    Явные запреты, границы файловых инструментов и режим Plan
                    сохраняются. Это не песочница.
                  </text>
                  <text fg={palette.muted}>
                    Выключение возвращает Bypass-сессии и очередь в Manual;
                    следующие действия активного запроса снова проверяют
                    разрешения.
                  </text>
                  <text fg={palette.muted}>
                    Настройка принадлежит пользователю и сохраняется сразу.
                    Проект и скиллы не могут её включить.
                  </text>
                </box>
              </TerminalScrollbox>
            ) : page === "appearance" ? (
              <box flexDirection="column" height="100%" width="100%">
                {roomy && (
                  <DialogAction
                    id="settings-motion"
                    label={`Анимации: ${motion.preference === "full" ? (surfaceWidth < 35 ? "да" : "плавные") : surfaceWidth < 35 ? "мин" : "минимум"}`}
                    palette={palette}
                    disabled={motion.saving || !motion.change}
                    onSelect={changeMotion}
                  />
                )}
                {(height >= 12 || themeSearchFocus) && (
                  <input
                    id="settings-theme-search"
                    value={themeSearch}
                    focused={active && themeSearchFocus}
                    placeholder="Поиск тем /"
                    onMouseDown={() => {
                      setShellFocus("content");
                      setThemeSearchFocus(true);
                    }}
                    backgroundColor={palette.raised}
                    textColor={palette.text}
                    focusedTextColor={palette.text}
                    placeholderColor={palette.muted}
                    onInput={(value) => {
                      if (value === themeSearch) return;
                      setThemeSearch(cleanSettingsInput(value));
                      setThemeIndex(0);
                    }}
                  />
                )}
                <box
                  flexDirection="row"
                  height={Math.max(
                    1,
                    bodyHeight -
                      (roomy ? 3 : height >= 12 || themeSearchFocus ? 1 : 0),
                  )}
                  width="100%"
                >
                  <box
                    width={wide ? listWidth : innerWidth}
                    height="100%"
                    flexDirection="column"
                  >
                    {names
                      .slice(themeFirst, themeFirst + themeVisibleCount)
                      .map((name) => {
                        const colors = catalog.palette(name);
                        const item = catalog.get(name)!;
                        const active = name === currentTheme;
                        return (
                          <box
                            id={`settings-theme-row-${name}`}
                            key={name}
                            height={rowHeight}
                            flexShrink={0}
                            flexDirection="column"
                            paddingLeft={1}
                            paddingRight={1}
                            backgroundColor={
                              active ? palette.raised : palette.surface
                            }
                          >
                            <box
                              height={1}
                              flexDirection="row"
                              justifyContent="space-between"
                            >
                              <DialogAction
                                id={`settings-theme-${name}`}
                                label={terminalLine(
                                  (active ? "> " : "  ") +
                                    colors.label +
                                    (name === savedTheme ? " +" : ""),
                                  Math.max(
                                    3,
                                    listWidth - (listWidth >= 30 ? 12 : 4),
                                  ),
                                )}
                                palette={palette}
                                active={active}
                                disabled={!!busy}
                                onSelect={() => {
                                  setThemeIndex(names.indexOf(name));
                                  applyTheme();
                                }}
                              />
                              {listWidth >= 30 && (
                                <text
                                  height={1}
                                  fg={colors.accent}
                                  selectable={false}
                                >
                                  <span bg={colors.bg}>{"  "}</span>{" "}
                                  <span bg={colors.surface}>{"  "}</span>{" "}
                                  <span bg={colors.accent}>{"  "}</span>
                                </text>
                              )}
                            </box>
                            {roomy && (
                              <text height={1} fg={palette.muted}>
                                {terminalLine(
                                  `${item.variant === "light" ? "Светлая" : "Тёмная"} · ${item.source}`,
                                  listWidth - 2,
                                )}
                              </text>
                            )}
                          </box>
                        );
                      })}
                  </box>
                  {wide && (
                    <box
                      width={innerWidth - listWidth}
                      height="100%"
                      paddingLeft={2}
                      flexDirection="column"
                    >
                      <text height={1} fg={palette.accent}>
                        <strong>{currentColors.label}</strong>
                      </text>
                      <text fg={palette.muted}>
                        {currentColors.description}
                      </text>
                      <text
                        height={1}
                        flexShrink={0}
                        marginTop={1}
                        fg={palette.yellow}
                      >
                        Разрешения и предупреждения
                      </text>
                      <text height={1} flexShrink={0} fg={palette.red}>
                        Ошибки и остановка
                      </text>
                      <text height={1} flexShrink={0} fg={palette.green}>
                        Завершённые действия
                      </text>
                      {currentColors.appearance?.logo &&
                        innerWidth - listWidth >= 38 && (
                          <box
                            flexDirection="row"
                            gap={1}
                            height={1}
                            flexShrink={0}
                            marginTop={1}
                          >
                            <LogoDecoration
                              animation={currentColors.appearance.logo}
                              palette={currentColors}
                              paused={false}
                            />
                            <text fg={currentColors.text}>
                              <strong>ChiselCode</strong>
                            </text>
                            <ActivityIndicator palette={currentColors} />
                          </box>
                        )}
                      <text marginTop={1} fg={palette.muted}>
                        Coder Mini, единые поверхности, мягкое выделение и
                        спокойные переходы. Анимации можно свести к минимуму
                        клавишей M.
                      </text>
                      <text marginTop={1} fg={palette.muted}>
                        Стрелки показывают тему во всём интерфейсе. Enter
                        сохраняет понравившийся вариант или нажмите Esc, чтобы
                        вернуться.
                      </text>
                    </box>
                  )}
                  {!names.length && (
                    <text fg={palette.muted}>Темы не найдены</text>
                  )}
                </box>
              </box>
            ) : screen === "login" ? (
              <box
                width="100%"
                height="100%"
                flexDirection="column"
                paddingLeft={1}
              >
                <text fg={palette.accent} height={1}>
                  <strong>Вход в {definition?.label ?? "аккаунт"}</strong>
                </text>
                <text marginTop={roomy ? 1 : 0} fg={palette.text}>
                  {challenge
                    ? "Откройте в браузере"
                    : busy
                      ? "Получаем код…"
                      : "Enter · получить код для входа"}
                </text>
                {challenge && (
                  <>
                    <text fg={palette.accent}>{challenge.url}</text>
                    <text marginTop={roomy ? 1 : 0} fg={palette.text}>
                      Код: <strong>{challenge.code}</strong>
                    </text>
                    <text fg={palette.muted}>
                      Ожидаем подтверждения · Esc отменить
                    </text>
                  </>
                )}
              </box>
            ) : field ? (
              <box width="100%" height="100%" flexDirection="column">
                <text height={1} fg={palette.accent}>
                  {labels[screen]}
                </text>
                <box
                  width="100%"
                  height={roomy ? 3 : 1}
                  marginTop={roomy ? 1 : 0}
                  border={roomy ? true : []}
                  borderStyle="rounded"
                  borderColor={
                    shellFocus === "content" ? palette.accent : palette.border
                  }
                  backgroundColor={palette.raised}
                  paddingLeft={1}
                  paddingRight={1}
                  flexDirection="row"
                >
                  {screen === "key" ? (
                    <SettingsSecretInput
                      value={editing}
                      onChange={setEditing}
                      onSubmit={submitField}
                      onFocus={() => setShellFocus("content")}
                      palette={palette}
                      compact={innerWidth < 35}
                      visibilityFocused={
                        active &&
                        !connectionConfirm &&
                        keyField &&
                        shellFocus === "secret-visibility"
                      }
                      active={
                        active &&
                        !connectionConfirm &&
                        shellFocus === "content" &&
                        keyField
                      }
                    />
                  ) : (
                    <input
                      key={screen}
                      id="settings-field"
                      width="100%"
                      value={editing}
                      focused={
                        active &&
                        !connectionConfirm &&
                        shellFocus === "content" &&
                        page === "connection"
                      }
                      maxLength={screen === "profile-id" ? 128 : 4096}
                      placeholder={
                        screen === "base-url"
                          ? "https://api.example.com"
                          : screen === "profile-id"
                            ? "например work"
                            : "Точное название модели"
                      }
                      backgroundColor={palette.raised}
                      focusedBackgroundColor={palette.raised}
                      textColor={palette.text}
                      focusedTextColor={palette.text}
                      placeholderColor={palette.muted}
                      onInput={(value) => {
                        setEditing(cleanSettingsInput(value));
                        setNotice("");
                      }}
                      onMouseDown={() => setShellFocus("content")}
                      onSubmit={submitField}
                    />
                  )}
                </box>
                {roomy && (
                  <text marginTop={1} fg={palette.muted}>
                    {screen === "key"
                      ? "Ключ сохраняется автоматически."
                      : screen === "profile-id"
                        ? "Уникальное имя для отдельного аккаунта этого сервиса."
                        : "Введите значение. Enter и Esc завершают запись."}
                  </text>
                )}
              </box>
            ) : (
              <>
                {showConnectionHeader && (
                  <box
                    height={1}
                    flexShrink={0}
                    flexDirection="row"
                    justifyContent="space-between"
                  >
                    <DialogAction
                      id="settings-profile-switcher"
                      label={screen === "profiles" ? "Профили" : "‹ Профили"}
                      palette={palette}
                      onSelect={() => open("profiles")}
                    />
                    {screen === "menu" && (
                      <text fg={palette.muted}>
                        {terminalLine(
                          values.label ||
                            values.profileId ||
                            "Новое подключение",
                          Math.max(1, innerWidth - 14),
                        )}
                      </text>
                    )}
                    {screen === "profiles" && !emptyOnboarding && (
                      <DialogAction
                        id="settings-new-profile"
                        label="+ Добавить"
                        palette={palette}
                        onSelect={newProfile}
                      />
                    )}
                  </box>
                )}
                {selector && !emptyOnboarding && (
                  <box
                    height={1}
                    flexShrink={0}
                    backgroundColor={palette.raised}
                    paddingLeft={1}
                  >
                    <input
                      key={screen}
                      id="settings-search"
                      value={query}
                      focused={
                        active &&
                        !connectionConfirm &&
                        shellFocus === "content" &&
                        page === "connection"
                      }
                      placeholder={
                        onboarding && screen !== "profiles"
                          ? "Поиск по названию или ID"
                          : `${labels[screen]} | поиск...`
                      }
                      onMouseDown={() => setShellFocus("content")}
                      backgroundColor={palette.raised}
                      focusedBackgroundColor={palette.raised}
                      textColor={palette.text}
                      focusedTextColor={palette.text}
                      placeholderColor={palette.muted}
                      onInput={(value) => {
                        const filter = () => {
                          setQuery(cleanSettingsInput(value));
                          setSelected(0);
                        };
                        if (onboarding) flushSync(filter);
                        else filter();
                      }}
                    />
                  </box>
                )}
                {emptyOnboarding && (
                  <text height={1} flexShrink={0} fg={palette.muted}>
                    Сохранённых профилей пока нет
                  </text>
                )}
                <box
                  width="100%"
                  flexGrow={1}
                  minHeight={0}
                  flexDirection="row"
                >
                  <box
                    width={listWidth}
                    height="100%"
                    flexDirection="column"
                    onMouseScroll={(event) => {
                      event.stopPropagation();
                      const direction = event.scroll?.direction;
                      if (
                        (!busy || busy === "models") &&
                        (direction === "up" || direction === "down")
                      )
                        setSelected((i) =>
                          Math.max(
                            0,
                            Math.min(
                              list.length - 1,
                              i + (direction === "up" ? -1 : 1),
                            ),
                          ),
                        );
                    }}
                  >
                    {page === "connection" && !loaded ? (
                      <text fg={palette.muted}>
                        {busy
                          ? "Загружаем подключение..."
                          : "Не удалось загрузить настройки"}
                      </text>
                    ) : (
                      list
                        .slice(first, first + visibleCount)
                        .map((item, offset) => (
                          // biome-ignore lint/a11y/noStaticElementInteractions: Enter also activates the selected item.
                          <box
                            key={item.id}
                            id={`settings-row-${item.id}`}
                            height={rowHeight}
                            flexShrink={0}
                            paddingLeft={1}
                            paddingRight={1}
                            backgroundColor={
                              shellFocus === "content" &&
                              first + offset === index
                                ? palette.raised
                                : palette.surface
                            }
                            flexDirection="column"
                            onMouseUp={(event) => {
                              if (event.button !== 0) return;
                              event.stopPropagation();
                              if (
                                busy &&
                                !(busy === "models" && item.id === "__manual")
                              )
                                return;
                              setSelected(first + offset);
                              if (selector) choose(first + offset);
                              else {
                                const row = rows[first + offset];
                                if (row) open(row.screen);
                              }
                            }}
                          >
                            <text
                              height={1}
                              fg={
                                shellFocus === "content" &&
                                first + offset === index
                                  ? palette.accent
                                  : palette.text
                              }
                            >
                              {terminalLine(
                                (shellFocus === "content" &&
                                first + offset === index
                                  ? "> "
                                  : "  ") +
                                  item.label +
                                  (!roomy && !selector
                                    ? `: ${safeValue(item.hint ?? "")}`
                                    : ""),
                                listWidth - 2,
                              )}
                            </text>
                            {roomy && (
                              <text height={1} fg={palette.muted}>
                                {terminalLine(
                                  safeValue(item.hint ?? ""),
                                  listWidth - 2,
                                )}
                              </text>
                            )}
                          </box>
                        ))
                    )}
                    {!list.length && loaded && (
                      <text fg={palette.muted}>Ничего не найдено</text>
                    )}
                  </box>
                  {wide && (
                    <box
                      width={innerWidth - listWidth}
                      height="100%"
                      paddingLeft={2}
                      flexDirection="column"
                    >
                      <text height={1} fg={palette.accent}>
                        <strong>
                          {selector ? labels[screen] : rows[menuIndex]?.label}
                        </strong>
                      </text>
                      <text marginTop={1} fg={palette.text}>
                        {safeValue(
                          selector
                            ? (choices[choiceIndex]?.label ?? "Нет результатов")
                            : (rows[menuIndex]?.value ?? ""),
                        )}
                      </text>
                      <text marginTop={1} fg={palette.muted}>
                        {selector
                          ? safeValue(choices[choiceIndex]?.hint ?? "")
                          : help}
                      </text>
                      {!selector && (
                        <text
                          marginTop={1}
                          fg={dirty ? palette.yellow : palette.green}
                        >
                          {dirty
                            ? "Сохранение изменений…"
                            : readyToUse
                              ? "Сохранено · готово к работе"
                              : "Сохранено · требуется настройка"}
                        </text>
                      )}
                    </box>
                  )}
                </box>
              </>
            )}
          </box>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: Tab also focuses this native panel. */}
          <box
            width="100%"
            height={page === "tools.mcp" ? bodyHeight : 0}
            visible={page === "tools.mcp" && !navigationOnly}
            overflow="hidden"
            onMouseDown={() => setShellFocus("content")}
          >
            {mcp ? (
              <OpenTuiMcp
                actions={mcp}
                embedded
                width={innerWidth}
                height={bodyHeight}
                palette={palette}
                active={active && page === "tools.mcp" && !navigationOnly}
                focused={shellFocus === "content"}
                controls={mcpControls}
                onDirty={recordDirty}
                onClose={() => {
                  setCompactDetail(false);
                  setShellFocus("navigation");
                }}
              />
            ) : (
              <text fg={palette.muted}>
                {getMcpActions
                  ? "Загружаем подключения…"
                  : "MCP недоступен в текущем приложении."}
              </text>
            )}
          </box>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: Tab also focuses this native panel. */}
          <box
            width="100%"
            height={page === "tools.skills" ? bodyHeight : 0}
            visible={page === "tools.skills" && !navigationOnly}
            overflow="hidden"
            onMouseDown={() => setShellFocus("content")}
          >
            {skillsVisited && skillsActions ? (
              <OpenTuiSkills
                actions={skillsActions}
                embedded
                width={innerWidth}
                height={bodyHeight}
                palette={palette}
                active={active && page === "tools.skills" && !navigationOnly}
                focused={shellFocus === "content"}
                controls={skillsControls}
                onClose={() => {
                  setCompactDetail(false);
                  setShellFocus("navigation");
                }}
                onChoose={
                  onChooseSkill
                    ? (skill) => close(() => onChooseSkill(skill))
                    : undefined
                }
                onCreate={
                  onCreateSkill ? () => close(onCreateSkill) : undefined
                }
                onEdit={
                  onEditSkill
                    ? (skill) => close(() => onEditSkill(skill))
                    : undefined
                }
              />
            ) : (
              <text fg={palette.muted}>
                Навыки недоступны в текущем приложении.
              </text>
            )}
          </box>
          {actions?.extensions && (
            <box
              width="100%"
              height={page === "extensions" ? bodyHeight : 0}
              visible={page === "extensions" && !navigationOnly}
            >
              <OpenTuiExtensions
                management={actions.extensions}
                root={actions.workspaceRoot}
                palette={palette}
                width={innerWidth}
                height={bodyHeight}
                active={active && page === "extensions" && !navigationOnly}
                focused={shellFocus === "content"}
                controls={extensionsControls}
                onOpenSection={changePage}
                onDirty={recordDirty}
                onFocus={() => setShellFocus("content")}
              />
            </box>
          )}
          {actions?.web && (
            <box
              height={page === "web" ? bodyHeight : 0}
              visible={page === "web"}
              overflow="hidden"
              flexShrink={0}
            >
              <OpenTuiWebSettings
                actions={actions.web}
                height={bodyHeight}
                palette={palette}
                active={
                  active &&
                  page === "web" &&
                  !navigationOnly &&
                  shellFocus === "content"
                }
                controls={webControls}
                onDirty={recordDirty}
                onClose={() => {}}
              />
            </box>
          )}
          {management && selectedExtension && (
            <box width="100%" height={bodyHeight} visible={!navigationOnly}>
              <OpenTuiExtensions
                key={`${selectedExtension.id}/${selectedExtension.revision}/${selectedExtension.digest}`}
                management={management}
                root={settingsRoot}
                sectionItem={selectedExtension}
                fieldTarget={fieldTarget}
                palette={palette}
                width={innerWidth}
                height={bodyHeight}
                active={active && !navigationOnly}
                focused={shellFocus === "content"}
                controls={sectionControls}
                onDirty={recordDirty}
                onFocus={() => setShellFocus("content")}
              />
            </box>
          )}
          {actions?.background &&
            availableSections.some(
              (item) => item.id === "builtin.background",
            ) && (
              <box
                width="100%"
                height={page === "builtin.background" ? bodyHeight : 0}
                visible={page === "builtin.background" && !navigationOnly}
              >
                <OpenTuiBackgroundSettings
                  actions={actions.background}
                  palette={palette}
                  width={innerWidth}
                  height={bodyHeight}
                  active={
                    active && page === "builtin.background" && !navigationOnly
                  }
                  focused={shellFocus === "content"}
                  controls={backgroundControls}
                  onDirty={recordDirty}
                />
              </box>
            )}
          {actions?.subagents &&
            availableSections.some(
              (item) => item.id === "builtin.subagents",
            ) && (
              <box
                width="100%"
                height={page === "builtin.subagents" ? bodyHeight : 0}
                visible={page === "builtin.subagents" && !navigationOnly}
              >
                <OpenTuiSubagentSettings
                  actions={actions.subagents}
                  palette={palette}
                  width={innerWidth}
                  height={bodyHeight}
                  active={
                    active && page === "builtin.subagents" && !navigationOnly
                  }
                  focused={shellFocus === "content"}
                  controls={subagentControls}
                  onDirty={recordDirty}
                />
              </box>
            )}
          {actions?.lsp &&
            availableSections.some((item) => item.id === "builtin.lsp") && (
              <box
                width="100%"
                height={page === "builtin.lsp" ? bodyHeight : 0}
                visible={
                  page === "builtin.lsp" &&
                  ((split && !settingsQuery) ||
                    (compactDetail && !settingsQuery))
                }
              >
                <OpenTuiLspSettings
                  actions={actions.lsp}
                  palette={palette}
                  width={innerWidth}
                  height={bodyHeight}
                  active={active && page === "builtin.lsp" && !navigationOnly}
                  focused={shellFocus === "content"}
                  fieldTarget={fieldTarget}
                  onFieldTargetHandled={() => setFieldTarget(undefined)}
                  controls={lspControls}
                  onDirty={recordDirty}
                  onChooseProject={
                    onChooseProject ? () => close(onChooseProject) : undefined
                  }
                />
              </box>
            )}
        </box>
      </box>
      {connectionConfirm && (
        <box
          position="absolute"
          left={1}
          top={1}
          width="100%"
          height={Math.max(1, popupHeight - 2)}
          backgroundColor={palette.surface}
          flexDirection="column"
        >
          <text fg={palette.yellow}>
            {connectionConfirm.type === "delete"
              ? `Удалить профиль ${values.label || connectionConfirm.profileId}?`
              : "Отключить аккаунт?"}
          </text>
          <DialogAction
            id="settings-connection-cancel"
            label="Отмена"
            active={connectionChoice === 0}
            palette={palette}
            onSelect={() => confirmConnection(0)}
          />
          <DialogAction
            id="settings-connection-discard"
            label={
              connectionConfirm.type === "delete" ? "Удалить" : "Отключить"
            }
            active={connectionChoice === 1}
            palette={palette}
            onSelect={() => confirmConnection(1)}
          />
        </box>
      )}
      {(notice || startupNotice) && (
        <text
          height={1}
          flexShrink={0}
          fg={
            (!notice && startupNotice) || noticeKind === "error"
              ? palette.red
              : noticeKind === "success"
                ? palette.green
                : palette.muted
          }
        >
          {terminalLine(safeValue(notice || startupNotice || ""), innerWidth)}
        </text>
      )}
      {navigationOnly ? (
        <text height={1} flexShrink={0} fg={palette.muted}>
          {terminalLine("↑↓ выбор · Tab области · Enter · Esc", surfaceWidth)}
        </text>
      ) : (
        <MenuActions
          id="settings-actions"
          actions={settingsMenuActions}
          navigation={{
            ...actionNavigation,
            area: shellFocus === "actions" ? "actions" : "content",
          }}
          width={surfaceWidth}
          palette={palette}
          framed={connectionPage}
          compact={simpleFooter || (!connectionPage && !roomy)}
        />
      )}
      {showHint && (
        <text height={1} fg={palette.muted}>
          {terminalLine(
            page !== "web" && busy
              ? busy === "models"
                ? "Загружаем модели… · доступен ручной ввод"
                : busy === "check"
                  ? "Проверяем подключение... | Esc закрыть"
                  : "Подождите..."
              : shellFocus === "actions"
                ? review &&
                  actionNavigation.action?.id === "settings-use-profile"
                  ? "Enter · использовать   Tab · параметры   ←→ · кнопки"
                  : "←→ · Enter · Esc"
                : shellFocus === "secret-visibility"
                  ? "Enter · показать / скрыть   Tab · дальше"
                  : emptyOnboarding
                    ? "Enter · добавить   Tab · действия"
                    : connectionPage && field
                      ? "Enter · готово   Tab · кнопки   Esc · назад"
                      : connectionPage && selector
                        ? "↑↓ · выбор   Enter · открыть   Tab · кнопки"
                        : innerWidth >= 70
                          ? "Tab области · ←→ действия · Esc"
                          : innerWidth >= 32
                            ? "Tab фокус · Esc назад"
                            : "Tab · Esc назад",
            innerWidth,
          )}
        </text>
      )}
    </OpenTuiDialog>
  );
}
