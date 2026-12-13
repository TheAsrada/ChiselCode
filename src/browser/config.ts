import { z } from "zod";
import { loadGlobalConfig, loadProjectConfig } from "../config/load.js";
import { RuntimeError } from "../runtime/errors.js";
import { UrlPolicy } from "../web/url-policy.js";

export function isLocal(url: URL) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}
export function localUrl(value: string) {
  const url = URL.parse(value);
  if (
    !url ||
    !isLocal(url) ||
    !["http:", "https:"].includes(url.protocol) ||
    !url.port ||
    url.username ||
    url.password
  )
    throw new RuntimeError(
      "BROWSER_ACCESS_DENIED",
      "Укажите HTTP(S) адрес loopback с нестандартным портом без пароля.",
    );
  if (url.hostname === "localhost") url.hostname = "127.0.0.1";
  return url;
}

export function browserUrl(value: string) {
  const url = URL.parse(value);
  if (
    url &&
    [
      ...url.searchParams.keys(),
      ...new URLSearchParams(url.hash.slice(1)).keys(),
    ].some((key) =>
      /^(?:api[-_]?key|access[-_]?token|token|password|secret|authorization)$/i.test(
        key,
      ),
    )
  )
    throw new RuntimeError(
      "BROWSER_ACCESS_DENIED",
      "Не передавайте секреты в адресе.",
    );
  if (url && isLocal(url)) return localUrl(value);
  try {
    const normalized = new UrlPolicy().normalize(value);
    if (normalized.port) throw new Error();
    normalized.hash = url?.hash ?? "";
    return normalized;
  } catch {
    throw new RuntimeError(
      "BROWSER_ACCESS_DENIED",
      "Разрешены loopback с портом или публичный HTTP(S) адрес на стандартном порту без пароля.",
    );
  }
}

function origins(local?: boolean) {
  return z
    .array(
      z
        .string()
        .max(300)
        .refine((value) => {
          try {
            const url = browserUrl(value);
            return (
              (local === undefined || isLocal(url) === local) &&
              url.pathname === "/" &&
              !url.search &&
              !url.hash
            );
          } catch {
            return false;
          }
        }, "Укажите origin без пути и параметров."),
    )
    .max(32);
}
export const BrowserConfigSchema = z
  .object({
    enabled: z.boolean().default(true),
    origins: origins(true).default([]),
    publicOrigins: origins(false).optional(),
    autoOpen: z.boolean().optional(),
    live: z.enum(["auto", "slow", "off"]).optional(),
    imageProfiles: z.array(z.string().min(1).max(128)).max(16).default([]),
  })
  .strict();

export const ProjectBrowserConfigSchema = z
  .object({
    enabled: z.literal(false).optional(),
    origins: origins().optional(),
  })
  .strict();

export async function readBrowserPolicy(root: string, configPath?: string) {
  const [global, project] = await Promise.all([
    loadGlobalConfig(configPath),
    loadProjectConfig(root),
  ]);
  const ceiling = project.browser?.origins?.map(
    (value) => browserUrl(value).origin,
  );
  const settings = global.browser;
  return {
    ceiling,
    enabled: settings?.enabled !== false && project.browser?.enabled !== false,
    autoOpen: settings?.autoOpen !== false,
    live: settings?.live ?? "auto",
    origins: [...(settings?.origins ?? []), ...(settings?.publicOrigins ?? [])]
      .map((value) => browserUrl(value).origin)
      .filter((value) => !ceiling || ceiling.includes(value)),
  };
}

export function destinations(origins: string[], origin: string) {
  const local = isLocal(new URL(origin));
  return origins.filter((value) => isLocal(new URL(value)) === local);
}
export function requireOrigin(
  policy: Awaited<ReturnType<typeof readBrowserPolicy>>,
  origin?: string,
) {
  if (!policy.enabled)
    throw new RuntimeError("BROWSER_ACCESS_DENIED", "Браузер отключён.");
  if (origin && !policy.origins.includes(origin))
    throw new RuntimeError(
      "BROWSER_ACCESS_DENIED",
      `Добавьте ${origin} в ${isLocal(new URL(origin)) ? "browser.origins" : "browser.publicOrigins"} через «Настройки» панели. Проверьте ограничения проекта.`,
    );
}
