import { expect, test } from "bun:test";

test("ask_user resumes in CLI and OpenTUI and routes readonly child answers", async () => {
  const child = Bun.spawn([process.execPath, "tests/fixtures/ask-user.ts"], {
    stdout: "pipe",
    stderr: "pipe",
  });
  const [output, error, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  expect(code, error).toBe(0);
  expect(output).toContain("ask_user passed");
}, 30000);
