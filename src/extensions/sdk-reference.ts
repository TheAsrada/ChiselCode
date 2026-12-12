import { z } from "zod";
import {
  API_VERSION,
  SDK_CAPABILITIES,
  UI_SURFACES,
} from "../extension-sdk/index.js";
import { ThemeContributionSchema } from "../themes/catalog.js";
import { VERSION } from "../version.js";
import { ExtensionManifestSchema } from "./external/manifest.js";

import { sdkSources } from "./sdk-sources.js" with { type: "macro" };

const contracts = sdkSources();
export function sdkReference(topic = "overview") {
  if (topic === "overview")
    return JSON.stringify({
      chiselVersion: VERSION,
      apiVersion: API_VERSION,
      capabilities: SDK_CAPABILITIES,
      surfaces: UI_SURFACES,
      topics: [...Object.keys(contracts), "manifest", "theme-schema"],
    });
  if (topic === "manifest" || topic === "theme-schema")
    return JSON.stringify(
      z.toJSONSchema(
        topic === "manifest"
          ? ExtensionManifestSchema
          : ThemeContributionSchema,
      ),
    );
  if (!Object.hasOwn(contracts, topic))
    throw new Error("Неизвестный раздел SDK. См. chisel extensions sdk.");
  return contracts[topic as keyof typeof contracts];
}
