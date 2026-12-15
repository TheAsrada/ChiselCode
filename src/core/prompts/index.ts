import { isGpt62Model } from "../../models/gpt-6.2.js";
import { BASE_SYSTEM_PROMPT, ENGINEERING_PROMPT } from "./universal.js";

// A prompt match does not imply a transport, cache layout or reasoning setting.
const astra63 = /^gpt-6\.3-astra(?:-\d{4}-\d{2}-\d{2})?$/i;

export function baseSystemPromptForModel(model?: string): string {
  return model &&
    (isGpt62Model(model) || astra63.test(model.trim().split("/").at(-1) ?? ""))
    ? ENGINEERING_PROMPT
    : BASE_SYSTEM_PROMPT;
}
