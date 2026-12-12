import type { ProviderRegistry } from "../../providers/registry.js";
import { inspectPackage } from "./package.js";
import {
  readExtensionRegistry,
  receiptMatches,
  runtimeRecord,
} from "./registry.js";

/** Startup metadata only. The profile, credentials, endpoint and transport stay with core. */
export async function registerPackagePresets(registry: ProviderRegistry) {
  const { records } = await readExtensionRegistry().catch(() => ({
    records: [],
  }));
  for (const row of records) {
    const record = runtimeRecord(row);
    if (
      !record?.enabled ||
      !record.approvedAt ||
      row.selected !== row.lastWorking
    )
      continue;
    const candidate = await inspectPackage(record.location).catch(
      () => undefined,
    );
    if (
      !candidate ||
      candidate.incompatible ||
      !receiptMatches(record, candidate)
    )
      continue;
    for (const preset of candidate.manifest.providers ?? []) {
      const id = `${record.id}/${preset.id}`;
      if (registry.has(id)) continue;
      const chat = preset.driver === "openai-chat";
      registry.register(
        {
          id,
          label: `${preset.label} (${record.id})`.slice(0, 100),
          driverId: preset.driver,
          auth: { required: preset.apiKeyRequired, envVars: [] },
          endpoint: {
            required: true,
            normalization: chat ? "openai-v1" : "anthropic-root",
          },
          defaults: { model: preset.model },
          capabilities: {
            modelListing: true,
            tokenCounting: "unsupported",
            usageReporting: chat ? "stream" : "final",
            toolCalling: true,
            thinking: true,
          },
        },
        { type: "extension", extensionId: record.id },
      );
    }
  }
}
