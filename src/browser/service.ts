import { constants } from "node:fs";
import { chmod, mkdtemp, open, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, BrowserContext, Page, Response } from "playwright-core";
import { loadGlobalConfig } from "../config/load.js";
import { abortable } from "../extensions/lifecycle.js";
import { cancelled, RuntimeError } from "../runtime/errors.js";
import type { RuntimeEvent } from "../runtime/events.js";
import type { ConversationToolOwner } from "../tools/types.js";
import { type Activity, operations, recordActivity } from "./activity.js";
import { fromBrowserPanel } from "./capability.js";
import {
  browserUrl,
  destinations,
  readBrowserPolicy,
  requireOrigin,
} from "./config.js";
import { startEgress } from "./egress.js";
import {
  browserInstallState,
  dependencies,
  installBrowser,
  loadChromium,
} from "./install.js";
import { chromiumLauncher, proxyUrl } from "./launcher.js";
import { type Frame, LiveView } from "./live.js";
import { modelCapture } from "./model-capture.js";
import { BrowserPage, cleanUrl, type Query, viewports } from "./page.js";
import { type Check, compareImages } from "./qa.js";
import { type BrowserPreference, updateBrowserPreference } from "./settings.js";

export type BrowserAction = Query & {
  generation?: number;
  destinations?: string[];
  region?: { x: number; y: number; width: number; height: number };
  compare?: string;
  to?: string;
  state?:
    | "visible"
    | "hidden"
    | "attached"
    | "detached"
    | "checked"
    | "disabled"
    | "enabled";
  path?: string;
  waitFor?: "element" | "navigation" | "response";
  expectedText?: string;
  timeout?: number;
  tab?: string;
  origin?: string;
  url?: string;
  modelImage?: boolean;
  fullPage?: boolean;
  action?:
    | "back"
    | "forward"
    | "handoff"
    | "reload"
    | "close"
    | "select"
    | "refresh"
    | "viewport";
  preset?: keyof typeof viewports;
  width?: number;
  height?: number;
  ref?: string;
  selector?: string;
  operation?:
    | "dblclick"
    | "hover"
    | "drag"
    | "check"
    | "uncheck"
    | "click"
    | "fill"
    | "select"
    | "press"
    | "scroll";
  value?: string;
  mask?: string;
};
type Engine = {
  browser: Browser;
  context: BrowserContext;
  proxy: Awaited<ReturnType<typeof startEgress>>;
  work: string;
  origin: string;
  destinations: string[];
  monitor: ReturnType<typeof setInterval>;
};
type Artifact = {
  hash: string;
  path: string;
  id: string;
  mask?: string;
  viewport?: string;
  expiry: ReturnType<typeof setTimeout>;
};

export type ManualInput =
  | { click: { x: number; y: number } }
  | { scroll: number }
  | { key: string }
  | { text: string };
export type Section =
  | "page"
  | "actions"
  | "console"
  | "network"
  | "elements"
  | "captures"
  | "checks"
  | "settings";
type Owner = {
  id: string;
  generation: number;
  manual: boolean;
  pausing?: boolean;
  permission?: { origin: string; decide: (grant: boolean) => void };
  confidential: boolean;
  interrupted: boolean;
  fullscreen: boolean;
  activity: Activity[];
  detail?: string;
  suggestions?: string[];
  diagnostic?: string;
  live: LiveView;
  rate: "auto" | "slow" | "off";
  opened: boolean;
  signal: AbortSignal;
  disposeListener: () => void;
  tabs: Map<string, BrowserPage>;
  selected?: string;
  engine?: Engine;
  starting?: Promise<Engine>;
  closingEngine?: Promise<void>;
  queue: Promise<unknown>;
  pending: number;
  visible: boolean;
  draft?: string;
  section?: Section;
  busy: boolean;
  error?: string;
  recovery: boolean;
  closing?: Promise<void>;
  artifacts: Set<Artifact>;
};

function checkNavigation(response: Response | null) {
  if (response && response.status() >= 400)
    throw new RuntimeError(
      "BROWSER_NAVIGATION_FAILED",
      `При переходе получен код HTTP ${response.status()}.`,
    );
}

async function deadline<T>(task: Promise<T>, message: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new RuntimeError("BROWSER_RECOVERY_REQUIRED", message)),
          9_000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** One service per canonical workspace activation. Only host-owned conversation
 * signals can keep a browser alive across invocations. */
export class BrowserService {
  private readonly owners = new Map<string, Owner>();
  private readonly listeners = new Set<() => void>();
  private readonly installations = new Set<Promise<unknown>>();
  private revision = 0;
  private progress?: string;
  private disposed = false;
  constructor(
    private readonly root: string,
    private readonly configPath?: string,
  ) {}

  private changed() {
    this.revision++;
    for (const listener of this.listeners) listener();
  }

  subscribe(changed: () => void) {
    this.listeners.add(changed);
    return {
      dispose: () => {
        this.listeners.delete(changed);
      },
    };
  }

  private async policy(origin?: string) {
    if (this.disposed)
      throw new RuntimeError(
        "BROWSER_ACCESS_DENIED",
        "Расширение браузера отключено.",
      );
    const current = await readBrowserPolicy(this.root, this.configPath);
    if (this.disposed)
      throw new RuntimeError(
        "BROWSER_ACCESS_DENIED",
        "Расширение браузера отключено.",
      );
    requireOrigin(current, origin);
    return current;
  }

