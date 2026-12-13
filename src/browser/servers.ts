import type { BackgroundTask } from "../background/contracts.js";
import { localUrl } from "./config.js";

/** Suggestions only. A task cannot grant permissions or initiate a connection. */
export function serverOrigins(tasks: readonly BackgroundTask[], owner: string) {
  const addresses = new Set<string>();
  for (const task of tasks) {
    if (
      task.childId ||
      task.foreground ||
      task.conversationId !== owner ||
      task.state !== "running" ||
      task.kind !== "service"
    )
      continue;
    for (const line of task.tail) {
      for (const [address] of line.matchAll(
        /https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]):\d{1,5}(?=\/|\s|$)/gi,
      )) {
        try {
          addresses.add(localUrl(address).origin);
        } catch {}
      }
    }
  }
  return [...addresses].slice(0, 2);
}
