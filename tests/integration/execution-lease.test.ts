import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { withLeaseResult } from "../../src/app/execution-lease.js";
import { pathIdentity } from "../../src/projects/paths.js";

const worker = fileURLToPath(
  new URL("../fixtures/execution-lease-worker.ts", import.meta.url),
);

test("kernel fence: contention, SIGKILL during publication, work and cleanup", async () => {
  const temp = await mkdtemp(join(tmpdir(), "chisel-kernel-lease-"));
  const home = join(temp, "data");
  const root = join(temp, "project");
  const other = join(temp, "other");
  await Promise.all([mkdir(home), mkdir(root), mkdir(other)]);
  const canonical = pathIdentity(await realpath(root));
  const prefix = join(
    home,
    process.platform === "win32" ? "ChiselCode" : "chiselcode",
    "execution-locks",
    createHash("sha256").update(canonical).digest("hex"),
  );
  const env = { ...process.env, XDG_DATA_HOME: home, LOCALAPPDATA: home };
  const children = new Set<ReturnType<typeof start>>();
  function start(mode: string, project = root) {
    return Bun.spawn([process.execPath, worker, project, mode], {
      env,
      stdin: "pipe",
      stdout: "pipe",
      stderr: "pipe",
    });
  }
  async function probe(project = root) {
    const child = start("once", project);
    children.add(child);
    child.stdin.end();
    const [exit, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    children.delete(child);
    return { exit, out, err };
  }
  try {
    for (const phase of ["after-guard", "hold", "after-unlock"]) {
      const holder = start(phase);
      children.add(holder);
      const reader = holder.stdout.getReader();
      const first = await reader.read();
      expect(new TextDecoder().decode(first.value), phase).toContain("HOLD");
      for (const peer of await Promise.all([probe(), probe()])) {
        expect(peer.exit).toBe(1);
        expect(peer.err).toContain("WORKSPACE_BUSY");
      }
      expect((await probe(other)).exit).toBe(0);
      if (phase === "after-guard") {
        // An older binary can win mkdir while the new owner has published only its guard.
        await mkdir(prefix + ".lock");
        holder.stdin.end();
        expect(await holder.exited).toBe(1);
        expect((await stat(prefix + ".lock")).isDirectory()).toBe(true);
        await rm(prefix + ".lock", { recursive: true });
        children.delete(holder);
        const mid = start(phase);
        children.add(mid);
        expect(
          new TextDecoder().decode((await mid.stdout.getReader().read()).value),
        ).toContain("HOLD");
        mid.kill("SIGKILL");
        await mid.exited;
        children.delete(mid);
      } else {
        holder.kill("SIGKILL");
        await holder.exited;
        children.delete(holder);
      }
      expect((await probe()).exit).toBe(0);
    }
    // A legacy guard / unknown owner is not evidence that the old process has died.
    await mkdir(prefix + ".lock.cleanup");
    expect((await probe()).err).toContain("WORKSPACE_BUSY");
    await rm(prefix + ".lock.cleanup", { recursive: true });
    await mkdir(prefix + ".lock");
    await writeFile(join(prefix + ".lock", "owner.json"), "{bad");
    expect((await probe()).err).toContain("WORKSPACE_LEASE_ERROR");
    expect(await readFile(join(prefix + ".lock", "owner.json"), "utf8")).toBe(
      "{bad",
    );
    await rm(prefix + ".lock", { recursive: true });
    await writeFile(prefix + ".sqlite", "broken database".repeat(12));
    const broken = await probe();
    expect(broken.exit).toBe(1);
    expect(broken.err).not.toContain("WORKSPACE_BUSY");
  } finally {
    for (const child of children) {
      child.kill();
      await child.exited;
    }
    await rm(temp, { recursive: true, force: true });
  }
}, 45000);

test("without an installed Git only an ordinary folder can acquire a fallback lease", async () => {
  const temp = await mkdtemp(join(tmpdir(), "chisel-no-git-"));
  try {
    const plain = join(temp, "plain"),
      nested = join(temp, "repo", "nested");
    await mkdir(plain);
    await mkdir(nested, { recursive: true });
    const init = Bun.spawnSync(["git", "init", "--quiet", join(temp, "repo")]);
    expect(init.exitCode).toBe(0);
    const bin = join(temp, "no-executables");
    const noGit = async (root: string) => {
      const processEnv = Object.fromEntries(
        Object.entries(process.env).filter(
          ([key]) => key.toLowerCase() !== "path",
        ),
      );
      const child = Bun.spawn([process.execPath, worker, root, "once"], {
        env: {
          ...processEnv,
          PATH: bin,
          XDG_DATA_HOME: temp,
          LOCALAPPDATA: temp,
        },
        stderr: "pipe",
        stdout: "pipe",
      });
      return {
        exit: await child.exited,
        err: await new Response(child.stderr).text(),
      };
    };
    expect((await noGit(plain)).exit).toBe(0);
    const refused = await noGit(nested);
    expect(refused.exit).toBe(1);
    expect(refused.err).toContain("WORKTREE_UNAVAILABLE");
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}, 20000);

test("teardown returns the verified work, preserves primary failures, and never opens a still-busy lease", async () => {
  const cleanup = async () => {
    throw new Error("EACCES fixture");
  };
  const run = async () => "receipt";
  const report = (result: string, issue: { code: string }) =>
    result + ":" + issue.code;
  expect(await withLeaseResult(run, cleanup, () => [], false, report)).toBe(
    "receipt:WORKSPACE_LEASE_CLEANUP_FAILED",
  );
  await expect(
    withLeaseResult(
      async () => {
        throw new Error("primary");
      },
      cleanup,
      () => [],
      false,
      report,
    ),
  ).rejects.toThrow("primary;");
  let busy = true,
    released = false;
  expect(
    await withLeaseResult(
      run,
      async () => {
        released = true;
      },
      () => [{ busy: () => busy }],
      false,
      report,
    ),
  ).toBe("receipt:WORKSPACE_LEASE_CLEANUP_FAILED");
  expect(released).toBe(false);
  busy = false;
  await Bun.sleep(300);
  expect(released).toBe(true);
});