  private owner(identity: ConversationToolOwner) {
    cancelled(identity.signal);
    const found = this.owners.get(identity.id);
    if (found) {
      if (found.signal !== identity.signal || found.closing)
        throw new RuntimeError(
          "BROWSER_RECOVERY_REQUIRED",
          "Предыдущая беседа ещё закрывает браузер.",
        );
      return found;
    }
    if (this.owners.size >= 24)
      throw new RuntimeError(
        "BROWSER_LIMIT",
        "Достигнут лимит бесед с браузером.",
      );
    const onAbort = () => {
      void this.closeOwner(identity.id).catch(() => {});
    };
    const owner: Owner = {
      id: identity.id,
      generation: 0,
      manual: false,
      confidential: false,
      interrupted: false,
      fullscreen: false,
      activity: [],
      rate: "auto",
      opened: false,
      live: new LiveView(
        () =>
          owner.visible && !owner.closing && owner.rate !== "off"
            ? owner.tabs.get(owner.selected ?? "")
            : undefined,
        () => owner.rate === "slow",
      ),
      signal: identity.signal,
      disposeListener: () =>
        identity.signal.removeEventListener("abort", onAbort),
      tabs: new Map(),
      queue: Promise.resolve(),
      pending: 0,
      visible: false,
      busy: false,
      recovery: false,
      artifacts: new Set(),
    };
    identity.signal.addEventListener("abort", onAbort, { once: true });
    this.owners.set(identity.id, owner);
    return owner;
  }

  presentation(id?: string) {
    const owner = id ? this.owners.get(id) : undefined;
    return {
      fullscreen: owner?.fullscreen ?? false,
      manual: owner?.manual ?? false,
      pausing: owner?.pausing ?? false,
      requested: owner?.permission?.origin,
      confidential: owner?.confidential ?? false,
      rate: owner?.rate,
      detail: owner?.detail,
      progress: this.progress,
      suggestions: owner?.suggestions ?? [],
      diagnostic: owner?.diagnostic,
      draft: owner?.draft,
      section: owner?.section ?? "page",
      visible: owner?.visible ?? false,
      revision: this.revision,
    };
  }

  setPresentation(
    id: string | undefined,
    update: {
      fullscreen?: boolean;
      detail?: string;
      draft?: string;
      section?: Owner["section"];
      visible?: boolean;
    },
  ) {
    const owner = id ? this.owners.get(id) : undefined;
    if (!owner || owner.closing) return;
    Object.assign(owner, update);
    if (!owner.visible) {
      owner.permission?.decide(false);
      owner.live.clear();
      owner.fullscreen = false;
    } else if (update.visible) owner.live.refresh();
    this.changed();
  }

  async toggle(identity: ConversationToolOwner) {
    await this.policy();
    return this.setPanel(identity);
  }

  setPanel(identity: ConversationToolOwner, visible?: boolean) {
    if (this.disposed)
      throw new RuntimeError("BROWSER_ACCESS_DENIED", "Браузер отключён.");
    const owner = this.owner(identity);
    owner.opened = true;
    this.setPresentation(identity.id, { visible: visible ?? !owner.visible });
    return owner.visible;
  }

