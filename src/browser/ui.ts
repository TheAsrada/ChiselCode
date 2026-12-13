import type { JsonObject } from "../extension-sdk/index.js";
import type { ExtensionContext } from "../extensions/contracts.js";
import type { UiAction, UiNode } from "../extensions/ui-types.js";
import { operations, phases } from "./activity.js";
import { browserUrl, isLocal } from "./config.js";
import { chromiumVersion, playwrightVersion } from "./install.js";
import { checkLabel } from "./qa.js";
import type { BrowserService, Section } from "./service.js";

export const browserPaneId = "browser";
export const paneKey = "builtin.browser/browser";

const tool = (id: string, label: string): UiAction => ({
  id,
  label,
  type: "tool",
  tool: id,
});
const button = (
  label: string,
  id: string,
  args?: JsonObject,
  disabled = false,
  selected = false,
): UiNode => ({
  type: "button",
  label,
  action: { id, args },
  disabled,
  tone: selected ? "accent" : undefined,
});
const row = (...children: UiNode[]): UiNode => ({
  type: "box",
  direction: "row",
  gap: 1,
  children,
});
const text = (
  value: string,
  tone?: "muted" | "warning" | "accent" | "error" | "success",
  key?: string,
): UiNode => ({ type: "text", text: value.slice(0, 1950), tone, key });
const sections: Record<Section, string> = {
  page: "Страница",
  actions: "Действия",
  console: "Консоль",
  network: "Сеть",
  elements: "Элементы",
  captures: "Снимки",
  checks: "Проверки",
  settings: "Настройки",
};

