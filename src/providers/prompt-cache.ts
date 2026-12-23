import type { ChatContent, ProviderRequest } from "../types/domain.js";

/**
 * Select durable ends, never by sniffing user-controlled text. Keep the prior
 * boundary so a large batch can still read its cached prompt even beyond
 * Claude's 20-block lookback or on a service requiring explicit lookup points.
 * Stop before the first one-shot tool image (the next request has only text).
 */
export function stableCacheEnds(request: ProviderRequest): Set<ChatContent> {
  const ends: ChatContent[] = [];
  if (request.purpose || request.historyLength === undefined) return new Set();
  for (const message of request.messages.slice(0, request.historyLength)) {
    let end: ChatContent | undefined;
    let volatile = false;
    for (const block of message.content) {
      if (
        block.type === "tool_result" &&
        request.toolImages?.has(block.toolUseId)
      ) {
        volatile = true;
        break;
      }
      if (
        message.role === "user" &&
        (block.type !== "text" || block.text.trim())
      )
        end = block;
    }
    if (end) ends.push(end);
    if (volatile) break;
  }
  return new Set(ends.slice(-2));
}

/** Explicit-only breakpoints are documented for these native model families.
 * Unknown IDs, subscription aliases and third-party endpoints retain defaults. */
export function hasExplicitOpenAICache(model: string) {
  return /^gpt-(?:5\.6(?:-sol)?|6\.[23](?:-astra|-sol)?)(?:-\d{4}-\d{2}-\d{2})?$/.test(
    model,
  );
}
export const openAICacheMark = {
  prompt_cache_breakpoint: { mode: "explicit" as const },
};