  suggestions(id: string, values: string[]) {
    const owner = this.owners.get(id);
    if (
      !owner ||
      JSON.stringify(owner.suggestions ?? []) === JSON.stringify(values)
    )
      return;
    owner.suggestions = values;
    this.changed();
  }
  async requestOrigin(
    identity: ConversationToolOwner,
    origin: string,
    signal?: AbortSignal,
  ) {
    if (!this.listeners.size) return;
    const owner = this.owner(identity);
    const policy = await this.policy();
    if (
      owner.closing ||
      owner.permission ||
      owner.manual ||
      owner.pausing ||
      policy.origins.includes(origin) ||
      (policy.ceiling && !policy.ceiling.includes(origin)) ||
      (owner.opened ? !owner.visible : !policy.autoOpen)
    )
      return;
    owner.opened = true;
    owner.visible = true;
    const decision = Promise.withResolvers<boolean>();
    owner.permission = { origin, decide: decision.resolve };
    this.changed();
    try {
      const signals = [identity.signal, AbortSignal.timeout(60000)];
      if (signal) signals.push(signal);
      const granted = await abortable(
        () => decision.promise,
        AbortSignal.any(signals),
      );
      if (!granted)
        throw new RuntimeError(
          "BROWSER_ACCESS_DENIED",
          "Пользователь не разрешил адрес сервера.",
        );
    } finally {
      owner.permission = undefined;
      this.changed();
    }
  }
  declineOrigin(id: string, origin: string) {
    const permission = this.owners.get(id)?.permission;
    if (permission?.origin === origin) permission.decide(false);
  }
  async diagnose(id: string) {
    const owner = this.owners.get(id);
    if (!owner) return;
    const missing = await dependencies();
    owner.diagnostic = missing.length
      ? "Нужны " + missing.join(", ")
      : "Bubblewrap, Python, unzip и пространства имён доступны";
    this.changed();
  }
  async clear(id: string) {
    const owner = this.owners.get(id);
    if (!owner || owner.pending) return;
    await this.stopEngine(owner);
    for (const artifact of owner.artifacts) {
      clearTimeout(artifact.expiry);
      await rm(artifact.path, { recursive: true, force: true });
      owner.artifacts.delete(artifact);
    }
    owner.activity.length = 0;
    owner.draft = undefined;
    owner.error = undefined;
    this.changed();
  }
  async settings() {
    const config = await loadGlobalConfig(this.configPath);
    return { options: config.browser, profiles: Object.keys(config.profiles) };
  }
  async preference(id: string, change: BrowserPreference) {
    const owner = this.owners.get(id);
    if (!owner || owner.closing || !owner.visible) return;
    await this.policy();
    await updateBrowserPreference(this.configPath, change);
    if ("origin" in change && owner.permission?.origin === change.origin)
      owner.permission.decide(change.grant);
    if ("live" in change) {
      for (const other of this.owners.values()) {
        other.rate = change.live;
        other.live.clear();
        other.live.refresh();
      }
    }
    this.changed();
  }
  watch(id: string, consumer: (frame?: Frame) => void) {
    return this.owners.get(id)?.live.watch(consumer);
  }
  async evidence(id: string, capture: string) {
    const owner = this.owners.get(id);
    const artifact =
      owner && [...owner.artifacts].find((a) => a.id === capture);
    if (!artifact || owner?.closing) return;
    const file = await open(
      join(artifact.path, "capture.png"),
      constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
    );
    let bytes: Buffer;
    try {
      const info = await file.stat();
      if (!info.isFile() || info.size > 2 * 1024 * 1024) return;
      bytes = Buffer.alloc(info.size);
      if ((await file.read(bytes)).bytesRead !== bytes.length) return;
    } finally {
      await file.close();
    }
    if (
      !owner?.artifacts.has(artifact) ||
      owner.closing ||
      new Bun.CryptoHasher("sha256").update(bytes).digest("hex") !==
        artifact.hash
    )
      return;
    return bytes;
  }
  activity(id: string) {
    return this.owners.get(id)?.activity ?? [];
  }
  observe(identity: ConversationToolOwner, event: RuntimeEvent) {
    if (
      this.disposed ||
      identity.signal.aborted ||
      !event.name?.startsWith("ext:builtin.browser:") ||
      event.name.endsWith(":status") ||
      event.name.endsWith(":panel") ||
      event.name.endsWith(":diagnostics")
    )
      return;
    let owner: Owner;
    try {
      owner = this.owner(identity);
    } catch {
      // The executor reports owner limits and lifecycle errors. Observers never interrupt it.
      return;
    }
    const row = recordActivity(
      owner.activity,
      identity.id,
      event,
      owner.selected,
    );
    if (!row) return;
    if (event.type === "tool_queued" && !owner.opened) {
      void this.policy()
        .then((policy) => {
          if (owner.opened || owner.closing) return;
          owner.opened = true;
          owner.rate = policy.live;
          if (policy.autoOpen)
            this.setPresentation(identity.id, { visible: true });
        })
        .catch(() => {});
    }
    this.changed();
  }
  requestControl(id: string) {
    const owner = this.owners.get(id);
    if (!owner || owner.closing || owner.manual || owner.pausing) return;
    // The host queues UI operations behind the active turn. Reject further
    // browser work (including previously approved plans) immediately.
    owner.pausing = true;
    owner.generation++;
    this.changed();
    return () => {
      if (!owner.pausing) return;
      owner.pausing = false;
      this.changed();
    };
  }
  async resume(id: string) {
    const owner = this.owners.get(id);
    if (!owner?.manual || owner.closing) return;
    await owner.queue;
    if (owner.pending || !owner.manual) return;
    owner.generation++;
    if (owner.confidential) await this.stopEngine(owner);
    for (const tab of owner.tabs.values()) tab.invalidate();
    owner.manual = false;
    owner.interrupted = true;
    this.localActivity(owner, "resume", "Обновите снимок перед продолжением");
    owner.live.refresh();
    this.changed();
  }
  private localActivity(owner: Owner, operation: string, result?: string) {
    owner.activity.unshift({
      id: crypto.randomUUID(),
      owner: owner.id,
      time: new Date().toISOString(),
      tab: owner.selected,
      operation,
      status: "done",
      result,
    });
    owner.activity.splice(60);
  }
  manualInput(id: string, frame: Frame, input: ManualInput) {
    const owner = this.owners.get(id);
    if (
      !owner?.manual ||
      owner.busy ||
      !owner.visible ||
      owner.pending >= 32 ||
      owner.closing ||
      Date.now() - frame.time > 3500
    )
      return;
    const generation = owner.generation;
    const tab = owner.tabs.get(frame.tab);
    if (!tab || owner.selected !== tab.id || frame.revision !== tab.revision)
      return;
    owner.pending++;
    const work = owner.queue.then(async () => {
      if (
        !owner.engine ||
        owner.generation !== generation ||
        !owner.visible ||
        owner.closing ||
        owner.selected !== tab.id
      )
        return;
      const policy = await this.policy(owner.engine.origin);
      if (
        owner.engine?.destinations.some(
          (target) => !policy.origins.includes(target),
        )
      )
        return;
      if (
        !owner.engine ||
        owner.generation !== generation ||
        owner.closing ||
        !owner.visible ||
        owner.selected !== tab.id
      )
        return;
      const page = tab.page;
      if (frame.revision !== tab.revision || Date.now() - frame.time > 3500)
        return;
      if ("click" in input) {
        const { x, y } = input.click;
        if (x < 0 || y < 0 || x >= frame.width || y >= frame.height) return;
        await page.mouse.click(x, y);
      } else if ("scroll" in input)
        await page.mouse.wheel(0, Math.sign(input.scroll) * 240);
      else {
        if (!owner.confidential) {
          owner.confidential = true;
          for (const page of owner.tabs.values()) page.protect();
        }
        if ("text" in input)
          await page.keyboard.insertText(input.text.slice(0, 500));
        else await page.keyboard.press(input.key);
      }
      this.localActivity(
        owner,
        "click" in input ? "click" : "scroll" in input ? "scroll" : "fill",
        "Вручную",
      );
    });
    owner.queue = work
      .catch(() => {
        owner.error = "Ручное действие не выполнено.";
      })
      .finally(() => {
        owner.pending--;
        owner.live.refresh();
        this.changed();
      });
  }
  async stopLoading(id: string) {
    const owner = this.owners.get(id);
    if (!owner?.engine || !owner.visible || !owner.busy) return;
    const tab = this.tab(owner);
    await this.policy(owner.engine.origin);
    const session = await owner.engine.context.newCDPSession(tab.page);
    try {
      await session.send("Page.stopLoading");
      this.localActivity(owner, "stop");
    } finally {
      await session.detach();
    }
  }
  async install(signal?: AbortSignal, repair = false) {
    await this.policy();
    const work = installBrowser(
      signal,
      (stage) => {
        this.progress = stage;
        this.changed();
      },
      repair,
    );
    this.installations.add(work);
    try {
      await work;
      return { state: "ready" };
    } finally {
      this.installations.delete(work);
      this.progress = undefined;
      this.changed();
    }
  }

