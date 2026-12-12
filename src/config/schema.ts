import { z } from "zod";
import { BackgroundConfigSchema } from "../background/config.js";
import { BrowserConfigSchema } from "../browser/config.js";
import { LspConfigSchema } from "../lsp/config.js";
import { McpConfigSchema } from "../mcp/schema.js";
import { SubagentConfigSchema } from "../subagents/config.js";
import { THEME_NAMES } from "../themes/palettes.js";
import { objectColors } from "../themes/scene-schema.js";
import { WebConfigSchema } from "../web/schema.js";
export const ProfileIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);
export const ProviderProfileSchema = z.looseObject({
  providerId: z.string().min(1),
  label: z.string().optional(),
  apiKeyRef: z.string().optional(),
  baseUrl: z.url().optional(),
  defaultModel: z.string().min(1).optional(),
});
const themeName = z.union([
  z.enum(THEME_NAMES),
  z
    .string()
    .max(220)
    .regex(
      /^extension:[a-zA-Z0-9][a-zA-Z0-9._/-]{0,127}:[a-z][a-z0-9_-]{0,63}$/,
    ),
]);
export const GlobalConfigV2Schema = z.looseObject({
  subagents: SubagentConfigSchema.optional(),
  browser: z.lazy(() => BrowserConfigSchema).optional(),
  backgroundTasks: BackgroundConfigSchema.optional(),
  lsp: z.lazy(() => LspConfigSchema).optional(),
  schemaVersion: z.literal(2),
  defaultProfileId: ProfileIdSchema.optional(),
  profiles: z.record(ProfileIdSchema, ProviderProfileSchema),
  mcp: McpConfigSchema.optional(),
  web: WebConfigSchema.optional(),
  permissions: z
    .looseObject({ allowBypassPermissions: z.boolean().optional() })
    .optional(),
  ui: z
    .looseObject({
      lastModelSelection: z
        .object({
          provider: z.string().min(1),
          profileId: ProfileIdSchema,
          model: z
            .string()
            .min(1)
            .max(1000)
            .refine((value) =>
              [...value].every(
                (character) =>
                  character.charCodeAt(0) >= 32 &&
                  character.charCodeAt(0) !== 127,
              ),
            ),
        })
        .optional(),
      startupIntroSeen: z.boolean().optional(),
      pendingSetupProfileId: ProfileIdSchema.optional(),
      motion: z.enum(["full", "reduced"]).optional(),
      theme: themeName.optional(),
      backdropColors: z.record(themeName, objectColors).optional(),
      accent: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/)
        .optional(),
    })
    // Retire old graphics/sidebar preferences without dropping future UI settings.
    .transform(
      ({ unicodeDecorations: _removed, sidebarMode: _sidebar, ...ui }) => ui,
    )
    .optional(),
});
export const LegacyConfigSchema = z.looseObject({
  schemaVersion: z.literal(1).optional(),
  defaultProvider: z.string().min(1).optional(),
  defaultModel: z.string().min(1).optional(),
  providers: z
    .record(
      z.string(),
      z.looseObject({
        provider: z.string().optional(),
        apiKeyRef: z.string().optional(),
        baseUrl: z.url().optional(),
        defaultModel: z.string().min(1).optional(),
      }),
    )
    .default({}),
});
export type ConfigV2 = z.infer<typeof GlobalConfigV2Schema>;
