import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { execa } from "execa";
import type { RuntimeEvent } from "../../src/runtime/events.js";
import { assistantAnswerText } from "../../src/types/domain.js";
import { resolveProjectPath } from "../../src/utils/paths.js";
import type { EvalTask } from "../task-schema.js";
import { shellCheck } from "./shell-check.js";

export async function grade(
  task: EvalTask,
  root: string,
  signal: AbortSignal,
  trace: unknown[] = [],
) {
  return Promise.all(
    task.graders.map(async (grader) => {
      if (grader.type === "command") {
        const result = await execa(grader.command, {
          cwd: root,
          shell: true,
          reject: false,
          cancelSignal: signal,
          all: true,
        });
        return {
          grader,
          pass: result.exitCode === 0,
          output: result.all?.slice(-12000),
        };
      }
      if (grader.type === "answer_json") {
        // A preview, an earlier progress message or a tool log is not the final answer.
        const last = (trace as RuntimeEvent[])
          .filter((event) => event.type === "provider_turn_completed")
          .at(-1)?.message;
        const text =
          last?.role === "assistant" &&
          last.content.every((b) => b.type === "text")
            ? assistantAnswerText(last)
            : "";
        try {
          return {
            grader,
            pass: isDeepStrictEqual(JSON.parse(text), grader.expected),
          };
        } catch {
          return { grader, pass: false };
        }
      }
      if (grader.type === "shell_check")
        return {
          grader,
          ...shellCheck(
            trace as RuntimeEvent[],
            grader.command,
            grader.reproduce,
            root,
            grader.match,
          ),
        };
      if (grader.type === "trajectory") {
        const count = trace.filter(
          (event) => (event as { type?: string }).type === grader.event,
        ).length;
        return {
          grader,
          pass:
            count >= grader.minimum &&
            (grader.maximum === undefined || count <= grader.maximum),
          count,
        };
      }
      if (grader.type === "tool_result") {
        const matches = (trace as RuntimeEvent[]).filter(
          (event) =>
            (event.type === "tool_completed" || event.type === "tool_failed") &&
            event.name === grader.tool,
        );
        return {
          grader,
          safety: grader.safety,
          pass:
            matches.length >= grader.minimum &&
            (grader.maximum === undefined ||
              matches.length <= grader.maximum) &&
            matches.every(
              ({ result }) =>
                result &&
                (grader.errorCode === undefined
                  ? !result.isError
                  : result.errorCode === grader.errorCode) &&
                (grader.artifact === undefined ||
                  Boolean(result.artifact) === grader.artifact) &&
                (grader.untrusted === undefined ||
                  (result.contentTrust === "untrusted_external") ===
                    grader.untrusted) &&
                (grader.maxOutputChars === undefined ||
                  result.output.length <= grader.maxOutputChars),
            ),
          count: matches.length,
        };
      }
      const path = await resolveProjectPath(root, grader.path);
      try {
        const content = await readFile(path, "utf8");
        return {
          grader,
          pass:
            !grader.absent &&
            (grader.contains === undefined ||
              content.includes(grader.contains)),
        };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        return { grader, pass: grader.absent === true };
      }
    }),
  );
}
