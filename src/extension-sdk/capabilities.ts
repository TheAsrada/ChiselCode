/** Additive SDK v1 features. A manifest may require them before any package code is imported. */
export const SDK_CAPABILITIES = Object.freeze([
  "themes.appearance",
  "themes.backdropFrames",
  "themes.backdropColors",
  "themes.scene",
  "packages.exchange",
  "providers.presets",
  "mcp.tools",
  "settings.live",
  "ui.controls",
  "ui.style",
  "ui.nativeProps",
  "ui.panes",
  "ui.media",
  "agent.events",
  "automations",
  "ui.modelSelection",
  "ui.visibility",
  "settings.section",
  "subagents.modelOverride",
  "subagents.optional",
] as const);
export type SdkCapability = (typeof SDK_CAPABILITIES)[number];
