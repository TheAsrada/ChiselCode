// Separate OS process. Deliberately pause *after* a real filesystem transition:
// the parent can terminate us at exact syscall boundaries without timing guesses.
import { mock } from "bun:test";
import * as fs from "node:fs/promises";

const [root, phase] = process.argv.slice(2);
const real = { ...fs };
const hold = async () => {
  process.stdout.write("HOLD\n");
  for await (const _chunk of process.stdin) break;
};
if (phase === "after-guard" || phase === "after-unlock") {
  mock.module("node:fs/promises", () => ({
    ...real,
    link: async (from: string, to: string) => {
      await real.link(from, to);
      if (phase === "after-guard" && to.endsWith(".lock.cleanup")) await hold();
    },
    unlink: async (path: string) => {
      await real.unlink(path);
      if (phase === "after-unlock" && path.endsWith(".lock")) await hold();
    },
  }));
}
const { acquireExecutionLease } = await import(
  "../../src/app/execution-lease.js"
);
try {
  const close = await acquireExecutionLease(root!);
  if (phase === "hold") await hold();
  await close();
  console.log("OK");
} catch (error) {
  console.error(
    (error as NodeJS.ErrnoException).code,
    (error as Error).message,
  );
  process.exitCode = 1;
}
