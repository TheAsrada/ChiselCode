import { domainToASCII } from "node:url";
import { z } from "zod";

export const DomainPatternSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(253)
  .regex(
    /^(?:\*\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/,
  );
export const WebPermissionSchema = z.enum(["ask", "allow", "deny"]);
function defaultWebPermissions() {
  return {
    search: "allow" as const,
    fetch: "allow" as const,
    allowDomains: [] as string[],
    denyDomains: [] as string[],
  };
}
export const WebPermissionsSchema = z
  .strictObject({
    search: WebPermissionSchema.default("allow"),
    fetch: WebPermissionSchema.default("allow"),
    allowDomains: z
      .array(DomainPatternSchema)
      .max(256)
      .default(() => []),
    denyDomains: z
      .array(DomainPatternSchema)
      .max(256)
      .default(() => []),
  })
  .default(defaultWebPermissions);
export const WebCredentialSchema = z.union([
  z.strictObject({ secretRef: z.string().min(1).max(256) }),
  z.strictObject({
    envRef: z
      .string()
      .regex(/^[A-Za-z_][A-Za-z0-9_]*$/)
      .max(128),
  }),
]);
function discardQuotas(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const {
    maxConcurrent: _concurrency,
    maxRequestsPerTurn: _requests,
    ...rest
  } = value as Record<string, unknown>;
  return rest;
}
export const WebLimitsSchema = z
  .preprocess(
    discardQuotas,
    z.strictObject({
      connectTimeoutMs: z.number().int().min(100).max(30000).default(8000),
      requestTimeoutMs: z.number().int().min(100).max(60000).default(30000),
      downloadTimeoutMs: z.number().int().min(100).max(300000).default(120000),
      maxDownloadBytes: z
        .number()
        .int()
        .min(1)
        .max(1024 * 1024 * 1024)
        .default(128 * 1024 * 1024),
      maxRedirects: z.number().int().min(0).max(10).default(5),
      maxResponseBytes: z
        .number()
        .int()
        .min(1024)
        .max(8 * 1024 * 1024)
        .default(2 * 1024 * 1024),
      maxDecompressedBytes: z
        .number()
        .int()
        .min(1024)
        .max(16 * 1024 * 1024)
        .default(4 * 1024 * 1024),
      maxExtractedChars: z.number().int().min(1000).max(200000).default(100000),
    }),
  )
  .default(() => ({
    connectTimeoutMs: 8000,
    requestTimeoutMs: 30000,
    downloadTimeoutMs: 120000,
    maxDownloadBytes: 128 * 1024 * 1024,
    maxRedirects: 5,
    maxResponseBytes: 2 * 1024 * 1024,
    maxDecompressedBytes: 4 * 1024 * 1024,
    maxExtractedChars: 100000,
  }));
export const WebConfigSchema = z
  .strictObject({
    schemaVersion: z.literal(1).default(1),
    enabled: z.boolean().default(true),
    search: z
      .strictObject({
        provider: z.enum(["auto", "exa", "parallel", "brave"]).default("auto"),
        apiKey: WebCredentialSchema.default(() => ({
          envRef: "BRAVE_SEARCH_API_KEY",
        })),
      })
      .default(() => ({
        provider: "auto" as const,
        apiKey: { envRef: "BRAVE_SEARCH_API_KEY" },
      })),
    permissions: WebPermissionsSchema,
    limits: WebLimitsSchema,
    cacheTtlMs: z.number().int().min(0).max(3600000).default(300000),
  })
  .default(() => ({
    schemaVersion: 1 as const,
    enabled: true,
    search: {
      provider: "auto" as const,
      apiKey: { envRef: "BRAVE_SEARCH_API_KEY" },
    },
    permissions: defaultWebPermissions(),
    limits: {
      connectTimeoutMs: 8000,
      requestTimeoutMs: 30000,
      downloadTimeoutMs: 120000,
      maxDownloadBytes: 128 * 1024 * 1024,
      maxRedirects: 5,
      maxResponseBytes: 2 * 1024 * 1024,
      maxDecompressedBytes: 4 * 1024 * 1024,
      maxExtractedChars: 100000,
    },
    cacheTtlMs: 300000,
  }));

/** Repository configuration can restrict access, never grant user permissions. */
export const ProjectWebConfigSchema = z.preprocess(
  discardQuotas,
  z.strictObject({
    enabled: z.boolean().optional(),
    denyDomains: z
      .array(DomainPatternSchema)
      .max(256)
      .default(() => []),
  }),
);
const SearchDomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(253)
  .overwrite((domain) => {
    // IDNA conversion can discard URL paths and ASCII whitespace. Pass it only bare names.
    return /^[a-z0-9.\u0080-\uFFFF-]+$/.test(domain) &&
      /[\u0080-\uFFFF]/.test(domain)
      ? domainToASCII(domain)
      : domain;
  })
  .refine(
    (domain) =>
      !domain.startsWith("*.") && DomainPatternSchema.safeParse(domain).success,
    "Expected a hostname without a scheme, port, path, or wildcard (Unicode or Punycode).",
  )
  .describe("Bare hostname in Unicode or Punycode. Includes subdomains.");
export const SearchInputSchema = z.strictObject({
  query: z.string().trim().min(1).max(1000),
  domains: z
    .array(SearchDomainSchema)
    .max(10)
    .default(() => []),
  excludeDomains: z
    .array(SearchDomainSchema)
    .max(10)
    .default(() => []),
  limit: z.number().int().min(1).max(10).default(5),
});
export const FetchInputSchema = z.strictObject({
  url: z.string().min(1).max(4096),
  maxChars: z.number().int().min(1000).max(200000).default(30000),
});
export type WebConfig = z.output<typeof WebConfigSchema>;
export type WebLimits = WebConfig["limits"];
export type WebPermissions = WebConfig["permissions"];
export type ProjectWebConfig = z.output<typeof ProjectWebConfigSchema>;
export type SearchInput = z.output<typeof SearchInputSchema>;
export type FetchInput = z.output<typeof FetchInputSchema>;

export function resolveWebConfig(
  global?: unknown,
  project?: ProjectWebConfig,
): WebConfig {
  const value = WebConfigSchema.parse(global);
  return {
    ...value,
    enabled: value.enabled && project?.enabled !== false,
    permissions: {
      ...value.permissions,
      denyDomains: [
        ...new Set([
          ...value.permissions.denyDomains,
          ...(project?.denyDomains ?? []),
        ]),
      ],
    },
  };
}
