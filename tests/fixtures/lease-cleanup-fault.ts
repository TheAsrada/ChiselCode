// Preloaded only by a real CLI subprocess in an isolated test HOME.
import { mock } from "bun:test";
import * as fs from "node:fs/promises";
import { basename, dirname } from "node:path";

const real = { ...fs };
mock.module("node:fs/promises", () => ({
  ...real,
  unlink: (path: string) => {
    if (basename(dirname(path)) === "execution-locks" && path.endsWith(".lock"))
      throw Object.assign(new Error("EACCES fixture on release"), {
        code: "EACCES",
      });
    return real.unlink(path);
  },
}));