  private tab(owner: Owner | undefined, id?: string) {
    const key = id ?? owner?.selected;
    const tab = key ? owner?.tabs.get(key) : undefined;
    if (!tab)
      throw new RuntimeError(
        "BROWSER_STALE",
        "Выберите открытую вкладку из списка браузера.",
      );
    if (tab.status === "crashed")
      throw new RuntimeError(
        "BROWSER_CRASHED",
        "Страница завершилась аварийно. Закройте вкладку и откройте новую.",
      );
    return tab;
  }

  async prepare(
    id: string,
    input: BrowserAction,
    invocation?: string,
    identity?: ConversationToolOwner,
  ) {
    const owner = this.owners.get(id);
    const url = input.url ? browserUrl(input.url) : undefined;
    const current = owner?.tabs
      .get(input.tab ?? owner.selected ?? "")
      ?.page.url();
    const actual = current && URL.parse(current)?.origin;
    const origin =
      url?.origin ??
      (actual && owner?.engine?.destinations.includes(actual)
        ? actual
        : owner?.engine?.origin);
    if (
      (owner?.manual && (owner.confidential || !fromBrowserPanel(identity))) ||
      (owner?.pausing && input.action !== "handoff")
    )
      throw new RuntimeError(
        "BROWSER_STALE",
        "Браузером управляет пользователь. Дождитесь возврата управления.",
      );
    if (
      owner?.interrupted &&
      !fromBrowserPanel(identity) &&
      !url &&
      input.action !== "refresh" &&
      input.action !== "close"
    )
      throw new RuntimeError(
        "BROWSER_STALE",
        "Пользователь изменил страницу. Получите navigate refresh и проверьте состояние. Не повторяйте действие автоматически.",
      );
    const policy = await this.policy(origin);
    if (owner) owner.rate = policy.live;
    if (owner?.recovery)
      throw new RuntimeError(
        "BROWSER_RECOVERY_REQUIRED",
        "Очистка браузера не подтверждена.",
      );
    if (url && owner?.engine && !owner.engine.destinations.includes(url.origin))
      throw new RuntimeError(
        "BROWSER_ACCESS_DENIED",
        "Закройте вкладки текущего профиля перед сменой группы адресов.",
      );
    const tab = url
      ? undefined
      : input.action === "close"
        ? (input.tab ?? owner?.selected)
        : this.tab(owner, input.tab).id;
    if (!url && !tab)
      throw new RuntimeError("BROWSER_STALE", "Нет открытых вкладок.");
    const row = owner?.activity.find((row) => row.id === invocation);
    if (row) {
      row.target = origin;
      row.tab = tab;
    }
    return {
      ...input,
      origin,
      url: url?.href,
      tab,
      generation: owner?.generation ?? 0,
      destinations:
        owner?.engine?.destinations ??
        (origin ? destinations(policy.origins, origin) : []),
    };
  }

  async view(id?: string, tabId?: string) {
    const owner = id ? this.owners.get(id) : undefined;
    const policy = await this.policy();
    const accessible =
      !owner?.engine ||
      owner.engine.destinations.every((target) =>
        policy.origins.includes(target),
      );
    const selected = accessible
      ? owner?.tabs.get(tabId ?? owner.selected ?? "")
      : undefined;
    if (tabId && !selected)
      throw new RuntimeError(
        "BROWSER_STALE",
        "Выберите открытую вкладку из списка браузера.",
      );
    return {
      revision: this.revision,
      visible: owner?.visible ?? false,
      control: owner?.manual
        ? "user"
        : owner?.interrupted
          ? "refresh_required"
          : "agent",
      busy: owner?.busy ?? false,
      error: owner?.error,
      runtime: owner?.recovery
        ? "recovery_required"
        : await browserInstallState(),
      tabs: accessible
        ? [...(owner?.tabs.values() ?? [])].map((tab) => this.describe(tab))
        : [],
      selected: selected?.id,
      page: selected ? this.describe(selected) : undefined,
      snapshot: selected?.snapshot,
      preview: selected?.preview,
      console: selected?.latestLogs("console") ?? [],
      network: selected?.latestLogs("network") ?? [],
    };
  }

  async diagnostics(
    id: string,
    kind: "console" | "network",
    tabId?: string,
    after?: number,
    type?: string,
  ) {
    const owner = this.owners.get(id);
    if (owner?.manual)
      throw new RuntimeError(
        "BROWSER_STALE",
        "Пользователь управляет браузером.",
      );
    const policy = await this.policy(owner?.engine?.origin);
    for (const target of owner?.engine?.destinations ?? [])
      requireOrigin(policy, target);
    return this.tab(owner, tabId).logs(kind, after, type);
  }

  private describe(tab: BrowserPage) {
    return {
      id: tab.id,
      url: tab.url,
      title: tab.title,
      status: tab.status,
      viewport: tab.page.viewportSize(),
    };
  }

  private async start(owner: Owner, origin: string, targets: string[]) {
    if (owner.closingEngine) await owner.closingEngine;
    cancelled(owner.signal);
    await this.policy(origin);
    cancelled(owner.signal);
    if (owner.recovery)
      throw new RuntimeError(
        "BROWSER_RECOVERY_REQUIRED",
        "Очистка предыдущего браузера не подтверждена.",
      );
    if (owner.engine) {
      if (!owner.engine.destinations.includes(origin))
        throw new RuntimeError(
          "BROWSER_ACCESS_DENIED",
          "Перед сменой адреса закройте вкладки.",
        );
      return owner.engine;
    }
    if (
      [...this.owners.values()].filter(
        (item) => item.starting || item.engine || item.closingEngine,
      ).length >= 3
    )
      throw new RuntimeError(
        "BROWSER_LIMIT",
        "В проекте уже запущены три браузера.",
      );
    const start = this.launch(owner, origin, targets);
    owner.starting = start;
    try {
      return await start;
    } finally {
      if (owner.starting === start) owner.starting = undefined;
    }
  }

