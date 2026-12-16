import { z } from "zod";
import { type ChatContent, ToolNameSchema } from "../types/domain.js";
import { ProviderError } from "./errors.js";
import { parseToolArguments } from "./tool-arguments.js";
import type { ProviderToolNames } from "./tool-names.js";

export const ResponseOutputItem = z.object({
  type: z.string(),
  phase: z.enum(["commentary", "final_answer"]).nullish().catch(undefined),
  call_id: z.string().optional(),
  name: z.string().optional(),
  arguments: z.string().optional(),
  content: z
    .array(
      z.object({
        type: z.string(),
        text: z.string().optional(),
      }),
    )
    .optional(),
});

// Preserve each message and its position relative to calls. Streaming deltas
// are for display only. Validate the entire batch before exposing any call.
export function responsesOutput(
  output: readonly z.infer<typeof ResponseOutputItem>[],
  names: ProviderToolNames,
) {
  const content: ChatContent[] = [];
  const ids = new Set<string>();
  let text = "";
  for (const item of output) {
    if (item.content?.some((part) => part.type === "refusal"))
      throw new ProviderError("refusal", "Модель отклонила запрос.");
    if (item.type === "message") {
      const value = item.content
        ?.flatMap((part) =>
          part.type === "output_text" && part.text ? [part.text] : [],
        )
        .join("");
      if (!value) continue;
      const { phase } = item;
      content.push({
        type: "text",
        text: value,
        ...(phase === "commentary" || phase === "final_answer"
          ? { phase }
          : {}),
      });
      text += value;
    } else if (item.type === "function_call") {
      const name = ToolNameSchema.safeParse(
        item.name ? names.domain(item.name) : undefined,
      );
      if (
        !name.success ||
        !item.call_id ||
        ids.has(item.call_id) ||
        typeof item.arguments !== "string" ||
        item.arguments.length > 1024 * 1024
      )
        throw new ProviderError(
          "invalid_tool_arguments",
          "Некорректный вызов инструмента или повторный идентификатор.",
        );
      ids.add(item.call_id);
      content.push({
        type: "tool_use",
        id: item.call_id,
        name: name.data,
        input: parseToolArguments(item.arguments, name.data),
      });
    }
  }
  return { content, text, hasCalls: ids.size > 0 };
}
