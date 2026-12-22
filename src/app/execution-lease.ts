import { Database } from "bun:sqlite";
import { createHash } from "node:crypto";
import { link, lstat, mkdir, open, readFile, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { canonicalWorkspaceRoot } from "../extensions/host.js";
import { gitIdentity } from "../git/driver.js";
import { chiselHomeDir } from "../paths/home.js";
import { pathIdentity } from "../projects/paths.js";
import { RuntimeError } from "../runtime/errors.js";

const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const code = (error: unknown) =>
  (error as NodeJS.ErrnoException | undefined)?.code;

async function executionResource(root: string) {
  try {
    return (await gitIdentity(root)).commonDir;
  } catch (error) {
    // A transient Git failure must not create a second lease under a checkout path.
    if (
      !(error instanceof RuntimeError) ||
      !(
        error.code === "GIT_NOT_REPOSITORY" ||
        error.details?.systemCode === "ENOENT"
      )
    )
      throw error;
    for (let dir = root; ; dir = dirname(dir)) {
      try {
        await lstat(join(dir, ".git"));
      } catch (probe) {
        if (code(probe) !== "ENOENT") throw probe;
        if (dirname(dir) === dir) return root;
        continue;
      }
      throw error;
    }
  }
}

interface Entry {
  users: number;
  pending: Promise<() => Promise<void>>;
  closing?: Promise<void>;
}
const leases = new Map<string, Entry>();
/** Retain admission while owned work runs; observing busy must never invoke shutdown/drain. */
export async function releaseAfterOwnedTasks(
  release: () => Promise<void>,
  controls: readonly ({ busy(): boolean } | undefined)[],
): Promise<void> {
  while (controls.some((control) => control?.busy()))
    await new Promise<void>((done) => {
      const timer = setTimeout(done, 250);
      timer.unref();
    });
  await release();
}
/** Coarse cross-process admission; existing in-process coordinator keeps tab concurrency. */
export async function acquireExecutionLease(
  root: string,
): Promise<() => Promise<void>> {
  const canonical = await canonicalWorkspaceRoot(root);
  const resource = await executionResource(canonical);
  const key = join(chiselHomeDir(), digest(pathIdentity(resource)));
  let entry = leases.get(key);
  if (entry?.closing) {
    await entry.closing;
    return acquireExecutionLease(root);
  }
  if (!entry) {
    entry = {
      users: 0,
      pending: claim(resource).catch((cause) => {
        if (cause instanceof RuntimeError) throw cause;
        const error = failure(
          "Не удалось получить блокировку проекта: " +
            (cause instanceof Error ? cause.message : String(cause)),
        );
        Object.defineProperty(error, "cause", { value: cause });
        throw error;
      }),
    };
    leases.set(key, entry);
  }
  entry.users++;
  let release: () => Promise<void>;
  try {
    release = await entry.pending;
  } catch (error) {
    entry.users--;
    if (!entry.users && leases.get(key) === entry) leases.delete(key);
    throw error;
  }
  let released = false;
  return async () => {
    if (released) return;
    released = true;
    if (--entry.users === 0) {
      entry.closing = release();
      try {
        await entry.closing;
      } finally {
        if (leases.get(key) === entry) leases.delete(key);
      }
    }
  };
}

const busyMessage =
  "Проект выполняет задачу в другом процессе ChiselCode. Дождитесь завершения или используйте отдельный клон репозитория.";
const failure = (message: string) =>
  new RuntimeError("WORKSPACE_LEASE_ERROR", message);
const busy = (extra = "") =>
  new RuntimeError("WORKSPACE_BUSY", busyMessage + extra);
type FileId = { dev: bigint; ino: bigint };

async function privateFile(path: string) {
  try {
    await (await open(path, "wx", 0o600)).close();
  } catch (error) {
    if (code(error) !== "EEXIST") throw error;
  }
  const file = await lstat(path, { bigint: true });
  if (!file.isFile() || !file.ino)
    throw failure("Невозможно подтвердить файл блокировки: " + path);
  return file;
}

const same = (a: FileId, b: FileId) => a.ino === b.ino && a.dev === b.dev;

async function legacyOwner(path: string, retry = 2): Promise<void> {
  const owner = join(path, "owner.json");
  try {
    const file = await lstat(owner);
    if (!file.isFile() || file.size > 4096)
      throw failure("Повреждена запись старой блокировки: " + owner);
    const value = JSON.parse(await readFile(owner, "utf8"));
    if (
      !value ||
      !Number.isSafeInteger(value.pid) ||
      value.pid <= 0 ||
      typeof value.host !== "string" ||
      !value.host ||
      typeof value.token !== "string" ||
      !value.token
    )
      throw new Error("owner");
  } catch (error) {
    if (code(error) === "ENOENT") return; // Creation/release of an older version may still be in progress.
    if (code(error) || error instanceof RuntimeError) throw error;
    if (error instanceof SyntaxError && retry > 0) {
      // v1 wrote JSON in place. A partial write is not evidence that the owner died.
      await new Promise<void>((resolve) => setTimeout(resolve, 5));
      return legacyOwner(path, retry - 1);
    }
    throw failure("Повреждена запись старой блокировки: " + owner);
  }
}

// All new writers hold the SAME persistent SQLite transaction. POSIX/Windows release
// the kernel lock on process death, even across PID namespaces. Its file is never unlinked.
// Old versions know only mkdir(lock) + mkdir(cleanup); occupy both names without any
// half-published owner.json. Hard links distinguish our crash residue from unknown files.
async function claim(resource: string): Promise<() => Promise<void>> {
  const directory = join(chiselHomeDir(), "execution-locks");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  if (!(await lstat(directory)).isDirectory())
    throw failure("Небезопасный каталог блокировок.");
  const key = digest(pathIdentity(resource));
  const lock = join(directory, digest(resource) + ".lock"); // v1 spelling, including native case.
  const path = join(directory, key + ".sqlite");
  const file = await privateFile(path);
  if (file.nlink !== 1n)
    throw failure("Файл блокировки не должен иметь других имён.");
  const db = new Database(path, { readwrite: true, strict: true });
  const held: string[] = [];
  let stamp: FileId | undefined;
  const validateAnchor = async () => {
    const current = await lstat(path, { bigint: true });
    if (!current.isFile() || !same(current, file))
      throw failure("Изменился файл действующей блокировки: " + path);
  };
  const close = async () => {
    try {
      // Only remove a name we positively identified. Never remove a successor or directory.
      if (held.length) await validateAnchor();
      for (const name of held.reverse()) {
        const marker = await lstat(name, { bigint: true });
        if (!marker.isFile() || !stamp || !same(marker, stamp))
          throw failure("Владелец маркера блокировки изменился: " + name);
        await unlink(name);
      }
    } finally {
      db.close();
    }
  };
  try {
    try {
      db.exec(
        "PRAGMA busy_timeout=0; BEGIN EXCLUSIVE; SELECT count(*) FROM sqlite_schema",
      );
    } catch (error) {
      if (code(error) === "SQLITE_BUSY" || code(error) === "SQLITE_LOCKED")
        throw busy();
      throw error;
    }
    await validateAnchor();
    // A replacement/deleted DB cannot adopt the live markers of another inode.
    const source = join(directory, `${key}.${file.dev}.${file.ino}.stamp`);
    const sourceFile = await privateFile(source);
    stamp = sourceFile;
    if (sourceFile.size !== 0n)
      throw failure("Повреждён маркер блокировки: " + source);
    for (const name of [lock + ".cleanup", lock]) {
      for (let i = 0; ; i++) {
        try {
          await link(source, name);
        } catch (error) {
          if (code(error) !== "EEXIST") {
            if (["ENOTSUP", "EOPNOTSUPP", "ENOSYS"].includes(code(error) ?? ""))
              throw failure(
                "Для блокировки проекта нужны жёсткие ссылки на локальной файловой системе.",
              );
            throw error;
          }
          const existing = await lstat(name, { bigint: true }).catch((e) => {
            if (code(e) === "ENOENT") return;
            throw e;
          });
          if (!existing) {
            if (i < 2) continue;
            throw busy();
          }
          if (existing.isDirectory()) {
            if (name === lock) await legacyOwner(name);
            throw busy(" Сохранена блокировка прежнего формата: " + name);
          }
          if (!existing.isFile() || !same(existing, stamp))
            throw failure("Неизвестный маркер блокировки сохранён: " + name);
        }
        held.push(name);
        break;
      }
    }
    return close;
  } catch (error) {
    try {
      await close();
    } catch (cleanup) {
      throw combinedFailure(error, cleanup);
    }
    throw error;
  }
}

export function combinedFailure(primary: unknown, cleanup: unknown) {
  const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
  return new AggregateError(
    [primary, cleanup],
    message(primary) + "; " + message(cleanup),
    { cause: primary },
  );
}

type CleanupReport = {
  code: "WORKSPACE_LEASE_CLEANUP_FAILED";
  message: string;
};
const cleanupReport = (error: unknown): CleanupReport => ({
  code: "WORKSPACE_LEASE_CLEANUP_FAILED",
  message:
    "Не подтверждено освобождение блокировки проекта: " +
    (error instanceof Error ? error.message : String(error)),
});

/** Work and teardown have independent outcomes. Only an interactive owner may
 * intentionally leave tasks running beyond its turn. Never discard cleanup faults. */
export async function withLeaseResult<T>(
  run: () => Promise<T>,
  release: () => Promise<void>,
  controls: () => readonly ({ busy(): boolean } | undefined)[],
  interactive: boolean,
  report: (result: T, error: CleanupReport) => T,
): Promise<T> {
  const finish = async () => {
    const active = controls().filter((item) => item?.busy());
    if (!active.length) return release();
    // Runtime has already drained within its work deadline. An unconfirmed child
    // must keep its fence; don't hang the caller or force its lease open.
    const pending = releaseAfterOwnedTasks(release, active);
    void pending.catch((error) =>
      process.stderr.write(cleanupReport(error).message + "\n"),
    );
    if (!interactive)
      throw new Error("Ещё выполняются дочерние задачи; блокировка сохранена.");
  };
  let result: T;
  try {
    result = await run();
  } catch (primary) {
    try {
      await finish();
    } catch (cleanup) {
      throw combinedFailure(primary, cleanupReport(cleanup).message);
    }
    throw primary;
  }
  try {
    await finish();
  } catch (error) {
    const issue = cleanupReport(error);
    if (interactive) throw new RuntimeError(issue.code, issue.message);
    return report(result, issue);
  }
  return result;
}
