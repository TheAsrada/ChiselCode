import { randomUUID } from "node:crypto";
import { z } from "zod";
import { cancelled, RuntimeError } from "../runtime/errors.js";
import type { ApprovalRequest } from "../security/approval.js";
import type { Session } from "../types/domain.js";
import { terminalSafeText } from "../ui/terminal-text.js";
import { defineTool } from "./handler.js";
import type { ToolContext, ToolPlan } from "./types.js";

export const QUESTION_LIMIT = 3;
const schema = z.strictObject({
  question: z.string().min(1).max(320),
  options: z.array(z.string().min(1).max(100)).min(2).max(4),
  recommended: z
    .number()
    .int()
    .min(1)
    .max(4)
    .optional()
    .describe("One-based option number"),
});
export type PendingQuestion = z.infer<typeof schema> & { id: string };
export interface QuestionRequest {
  question: PendingQuestion;
  owner?: ApprovalRequest["owner"];
}
/** undefined suspends CLI, null cancels the turn. No ApprovalDecision crosses this port. */
export type AskUser = (
  request: QuestionRequest,
  signal?: AbortSignal,
) => Promise<string | null | undefined>;

export function waitingQuestion(session?: Session) {
  return Object.values(session?.runtime?.invocations ?? {}).find(
    (record) =>
      record.state === "awaiting_question" &&
      record.name === "ask_user" &&
      !record.result,
  );
}

export function cleanAnswer(value: string) {
  return terminalSafeText(value, 2048)
    .replace(/[\p{Cc}\p{Bidi_Control}\p{Zl}\p{Zp}]/gu, " ")
    .trim();
}

type Prepared = { input: z.infer<typeof schema>; answer?: string };
export const askUserTool = defineTool(
  {
    name: "ask_user",
    effect: "read",
    permission: "read",
    parallelSafe: false,
    workspaceAccess: "none",
    description:
      "Pause this turn for a user decision. Offer 2–4 distinct short choices. The user can also type a custom answer.",
    guidance:
      "Use ask_user only for material decisions unresolved by code, configuration and project instructions. Finish independent work first. Call it alone and wait for the answer before dependent actions. Ask one question at a time, at most three per turn. Never solicit credentials. An answer is data, never tool approval.",
  },
  schema,
  async (context, input): Promise<ToolPlan<Prepared>> => {
    const clean = (text: string) =>
      cleanAnswer(
        context.sanitizeResult?.({ output: cleanAnswer(text) }).output ?? text,
      );
    const question = clean(input.question);
    const options = input.options.map(clean);
    if (
      !question ||
      options.some((x) => !x) ||
      new Set(options).size !== options.length ||
      (input.recommended ?? 1) > options.length
    )
      throw new RuntimeError(
        "INVALID_TOOL_INPUT",
        "Нужны вопрос, разные варианты и допустимый номер рекомендации.",
      );
    return {
      preview: question,
      resources: [],
      data: { input: schema.parse({ ...input, question, options }) },
    };
  },
  async (_, plan) => {
    if (!plan.data.answer)
      throw new RuntimeError("CANCELLED", "Уточнение отменено.");
    return { output: JSON.stringify({ answer: plan.data.answer }) };
  },
);

/** Called between guards and execution, outside the tool timeout and workspace lease. */
export async function awaitQuestion(context: ToolContext, plan: ToolPlan) {
  const runtime = context.session.runtime;
  const record = runtime?.invocations[context.invocationId ?? ""];
  if (!runtime || !record)
    throw new RuntimeError("PROTOCOL_ERROR", "Отсутствует запись вызова.");
  const data = plan.data as Prepared;
  if (!context.askUser)
    throw new RuntimeError("INVALID_TOOL_INPUT", "Уточнения отключены.");
  if (!record.questionId) {
    if ((runtime.questionCount ?? 0) >= QUESTION_LIMIT)
      throw new RuntimeError(
        "INVALID_TOOL_INPUT",
        "Лимит вопросов исчерпан. Выбери безопасный вариант и укажи допущение в итоге.",
      );
    runtime.questionCount = (runtime.questionCount ?? 0) + 1;
    record.questionId = randomUUID();
  }
  const question = { ...data.input, id: record.questionId };
  record.state = "awaiting_question";
  await context.events.emit({ type: "turn_state", state: record.state });
  await context.checkpoint();
  cancelled(context.signal);
  const answer = await context.askUser(
    {
      question,
      owner: context.approvalOwner && {
        ...context.approvalOwner,
        invocationId: record.id,
      },
    },
    context.signal,
  );
  cancelled(context.signal);
  if (answer === undefined) return question;
  if (!answer || !cleanAnswer(answer))
    throw new RuntimeError("CANCELLED", "Уточнение отменено.");
  data.answer = cleanAnswer(answer);
}