  private async launch(
    owner: Owner,
    origin: string,
    targets: string[],
  ): Promise<Engine> {
    const { chromium, executableDir } = await loadChromium();
    const work = await mkdtemp("/tmp/chisel-browser-");
    let proxy: Engine["proxy"] | undefined;
    let browser: Browser | undefined;
    try {
      const socket = join(work, "egress.sock");
      const launcher = join(work, "chromium");
      await writeFile(launcher, chromiumLauncher, { mode: 0o700, flag: "wx" });
      const allowed = () =>
        this.policy(origin).then(
          (policy) =>
            !owner.closing &&
            targets.every((target) => policy.origins.includes(target)),
          () => false,
        );
      proxy = await startEgress(socket, targets, allowed);
      await chmod(socket, 0o600);
      cancelled(owner.signal);
      browser = await chromium.launch({
        executablePath: launcher,
        headless: true,
        chromiumSandbox: true,
        timeout: 10_000,
        handleSIGINT: false,
        handleSIGTERM: false,
        handleSIGHUP: false,
        env: {
          CHISEL_BROWSER_CHROMIUM: executableDir,
          CHISEL_BROWSER_SOCKET: socket,
          PATH: "/usr/bin:/bin",
          HOME: work,
        },
        args: [
          `--proxy-server=${proxyUrl}`,
          "--proxy-bypass-list=<-loopback>",
          "--disable-quic",
          "--disable-external-intent-requests",
          "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
          "--disable-dev-shm-usage",
          "--disable-extensions",
        ],
      });
      cancelled(owner.signal);
      const context = await browser.newContext({
        viewport: viewports.desktop,
        acceptDownloads: false,
        serviceWorkers: "block",
        permissions: [],
      });
      // Popup targets remain subject to the same proxy even before this event.
      context.on("page", (page) => {
        if (context.pages().length > 4) void page.close().catch(() => {});
        else
          void page
            .opener()
            .then((opener) => (opener ? page.close() : undefined))
            .catch(() => {});
      });
      const monitor = setInterval(() => {
        void allowed().then((ok) => {
          if (!ok && owner.engine?.monitor === monitor)
            void this.stopEngine(owner, "Доступ к адресу отозван.").catch(
              () => {},
            );
        });
      }, 750);
      monitor.unref();
      const engine = {
        browser,
        context,
        proxy,
        work,
        origin,
        destinations: targets,
        monitor,
      };
      owner.engine = engine;
      browser.on("disconnected", () => {
        if (owner.engine === engine)
          void this.stopEngine(owner, "Chromium завершился аварийно.").catch(
            () => {},
          );
      });
      return engine;
    } catch (error) {
      const attempts = await Promise.allSettled([
        browser &&
          deadline(browser.close(), "Выход из Chromium не подтверждён."),
        proxy?.close(),
      ]);
      await rm(work, { recursive: true, force: true });
      if (attempts.some((attempt) => attempt.status === "rejected")) {
        owner.recovery = true;
        throw new RuntimeError(
          "BROWSER_RECOVERY_REQUIRED",
          "Не удалось подтвердить очистку браузера.",
        );
      }
      if (error instanceof RuntimeError) throw error;
      throw new RuntimeError(
        "BROWSER_UNAVAILABLE",
        "Не удалось запустить Chromium. Проверьте Bubblewrap, пространства имён, Python 3 и библиотеки Chromium.",
      );
    }
  }

  private stopEngine(owner: Owner, error?: string) {
    if (owner.closingEngine) return owner.closingEngine;
    const engine = owner.engine;
    if (!engine) return Promise.resolve();
    owner.engine = undefined;
    owner.live.clear();
    owner.confidential = false;
    owner.manual = false;
    owner.generation++;
    clearInterval(engine.monitor);
    for (const tab of owner.tabs.values()) tab.invalidate();
    owner.tabs.clear();
    owner.selected = undefined;
    owner.error = error;
    const stop = (async () => {
      const cleanup = await Promise.allSettled([
        deadline(engine.browser.close(), "Выход из Chromium не подтверждён."),
        deadline(engine.proxy.close(), "Остановка прокси не подтверждена."),
      ]);
      await rm(engine.work, { recursive: true, force: true });
      if (cleanup.some((result) => result.status === "rejected"))
        throw new RuntimeError(
          "BROWSER_RECOVERY_REQUIRED",
          "Не удалось подтвердить очистку браузера.",
        );
    })();
    owner.closingEngine = stop
      .catch((cause) => {
        owner.recovery = true;
        throw cause;
      })
      .finally(() => {
        owner.closingEngine = undefined;
        this.changed();
      });
    this.changed();
    return owner.closingEngine;
  }

  private async closePage(owner: Owner, tab: BrowserPage) {
    owner.live.clear();
    tab.invalidate();
    owner.tabs.delete(tab.id);
    if (owner.selected === tab.id)
      owner.selected = [...owner.tabs.keys()].at(-1);
    try {
      await deadline(tab.page.close(), "Закрытие вкладки не подтверждено.");
    } catch (error) {
      await this.stopEngine(owner);
      throw error;
    }
    if (!owner.tabs.size) await this.stopEngine(owner);
  }

