import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BrowserService } from "../../src/browser/service.js";

// Only run inside a fresh, disconnected Linux network namespace (see testing.md).
const address = "93.184.216.34";
const interfaces = networkInterfaces();
assert.deepEqual(Object.keys(interfaces), ["lo"]);
assert.ok(interfaces.lo?.some((entry) => entry.address === address));
const origin = "http://" + address;
if (process.argv[2] === "client") {
  assert.ok(process.argv[3]);
  const local = new URL(process.argv[3]);
  const root = await mkdtemp("/tmp/chisel-public-");
  const path = join(root, "config.json");
  const browser = new BrowserService(root, path);
  const owner = {
    id: crypto.randomUUID(),
    signal: new AbortController().signal,
  };
  try {
    await writeFile(
      path,
      JSON.stringify({
        schemaVersion: 2,
        profiles: {},
        browser: { origins: [local.origin], publicOrigins: [origin] },
      }),
    );
    const open = async (url: string) =>
      browser.run(owner, await browser.prepare(owner.id, { url }), "open");
    const result = await open(origin);
    assert.ok("title" in result && result.title === "Public");
    await assert.rejects(open(origin + "/redirect"));
    await assert.rejects(open(local.href));
  } finally {
    await browser.dispose();
    await rm(root, { force: true, recursive: true });
  }
} else {
  let forbidden = 0,
    allowed = 0;
  const local = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch() {
      forbidden++;
      return new Response("private");
    },
  });
  const site = Bun.serve({
    hostname: address,
    port: 80,
    fetch(req) {
      allowed++;
      if (new URL(req.url).pathname === "/redirect")
        return Response.redirect(local.url.href);
      return new Response(
        `<!doctype html><title>Public</title><p>Public</p>
  <img src="${local.url}private"><iframe src="${local.url}frame"></iframe>
  <script>fetch("${local.url}api");new WebSocket("ws://127.0.0.1:${local.port}/socket");</script>`,
        { headers: { "content-type": "text/html" } },
      );
    },
  });
  try {
    const client = Bun.spawn(
      [
        "setpriv",
        "--inh-caps=-all",
        "--ambient-caps=-all",
        process.execPath,
        fileURLToPath(import.meta.url),
        "client",
        local.url.href,
      ],
      { stdout: "inherit", stderr: "inherit" },
    );
    assert.equal(await client.exited, 0);
    assert.ok(allowed >= 2);
    assert.equal(forbidden, 0);
    console.log(
      "Public namespace · allowed",
      allowed,
      "· private hits",
      forbidden,
    );
  } finally {
    site.stop(true);
    local.stop(true);
  }
}
