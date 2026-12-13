import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { access, mkdir, mkdtemp, rename, rm, statfs } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type * as Playwright from "playwright-core";
import { extractBackendArchive } from "../lsp/archive.js";
import { chiselHomeDir } from "../paths/home.js";
import { cancelled, RuntimeError } from "../runtime/errors.js";
import { withLock } from "../sessions/lock.js";

export const playwrightVersion = "1.65.1";
export const chromiumVersion = "159.0.8154.6";
const archiveDir = "chrome-headless-shell-linux64";
const versionKey = `playwright-${playwrightVersion}-chromium-${chromiumVersion}`;
const playwrightIntegrity =
  "hqPpz7blSMPxWVdoeE1yiBSzXsKiVOd2k+kjCvmUywD2GPO2Dd9HfcWnq9NN0GHbNZDFgZ9JfBFr+X5/BLo0qw==";
const chromiumIntegrity =
  "77a6442fd3c8acd3bef9e1067fc26f5ef464277d22f0e8cb58dc3e4077a3e458";
const browserCache = () => join(chiselHomeDir(), "cache", "browser");
const installedDir = () => join(browserCache(), versionKey);

export function platformSupported() {
  return process.platform === "linux" && process.arch === "x64";
}

function requirePlatform() {
  if (!platformSupported())
    throw new RuntimeError(
      "BROWSER_UNAVAILABLE",
      "Chromium доступен на Linux x64.",
    );
}

export async function browserInstallState(): Promise<
  "ready" | "missing" | "unavailable"
> {
  if (!platformSupported()) return "unavailable";
  try {
    await Promise.all([
      access(join(installedDir(), "package", "index.mjs")),
      access(
        join(installedDir(), archiveDir, "chrome-headless-shell"),
        constants.X_OK,
      ),
    ]);
    return "ready";
  } catch {
    return "missing";
  }
}

export async function loadChromium() {
  requirePlatform();
  if ((await browserInstallState()) !== "ready")
    throw new RuntimeError(
      "BROWSER_RUNTIME_MISSING",
      "Выберите «Установить Chromium» в панели «Браузер» или выполните /browser install в Build.",
    );
  try {
    const moduleUrl = pathToFileURL(
      join(installedDir(), "package", "index.mjs"),
    );
    const playwright = (await import(moduleUrl.href)) as typeof Playwright;
    return {
      chromium: playwright.chromium,
      executableDir: join(installedDir(), archiveDir),
    };
  } catch {
    throw new RuntimeError(
      "BROWSER_RUNTIME_MISSING",
      "Не удалось прочитать кэш Playwright. Удалите каталог этой версии из кэша и выполните /browser install.",
    );
  }
}

export async function dependencies() {
  if (!platformSupported()) return ["Нужна Linux x64 с изоляцией Bubblewrap"];
  const missing: string[] = [];
  for (const name of ["bwrap", "python3", "unzip"]) {
    try {
      await access("/usr/bin/" + name, constants.X_OK);
    } catch {
      missing.push(name);
    }
  }
  if (!missing.includes("bwrap")) {
    const result = Bun.spawnSync(
      [
        "/usr/bin/bwrap",
        "--unshare-all",
        "--ro-bind",
        "/usr",
        "/usr",
        "--ro-bind",
        "/lib",
        "/lib",
        "--ro-bind-try",
        "/lib64",
        "/lib64",
        "--",
        "/usr/bin/true",
      ],
      { timeout: 3000, env: { PATH: "/usr/bin:/bin" } },
    );
    if (!result.success) missing.push("user/network namespaces");
  }
  return missing;
}
type Progress = (message: string) => void;
async function download(
  url: string,
  maxBytes: number,
  progress: Progress,
  signal?: AbortSignal,
) {
  const response = await fetch(url, { redirect: "error", signal });
  if (!response.ok || !response.body)
    throw new Error("Не удалось скачать архив.");
  const chunks: Uint8Array[] = [];
  let size = 0,
    last = -1;
  const total = Number(response.headers.get("content-length"));
  for await (const chunk of response.body) {
    cancelled(signal);
    size += chunk.length;
    if (size > maxBytes) throw new Error("Архив превышает лимит размера.");
    chunks.push(chunk);
    const mb = Math.floor(size / 1048576);
    if (mb !== last) {
      last = mb;
      progress(
        `Загрузка · ${mb} МиБ${total ? " · " + Math.floor((100 * size) / total) + "%" : ""}`,
      );
    }
  }
  return Buffer.concat(chunks, size);
}