  private closeOwner(id: string) {
    const owner = this.owners.get(id);
    if (!owner) return Promise.resolve();
    owner.permission?.decide(false);
    owner.closing ??= Promise.resolve().then(async () => {
      owner.live.clear();
      owner.disposeListener();
      await owner.starting?.catch(() => {});
      const [engine] = await Promise.allSettled([this.stopEngine(owner)]);
      await owner.queue;
      const artifacts = await Promise.allSettled(
        [...owner.artifacts].map((artifact) => {
          clearTimeout(artifact.expiry);
          return rm(artifact.path, { recursive: true, force: true });
        }),
      );
      if (
        owner.recovery ||
        engine.status === "rejected" ||
        artifacts.some((result) => result.status === "rejected")
      ) {
        owner.recovery = true;
        throw new RuntimeError(
          "BROWSER_RECOVERY_REQUIRED",
          "Очистка предыдущего браузера не подтверждена.",
        );
      }
      this.owners.delete(id);
      this.changed();
    });
    return owner.closing;
  }

  async dispose() {
    this.disposed = true;
    const results = await Promise.allSettled([
      ...[...this.owners.keys()].map((id) => this.closeOwner(id)),
      ...[...this.installations].map((work) => work.catch(() => {})),
    ]);
    this.listeners.clear();
    if (results.some((result) => result.status === "rejected"))
      throw new RuntimeError(
        "BROWSER_RECOVERY_REQUIRED",
        "Очистка браузера не подтверждена.",
      );
  }

  private async saveScreenshot(
    owner: Owner,
    capture: Awaited<ReturnType<BrowserPage["screenshot"]>>,
    input: BrowserAction,
    viewport: string,
  ) {
    if (owner.artifacts.size >= 8)
      throw new RuntimeError(
        "BROWSER_LIMIT",
        "Уже сохранено восемь снимков. Дождитесь истечения срока хранения или очистите данные беседы.",
      );
    const dir = await mkdtemp("/tmp/chisel-capture-");
    const path = join(dir, "capture.png");
    const remove = async () => rm(dir, { recursive: true, force: true });
    try {
      await writeFile(path, capture.png, { mode: 0o600, flag: "wx" });
    } catch (error) {
      await remove();
      throw error;
    }
    const artifact: Artifact = {
      hash: new Bun.CryptoHasher("sha256").update(capture.png).digest("hex"),
      path: dir,
      id: crypto.randomUUID(),
      mask: input.mask,
      viewport,
      expiry: setTimeout(() => {
        void remove()
          .then(() => {
            owner.artifacts.delete(artifact);
            for (const row of owner.activity)
              if (row.screenshot === pathToFileURL(path).href)
                row.screenshot = undefined;
            this.changed();
          })
          .catch(() => {});
      }, 15 * 60_000),
    };
    artifact.expiry.unref();
    owner.artifacts.add(artifact);
    return {
      id: artifact.id,
      uri: pathToFileURL(path).href,
      width: capture.width,
      height: capture.height,
      modelImage: "unavailable",
    };
  }

