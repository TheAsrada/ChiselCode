import { imageLabel } from "../media/image-attachment.js";
import type { ProviderRequest } from "../types/domain.js";
import type { ProviderToolNames } from "./tool-names.js";
export function responsesInput(
  request: ProviderRequest,
  names: ProviderToolNames,
  images?: ReadonlyMap<string, string>,
  assistantAsString = false,
) {
  return request.messages.flatMap((message) => {
    const items: Record<string, unknown>[] = [];
    let parts: Record<string, unknown>[] = [];
    const flush = (phase?: "commentary" | "final_answer") => {
      if (parts.length)
        items.push({
          role: message.role,
          ...(phase ? { phase } : {}),
          content:
            assistantAsString && message.role === "assistant"
              ? parts.map((part) => part.text).join("")
              : parts,
        });
      parts = [];
    };
    for (const block of message.content) {
      if (block.type === "text") {
        const phase = message.role === "assistant" ? block.phase : undefined;
        if (phase) flush();
        parts.push({
          type: message.role === "assistant" ? "output_text" : "input_text",
          text: block.text,
        });
        if (phase) flush(phase);
      } else if (block.type === "image") {
        const data = images?.get(block.image.id);
        if (message.role === "user")
          parts.push(
            data
              ? {
                  type: "input_image",
                  image_url: `data:${block.image.mimeType};base64,${data}`,
                }
              : {
                  type: "input_text",
                  text: `[Фото недоступно в запросе: ${imageLabel(block.image)}]`,
                },
          );
      } else {
        flush();
        if (block.type === "tool_use")
          items.push({
            type: "function_call",
            call_id: block.id,
            name: names.wire(block.name),
            arguments: JSON.stringify(block.input),
          });
        else {
          const image = request.toolImages?.get(block.toolUseId);
          items.push({
            type: "function_call_output",
            call_id: block.toolUseId,
            output: image
              ? [
                  { type: "input_text", text: block.content },
                  {
                    type: "input_image",
                    image_url: `data:${image.mimeType};base64,${Buffer.from(image.bytes).toString("base64")}`,
                  },
                ]
              : block.content,
          });
        }
      }
    }
    flush();
    return items;
  });
}
