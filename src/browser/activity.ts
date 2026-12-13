import type { RuntimeEvent } from "../runtime/events.js";
import type { Check } from "./qa.js";

export const operations: Record<string, string> = {
  open: "Открытие страницы",
  back: "Назад",
  forward: "Вперёд",
  reload: "Обновление страницы",
  close: "Закрытие вкладки",
  select: "Выбор",
  viewport: "Размер страницы",
  refresh: "Снимок доступности",
  inspect: "Проверка элемента",
  screenshot: "Снимок",
  check: "Проверки",
  install: "Установка Chromium",
  click: "Клик",
  dblclick: "Двойной клик",
  fill: "Ввод •••",
  press: "Клавиша",
  hover: "Наведение",
  drag: "Перетаскивание",
  scroll: "Прокрутка",
  mark: "Поставить отметку",
  uncheck: "Снять отметку",
  wait: "Ожидание",
  handoff: "Ручное управление",
  resume: "Возврат агенту",
  stop: "Остановка загрузки",
  interact: "Действие",
  navigate: "Навигация",
};
export const phases = {
  planned: "Запланировано",
  waiting: "Нужно разрешение",
  started: "Выполняется",
  done: "Выполнено",
  failed: "Ошибка",
  denied: "Отклонено",
  cancelled: "Отменено",
};
export type Activity = {
  id: string;
  owner: string;
  tab?: string;
  time: string;
  operation: string;
  target?: string;
  status: keyof typeof phases;
  result?: string;
  screenshot?: string;
  capture?: string;
  before?: string;
  checks?: Check[];
  messages?: string[];
};

export function recordActivity(
  rows: Activity[],
  owner: string,
  event: RuntimeEvent,
  selected?: string,
) {
  const name = event.name?.split(":").at(-1);
  if (!event.invocationId || !name || !operations[name]) return;
  let row = rows.find((item) => item.id === event.invocationId);
  if (!row) {
    const op =
      event.input?.operation === "check"
        ? "mark"
        : String(event.input?.operation ?? event.input?.action ?? name);
    row = {
      id: event.invocationId,
      time: event.timestamp,
      owner,
      tab: selected,
      operation: Object.hasOwn(operations, op) ? op : name,
      status: "planned",
    };
    rows.unshift(row);
    rows.splice(60);
  }
  switch (event.type) {
    case "tool_approval_requested":
      row.status = "waiting";
      break;
    case "tool_started":
      row.status = "started";
      break;
    case "tool_completed":
      row.status = "done";
      break;
    case "tool_failed": {
      row.result = event.result?.errorCode ?? event.errorCode;
      const code = event.result?.errorCode ?? event.errorCode;
      row.status =
        event.state === "cancelled" || code === "CANCELLED"
          ? "cancelled"
          : code === "PERMISSION_DENIED" || code === "BROWSER_ACCESS_DENIED"
            ? "denied"
            : "failed";
      break;
    }
  }
  return row;
}