export function registerBrowserUi(
  ctx: ExtensionContext,
  service: BrowserService,
) {
  ctx.ui.on("address", (binding, event) => {
    if (event.type === "change")
      service.setPresentation(binding.conversationId, { draft: event.value });
  });
  ctx.ui.on("display", async (binding, event, args) => {
    const id = binding.conversationId;
    if (event.type !== "press" || !id) return;
    if (
      typeof args?.section === "string" &&
      Object.hasOwn(sections, args.section)
    )
      service.setPresentation(id, {
        section: args.section as Section,
        detail: undefined,
      });
    if (typeof args?.detail === "string")
      service.setPresentation(id, { detail: args.detail });
    if (args?.hide) service.setPresentation(id, { visible: false });
    if (args?.full)
      service.setPresentation(id, {
        fullscreen: !service.presentation(id).fullscreen,
      });
    if (typeof args?.decline === "string")
      service.declineOrigin(id, args.decline);
    if (args?.resume) await service.resume(id);
    if (typeof args?.address === "string")
      service.setPresentation(id, { draft: args.address });
    if (typeof args?.origin === "string")
      await service.preference(id, {
        origin: args.origin,
        grant: args.grant === true,
      });
    if (typeof args?.profile === "string")
      await service.preference(id, {
        profile: args.profile,
        grant: args.grant === true,
      });
    if (typeof args?.autoOpen === "boolean")
      await service.preference(id, { autoOpen: args.autoOpen });
    if (args?.live === "auto" || args?.live === "slow" || args?.live === "off")
      await service.preference(id, { live: args.live });
    if (args?.diagnose) await service.diagnose(id);
    if (args?.clear) await service.clear(id);
    if (args?.stop) await service.stopLoading(id);
  });
  ctx.ui.register({
    id: browserPaneId,
    slot: "pane",
    placement: "sidebar",
    initiallyHidden: true,
    scope: "conversation",
    title: "Браузер",
    order: 30,
    actions: [
      tool("open", "Открытие страницы"),
      tool("install", "Установка Chromium"),
      tool("navigate", "Навигация"),
      tool("screenshot", "Снимок"),
      tool("check", "Проверки"),
      {
        id: "display",
        label: "Управление панелью",
        type: "event",
        eventId: "display",
      },
    ],
    source: {
      subscribe: (_binding, changed) => service.subscribe(changed),
      async snapshot(binding) {
        const id = binding.conversationId;
        const initial = service.presentation(id);
        if (!id || !initial.visible)
          return { revision: initial.revision, state: "ready", visible: false };
        const view = await service.view(id).catch(() => undefined);
        const {
          visible,
          draft,
          section,
          revision,
          fullscreen,
          detail,
          manual,
          pausing,
          requested,
          progress,
          confidential,
        } = service.presentation(id);
        if (!visible) return { revision, state: "ready", visible: false };
        if (!view)
          return {
            revision,
            state: "ready",
            render: {
              mode: "replace",
              content: text("Проверьте доступ к настройкам браузера.", "error"),
            },
          };
        const { options, profiles } = await service.settings();
        const origins = [
          ...(options?.origins ?? []),
          ...(options?.publicOrigins ?? []),
        ].map((item) => browserUrl(item).origin);
        const url =
          draft ??
          (view.page?.url === "about:blank" || confidential
            ? ""
            : view.page?.url) ??
          "";
        const busy = view.busy || confidential || pausing || !!requested;
        let validAddress = false;
        try {
          browserUrl(url);
          validAddress = true;
        } catch {}
        const nav = (label: string, action: string, rest: JsonObject = {}) =>
          button(label, "navigate", { action, ...rest }, busy);
        const change = (name: Section) =>
          button(
            sections[name],
            "display",
            { section: name },
            false,
            section === name,
          );
        const activity = service.activity(id);
        const latest = activity[0];
        const state =
          progress ??
          (requested
            ? "Нужно разрешение на адрес"
            : pausing && !manual
              ? "Ожидание управления"
              : view.runtime === "missing"
                ? "Требуется установка"
                : view.runtime === "unavailable"
                  ? "Нужна Linux x64"
                  : view.runtime === "recovery_required"
                    ? "Очистка не подтверждена"
                    : manual
                      ? "Агент на паузе · вы управляете"
                      : latest?.status === "waiting"
                        ? "Нужно разрешение"
                        : view.busy
                          ? "Выполняется действие…"
                          : view.page?.status === "crashed"
                            ? "Сбой · закройте вкладку"
                            : view.page?.title ||
                              (view.page ? "Подключено" : "Вкладок нет"));
        const children: UiNode[] = [
          row(
            button(fullscreen ? "К чату" : "Во весь экран", "display", {
              full: true,
            }),
            change("settings"),
            button("Скрыть", "display", { hide: true }),
          ),
          text(state, manual || requested ? "warning" : "accent", "state"),
          ...(requested
            ? [
                text(
                  `Фоновый сервер · ${requested} · для всех проектов`,
                  "warning",
                ),
                row(
                  button("Разрешить адрес", "display", {
                    origin: requested,
                    grant: true,
                  }),
                  button("Отклонить", "display", { decline: requested }),
                ),
              ]
            : []),
          {
            type: "input",
            key: "address",
            label: "Адрес",
            placeholder: confidential ? "Адрес скрыт" : "http://127.0.0.1:5173",
            value: url,
            maxLength: 2048,
            onChange: { id: "address" },
            disabled: confidential,
          },
          row(
            button(
              "Открыть",
              "open",
              { url },
              !validAddress || busy || view.runtime !== "ready",
            ),
            ...(view.page
              ? [
                  nav("Назад", "back"),
                  nav("Вперёд", "forward"),
                  nav("Обновить", "reload"),
                  view.busy
                    ? button("Стоп", "display", { stop: true })
                    : nav("Закрыть", "close"),
                ]
              : []),
          ),
        ];
        if (view.error) children.push(text(view.error, "warning"));
        if (view.runtime === "missing")
          children.push(
            button("Установить Chromium", "install", {}, !!progress),
          );
        if (!requested && (!view.page || section === "settings")) {
          const suggested = service.presentation(id).suggestions;
          if (suggested.length)
            children.push(
              text("Адрес из вывода фоновой задачи", "muted"),
              ...suggested
                .slice(0, 2)
                .map((address) => button(address, "display", { address })),
            );
          let candidate: URL | undefined;
          try {
            candidate = browserUrl(url);
          } catch {}
          if (candidate && !origins.includes(candidate.origin)) {
            children.push(
              text(
                (isLocal(candidate) ? "Локальный сервер" : "Публичный сайт") +
                  " · " +
                  candidate.origin +
                  " · для всех проектов",
                "warning",
              ),
              button("Разрешить адрес", "display", {
                origin: candidate.origin,
                grant: true,
              }),
            );
          }
        }
        if (section === "settings") {
          const diagnostic = service.presentation(id).diagnostic;
          children.push(
            text(
              `Chromium ${chromiumVersion} · без окна\nPlaywright ${playwrightVersion}`,
              "accent",
            ),
            button("Проверить зависимости", "display", { diagnose: true }),
            text(
              diagnostic ?? "Системные пакеты устанавливаются отдельно.",
              "muted",
            ),
            button(
              "Автооткрытие · " + (options?.autoOpen === false ? "нет" : "да"),
              "display",
              { autoOpen: options?.autoOpen === false },
            ),
            text("Трансляция", "accent"),
            row(
              ...(["auto", "slow", "off"] as const).map((live) =>
                button(
                  { auto: "Авто", slow: "Экономно", off: "Пауза" }[live],
                  "display",
                  { live },
                  false,
                  (options?.live ?? "auto") === live,
                ),
              ),
            ),
            text("Разрешённые адреса", "accent"),
            {
              type: "box",
              children: origins.length
                ? origins
                    .slice(0, 30)
                    .map((origin) =>
                      button(
                        ("Отозвать · " + origin).slice(0, 119),
                        "display",
                        { origin, grant: false },
                      ),
                    )
                : [text("Введите адрес вверху панели.", "muted")],
            },
            text("Отправка снимков модели", "accent"),
            {
              type: "box",
              children: profiles.length
                ? profiles.slice(0, 16).map((profile) => {
                    const enabled = options?.imageProfiles.includes(profile);
                    return button(
                      (
                        (enabled ? "Запретить · " : "Разрешить · ") + profile
                      ).slice(0, 119),
                      "display",
                      { profile, grant: !enabled },
                    );
                  })
                : [text("Нет подключений", "muted")],
            },
            detail === "clear"
              ? button(
                  "Закрыть вкладки и удалить снимки",
                  "display",
                  { clear: true, detail: "" },
                  busy,
                )
              : button(
                  "Очистить данные беседы…",
                  "display",
                  { detail: "clear" },
                  busy,
                ),
          );
          if (view.runtime === "ready")
            children.push(
              button(
                "Переустановить Chromium",
                "install",
                { repair: true },
                !!progress || !!view.page,
              ),
            );
          children.push(change("page"));
        } else {
          if (view.page) {
            if (view.tabs.length > 1)
              children.push(
                row(
                  ...view.tabs.map((tab, i) =>
                    nav(
                      `${tab.id === view.selected ? "● " : ""}${i + 1}`,
                      "select",
                      { tab: tab.id },
                    ),
                  ),
                ),
              );
            children.push(
              row(
                nav("Телефон", "viewport", { preset: "phone" }),
                nav("Планшет", "viewport", { preset: "tablet" }),
                nav("Десктоп", "viewport", { preset: "desktop" }),
                text(
                  `${view.page.viewport?.width} × ${view.page.viewport?.height}`,
                ),
              ),
              row(
                manual
                  ? button("Вернуть агенту", "display", { resume: true })
                  : button(
                      "Управлять",
                      "navigate",
                      { action: "handoff" },
                      pausing || !!requested,
                    ),
                button("Снимок", "screenshot", {}, busy),
                button("Проверить", "check", {}, busy),
              ),
            );
            if (manual)
              children.push(
                text(
                  confidential
                    ? "Личный ввод · при возврате профиль закроется"
                    : "Кликните по кадру. Ввод с клавиатуры сделает профиль личным.",
                  "warning",
                ),
              );
          }
          if (!view.page)
            children.push(
              text(
                "Выберите адрес сервера или введите свой. Alt+U · действия",
                "muted",
              ),
            );
          if (section === "page" && view.page)
            children.push(text("Ожидание кадра", undefined, "browser-frame"));
          if (view.page || activity.length)
            children.push(
              row(
                ...(
                  [
                    "page",
                    "actions",
                    "console",
                    "network",
                    "elements",
                    "captures",
                    "checks",
                  ] as const
                ).map(change),
              ),
            );
          if (section === "page" && latest)
            children.push(
              text(
                `${operations[latest.operation]} · ${phases[latest.status]}`,
                "muted",
              ),
            );
          if (section === "elements")
            children.push(
              text(
                view.snapshot?.accessibility || "Обновите снимок доступности.",
              ),
            );
          if (section === "console" || section === "network")
            children.push(
              text(
                view[section]
                  .map((e) =>
                    [e.type, e.method, e.status, e.message ?? e.url]
                      .filter(Boolean)
                      .join(" "),
                  )
                  .join("\n") || "Событий пока нет.",
              ),
            );
          if (
            section === "actions" ||
            section === "captures" ||
            section === "checks"
          ) {
            const rows = activity.filter((r) =>
              section === "captures"
                ? r.screenshot
                : section === "checks"
                  ? r.checks
                  : true,
            );
            const shown = rows.find((r) => r.id === detail) ?? rows[0];
            if (!shown)
              children.push(text("Здесь пока нет результатов.", "muted"));
            else {
              const time = (stamp: string) =>
                new Date(stamp).toLocaleTimeString("ru-RU");
              children.push(
                text(
                  [
                    time(shown.time),
                    operations[shown.operation],
                    phases[shown.status],
                    shown.target,
                    shown.tab && "вкладка " + shown.tab.slice(0, 6),
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  "accent",
                ),
              );
              if (shown.checks)
                children.push(
                  text(
                    shown.checks
                      .map(
                        (c) =>
                          `${c.name} · ${checkLabel[c.status]} · ${c.detail}`,
                      )
                      .join("\n"),
                  ),
                );
              if (shown.result && shown.result !== operations[shown.operation])
                children.push(text(shown.result));
              if (shown.screenshot && shown.capture) {
                if (shown.before)
                  children.push(
                    text("До", "accent"),
                    text(shown.before, undefined, "browser-before"),
                    text("После", "accent"),
                  );
                children.push(
                  text(shown.capture, undefined, "browser-evidence"),
                  text(shown.screenshot, "muted"),
                );
              }
              if (shown.messages?.length)
                children.push(text(shown.messages.join("\n"), "muted"));
              children.push({
                type: "box",
                children: rows
                  .slice(0, 16)
                  .map((r) =>
                    button(
                      `${time(r.time)}  ${operations[r.operation]} · ${phases[r.status]}`,
                      "display",
                      { detail: r.id },
                      false,
                      r === shown,
                    ),
                  ),
              });
            }
          }
        }
        return {
          revision: view.revision,
          state: "ready",
          render: {
            mode: "replace",
            content: { type: "box", direction: "column", children },
          },
        };
      },
    },
  });
}