  run(
    identity: ConversationToolOwner,
    input: BrowserAction,
    kind:
      | "open"
      | "navigate"
      | "interact"
      | "inspect"
      | "screenshot"
      | "check"
      | "wait",
    signal?: AbortSignal,
    offerImage?: (origin: string, png: Uint8Array) => Promise<boolean>,
    invocation?: string,
  ) {
    const owner = this.owner(identity);
    if (owner.pending >= 6)
      throw new RuntimeError("BROWSER_LIMIT", "Очередь браузера заполнена.");
    owner.pending++;
    const operation = owner.queue.then(async () => {
      cancelled(signal);
      cancelled(owner.signal);
      if (owner.closing || owner.recovery)
        throw new RuntimeError(
          "BROWSER_RECOVERY_REQUIRED",
          "Беседа закрывается.",
        );
      const policy = await this.policy(input.origin);
      if (
        (owner.manual && (owner.confidential || !fromBrowserPanel(identity))) ||
        (owner.pausing && input.action !== "handoff") ||
        owner.generation !== input.generation ||
        !input.destinations?.every((origin) => policy.origins.includes(origin))
      )
        throw new RuntimeError(
          "BROWSER_STALE",
          "После подтверждения состояние изменилось. Проверьте вкладки и доступ.",
        );
      const row = owner.activity.find((r) => r.id === invocation);
      const actionSignal = signal
        ? AbortSignal.any([signal, owner.signal])
        : owner.signal;
      owner.busy = true;
      owner.error = undefined;
      this.changed();
      let tab: BrowserPage | undefined;
      const cursor = owner.tabs.get(input.tab ?? "")?.cursor ?? 0;
      let launch: Promise<Engine> | undefined;
      let openingPage: Promise<Page> | undefined;
      try {
        if (kind === "open") {
          if (!input.origin || !input.url)
            throw new Error("Отсутствует адрес страницы.");
          if (owner.tabs.size >= 4)
            throw new RuntimeError(
              "BROWSER_LIMIT",
              "Закройте одну из четырёх открытых вкладок.",
            );
          launch = this.start(owner, input.origin, input.destinations);
          const engine = await abortable(
            () => launch as Promise<Engine>,
            actionSignal,
          );
          openingPage = engine.context.newPage();
          const page = await abortable(
            () => openingPage as Promise<Page>,
            actionSignal,
          );
          tab = new BrowserPage(crypto.randomUUID(), page, (diagnostic) => {
            if (
              !diagnostic ||
              owner.section === "network" ||
              owner.section === "console"
            )
              this.changed();
          });
          owner.tabs.set(tab.id, tab);
          owner.selected = tab.id;
          owner.live.clear();
          owner.live.refresh();
          owner.draft = undefined;
          if (row) row.tab = tab.id;
          const opened = tab;
          page.once("close", () => {
            if (owner.tabs.get(opened.id) !== opened) return;
            owner.tabs.delete(opened.id);
            if (owner.selected === opened.id)
              owner.selected = [...owner.tabs.keys()].at(-1);
            if (!owner.tabs.size) void this.stopEngine(owner).catch(() => {});
            this.changed();
          });
          try {
            checkNavigation(
              await abortable(
                () =>
                  page.goto(input.url as string, {
                    waitUntil: "domcontentloaded",
                  }),
                actionSignal,
              ),
            );
            if (!engine.destinations.includes(browserUrl(page.url()).origin))
              throw new RuntimeError(
                "BROWSER_ACCESS_DENIED",
                "Переход за пределы разрешённых адресов.",
              );
          } catch (error) {
            tab.status = "navigation_failed";
            throw error;
          }
        } else {
          if (
            !input.origin ||
            !owner.engine?.destinations.includes(input.origin)
          )
            throw new RuntimeError(
              "BROWSER_STALE",
              "После подтверждения профиль браузера сменился.",
            );
          if (input.action === "close") {
            const closing = owner.tabs.get(input.tab ?? "");
            if (!closing)
              throw new RuntimeError("BROWSER_STALE", "Вкладка уже закрыта.");
            await this.closePage(owner, closing);
            return { closed: closing.id, selected: owner.selected };
          }
          tab = this.tab(owner, input.tab);
          const selected = tab;
          const page = tab.page;
          if (owner.selected !== tab.id) {
            owner.selected = tab.id;
            owner.live.clear();
            owner.live.refresh();
          }
          if (kind === "navigate") {
            if (input.action === "handoff") {
              for (const page of owner.tabs.values()) page.invalidate();
              owner.generation++;
              owner.pausing = false;
              owner.manual = true;
              owner.live.clear();
              owner.visible = true;
              owner.section = "page";
              return { control: "user" };
            }
            if (input.action === "forward")
              checkNavigation(
                await abortable(
                  () => page.goForward({ waitUntil: "domcontentloaded" }),
                  actionSignal,
                ),
              );
            owner.selected = tab.id;
            if (input.action === "select") return this.describe(tab);
            if (input.action === "back")
              checkNavigation(
                await abortable(
                  () => page.goBack({ waitUntil: "domcontentloaded" }),
                  actionSignal,
                ),
              );
            if (input.action === "reload")
              checkNavigation(
                await abortable(
                  () => page.reload({ waitUntil: "domcontentloaded" }),
                  actionSignal,
                ),
              );
            if (input.action === "viewport") {
              tab.invalidate();
              const size = input.preset
                ? viewports[input.preset]
                : {
                    width: input.width as number,
                    height: input.height as number,
                  };
              await abortable(
                () =>
                  owner.live.resize(async () => {
                    cancelled(actionSignal);
                    await page.setViewportSize(size);
                    const ready = await page.waitForFunction(
                      ({ width, height }) =>
                        innerWidth === width && innerHeight === height,
                      size,
                      { timeout: 3000 },
                    );
                    await ready.dispose();
                  }),
                actionSignal,
              );
            }
          } else {
            if (kind === "wait") {
              const timeout = input.timeout ?? 3500;
              await abortable(async () => {
                if (input.waitFor === "navigation")
                  return page.waitForURL((url) => url.pathname === input.path, {
                    timeout,
                    waitUntil: "domcontentloaded",
                  });
                if (input.waitFor === "response")
                  return page
                    .waitForResponse(
                      (response) =>
                        new URL(response.url()).pathname === input.path,
                      { timeout },
                    )
                    .then(() => {});
                await selected.locator(input).waitFor({
                  state: input.state as
                    | "visible"
                    | "hidden"
                    | "attached"
                    | "detached",
                  timeout,
                });
              }, actionSignal);
            }
            const target =
              kind !== "wait" &&
              (input.ref ||
                input.selector ||
                input.text ||
                input.label ||
                input.role)
                ? await abortable(() => selected.target(input), actionSignal)
                : undefined;
            if (target) {
              if (row && input.role)
                row.target = [row.target, input.role].join(" · ");
              if (row && input.ref)
                row.target = [
                  row.target,
                  "элемент " + input.ref.slice(0, 6),
                ].join(" · ");
              const bounds = await target.boundingBox().catch(() => null);
              if (bounds)
                owner.live.refresh({
                  operation:
                    input.operation === "check"
                      ? "mark"
                      : (input.operation ?? kind),
                  tab: tab.id,
                  revision: tab.revision,
                  time: Date.now(),
                  bounds,
                });
            }
            if (kind === "check") {
              const checks = await abortable(
                () => selected.checks(),
                actionSignal,
              );
              if (target) {
                const summary = await selected.inspect(target);
                const pass =
                  input.expectedText !== undefined
                    ? summary.text.includes(input.expectedText)
                    : input.state === "checked"
                      ? summary.checked === true
                      : input.state === "disabled"
                        ? summary.disabled
                        : input.state === "enabled"
                          ? !summary.disabled
                          : await target.isVisible();
                checks.push({
                  name: "Состояние элемента",
                  status: pass ? "passed" : "failed",
                  detail:
                    input.expectedText !== undefined
                      ? "Содержимое"
                      : input.state === "checked"
                        ? "Отметка"
                        : input.state === "disabled"
                          ? "Заблокирован"
                          : input.state === "enabled"
                            ? "Активен"
                            : "Видимость",
                });
              }
              if (row) row.checks = checks;
              return { ...this.describe(tab), checks };
            }
            if (kind === "screenshot") {
              const revision = selected.revision;
              const pageOrigin = browserUrl(page.url()).origin;
              const capture = await abortable(
                () =>
                  selected.screenshot(
                    target,
                    input.mask,
                    input.fullPage,
                    input.region,
                  ),
                actionSignal,
              );
              if (
                revision !== selected.revision ||
                !owner.engine?.destinations.includes(pageOrigin)
              )
                throw new RuntimeError(
                  "BROWSER_STALE",
                  "Страница изменилась во время съёмки.",
                );
              const viewport = JSON.stringify([
                page.viewportSize(),
                input.fullPage ?? false,
                input.region,
                input.ref,
                input.selector,
                input.frame,
                input.role,
                input.name,
                input.label,
                input.text,
              ]);
              const screenshot = await this.saveScreenshot(
                owner,
                capture,
                input,
                viewport,
              );
              const before = [...owner.artifacts].find(
                (a) => a.id === input.compare,
              );
              const baseline =
                before &&
                (await this.evidence(owner.id, before.id).catch(
                  () => undefined,
                ));
              const comparison: Check | undefined = !input.compare
                ? undefined
                : before &&
                    baseline &&
                    before.viewport === viewport &&
                    before.mask === input.mask
                  ? await compareImages(baseline, capture.png)
                  : {
                      name: "Сравнение снимков",
                      status: "skipped",
                      detail:
                        "Проверьте срок хранения, маски и размер страницы",
                    };
              if (row) {
                row.screenshot = screenshot.uri;
                row.capture = screenshot.id;
                if (baseline) row.before = before?.id;
                if (comparison) row.checks = [comparison];
              }
              const payload = offerImage
                ? await modelCapture(capture)
                : undefined;
              const send =
                revision === selected.revision &&
                offerImage &&
                payload &&
                owner.engine?.destinations.includes(pageOrigin) &&
                !actionSignal.aborted &&
                (await offerImage(pageOrigin, payload));
              return {
                ...this.describe(tab),
                comparison,
                screenshot: {
                  ...screenshot,
                  modelImage: send ? "queued" : "unavailable",
                },
                overflow: tab.snapshot?.overflow,
              };
            }
            if (kind !== "wait") {
              if (!target)
                throw new RuntimeError(
                  "INVALID_TOOL_INPUT",
                  "Укажите одну цель для действия.",
                );
              if (kind === "inspect")
                return await abortable(
                  () => selected.inspect(target),
                  actionSignal,
                );
              await abortable(async () => {
                switch (input.operation) {
                  case "hover":
                    return target.hover();
                  case "dblclick":
                    return target.dblclick();
                  case "check":
                    return target.check();
                  case "uncheck":
                    return target.uncheck();
                  case "drag": {
                    const destination = await selected.target({
                      selector: input.to,
                    });
                    const handle =
                      "count" in target ? await target.elementHandle() : target;
                    const end =
                      "count" in destination
                        ? await destination.elementHandle()
                        : destination;
                    const a = await handle.boundingBox(),
                      b = await end.boundingBox();
                    if (!a || !b) throw new Error();
                    await page.mouse.move(
                      a.x + a.width / 2,
                      a.y + a.height / 2,
                    );
                    await page.mouse.down();
                    try {
                      await page.mouse.move(
                        b.x + b.width / 2,
                        b.y + b.height / 2,
                        { steps: 10 },
                      );
                    } finally {
                      await page.mouse.up();
                    }
                    return;
                  }
                  case "click":
                    return target.click();
                  case "fill":
                    selected.remember(input.value ?? "");
                    return target.fill(input.value ?? "");
                  case "select":
                    return target.selectOption(input.value ?? "");
                  case "press":
                    return target.press(input.value ?? "");
                  case "scroll":
                    return target.scrollIntoViewIfNeeded();
                }
              }, actionSignal);
            }
          }
        }
        const current = tab;
        await abortable(() => current.capture(), actionSignal);
        tab.status = "ready";
        if (input.action === "refresh" || kind === "open")
          owner.interrupted = false;
        if (row)
          row.result =
            input.action === "viewport"
              ? `${tab.page.viewportSize()?.width} × ${tab.page.viewportSize()?.height}`
              : operations[
                  input.operation === "check"
                    ? "mark"
                    : (input.operation ?? input.action ?? kind)
                ];
        return { ...this.describe(tab), snapshot: tab.snapshot };
      } catch (error) {
        if (actionSignal.aborted) {
          if (tab && owner.tabs.has(tab.id)) await this.closePage(owner, tab);
          else if (openingPage)
            await openingPage
              .then((page) =>
                deadline(page.close(), "Закрытие вкладки не подтверждено."),
              )
              .catch(() => this.stopEngine(owner));
          await launch?.catch(() => {});
          if (!owner.tabs.size) await this.stopEngine(owner);
          throw new RuntimeError("CANCELLED", "Действие браузера отменено.");
        }
        if (kind === "open" && !owner.tabs.size) await this.stopEngine(owner);
        if (tab?.status === "crashed" || (input.origin && !owner.engine && tab))
          throw new RuntimeError(
            "BROWSER_CRASHED",
            "Во время действия закрылся Chromium или вкладка.",
          );
        if (error instanceof RuntimeError) {
          owner.error = error.message;
          throw error;
        }
        if (error instanceof Error && error.name === "TimeoutError") {
          if (kind !== "wait" && tab && owner.tabs.has(tab.id))
            await this.closePage(owner, tab);
          owner.error = "Время ожидания браузера истекло.";
          throw new RuntimeError("TOOL_TIMEOUT", owner.error);
        }
        const url = tab ? cleanUrl(tab.page.url()) : "";
        owner.error = "Действие браузера завершилось ошибкой.";
        if (
          tab &&
          (kind === "open" ||
            input.action === "back" ||
            input.action === "reload")
        )
          tab.status = "navigation_failed";
        throw new RuntimeError(
          kind === "open" ||
            input.action === "back" ||
            input.action === "reload"
            ? "BROWSER_NAVIGATION_FAILED"
            : "TOOL_EXECUTION_FAILURE",
          `${owner.error} ${url}`.trim(),
        );
      } finally {
        if (row && tab)
          row.messages = [
            ...tab.latestLogs("console"),
            ...tab.latestLogs("network"),
          ]
            .filter((e) => e.cursor > cursor)
            .map((e) =>
              [e.type, e.status, e.message ?? e.url]
                .filter(Boolean)
                .join(" ")
                .slice(0, 180),
            );
        owner.busy = false;
        owner.live.refresh();
        this.changed();
      }
    });
    owner.queue = operation
      .then(
        () => {},
        () => {},
      )
      .finally(() => {
        owner.pending--;
      });
    return operation;
  }
}