/** Both archives are fixed and verified before extraction. Only the browser cache is published. */
export async function installBrowser(
  signal?: AbortSignal,
  progress: Progress = () => {},
  repair = false,
) {
  requirePlatform();
  const cache = browserCache();
  await mkdir(cache, { recursive: true, mode: 0o700 });
  progress("Ожидание установщика");
  return withLock(
    installedDir(),
    async (assertOwned) => {
      if (!repair && (await browserInstallState()) === "ready") return;
      const missing = await dependencies();
      if (missing.length)
        throw new RuntimeError(
          "BROWSER_UNAVAILABLE",
          "Проверьте зависимости · " + missing.join(", "),
        );
      const disk = await statfs(cache);
      if (disk.bavail * disk.bsize < 512 * 1024 * 1024)
        throw new RuntimeError(
          "BROWSER_UNAVAILABLE",
          "Для установки освободите 512 МиБ.",
        );
      progress("Подготовка Playwright");
      const staging = await mkdtemp(join(cache, "install-"));
      try {
        const archive = await download(
          `https://registry.npmjs.org/playwright-core/-/playwright-core-${playwrightVersion}.tgz`,
          8 * 1024 * 1024,
          progress,
          signal,
        );
        progress("Проверка контрольной суммы");
        if (
          createHash("sha512").update(archive).digest("base64") !==
          playwrightIntegrity
        )
          throw new Error("Контрольная сумма Playwright не совпала.");
        await extractBackendArchive(archive, "tar.gz", staging, signal);

        progress("Загрузка Chromium");
        const chromium = await download(
          `https://storage.googleapis.com/chrome-for-testing-public/${chromiumVersion}/linux64/${archiveDir}.zip`,
          150 * 1024 * 1024,
          progress,
          signal,
        );
        progress("Проверка контрольной суммы");
        if (
          createHash("sha256").update(chromium).digest("hex") !==
          chromiumIntegrity
        )
          throw new Error("Контрольная сумма Chromium не совпала.");
        progress("Распаковка Chromium");
        // The verified Chrome for Testing archive supplies its own file modes.
        await Bun.write(join(staging, "chromium.zip"), chromium);
        cancelled(signal);
        const unpack = Bun.spawn(
          [
            "/usr/bin/unzip",
            "-qo",
            join(staging, "chromium.zip"),
            "-d",
            staging,
          ],
          {
            env: { PATH: "/usr/bin:/bin", LANG: "C" },
            stdout: "ignore",
            stderr: "ignore",
            signal,
          },
        );
        if ((await unpack.exited) !== 0)
          throw new Error(
            "Не удалось распаковать Chromium. Проверьте /usr/bin/unzip.",
          );
        await rm(join(staging, "chromium.zip"));
        await access(
          join(staging, archiveDir, "chrome-headless-shell"),
          constants.X_OK,
        );
        cancelled(signal);
        await assertOwned();
        progress("Проверка запуска Chromium");
        const test = Bun.spawn(
          [
            "/usr/bin/bwrap",
            "--unshare-all",
            "--die-with-parent",
            "--new-session",
            "--ro-bind",
            "/usr",
            "/usr",
            "--ro-bind",
            "/lib",
            "/lib",
            "--ro-bind-try",
            "/lib64",
            "/lib64",
            "--proc",
            "/proc",
            "--dev",
            "/dev",
            "--tmpfs",
            "/tmp",
            "--ro-bind",
            join(staging, archiveDir),
            "/opt/chromium",
            "--chdir",
            "/tmp",
            "--",
            "/opt/chromium/chrome-headless-shell",
            "--disable-dev-shm-usage",
            "--dump-dom",
            "about:blank",
          ],
          {
            env: { PATH: "/usr/bin:/bin", HOME: "/tmp" },
            signal: AbortSignal.any([
              AbortSignal.timeout(10000),
              ...(signal ? [signal] : []),
            ]),
            stdout: "ignore",
            stderr: "ignore",
          },
        );
        if ((await test.exited) !== 0)
          throw new Error(
            "Пробный запуск не удался. Проверьте библиотеки Chromium и sandbox.",
          );
        cancelled(signal);
        await assertOwned();
        const previous = staging + ".previous";
        const moved = await rename(installedDir(), previous).then(
          () => true,
          (error) => {
            if (error.code === "ENOENT") return false;
            throw error;
          },
        );
        try {
          await rename(staging, installedDir());
        } catch (error) {
          if (moved) await rename(previous, installedDir());
          throw error;
        }
        if (moved) await rm(previous, { recursive: true, force: true });
      } catch (error) {
        cancelled(signal);
        throw new RuntimeError(
          "BROWSER_UNAVAILABLE",
          error instanceof Error
            ? error.message
            : "Не удалось установить Chromium.",
        );
      } finally {
        await rm(staging, { recursive: true, force: true });
      }
    },
    signal,
  );
}
