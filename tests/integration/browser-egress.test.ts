import { expect, test } from "bun:test";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:https";
import { connect } from "node:net";
import { join } from "node:path";
import { connect as tls } from "node:tls";
import { startEgress } from "../../src/browser/egress.js";
import { UrlPolicy } from "../../src/web/url-policy.js";
import { listen, networkCertificates } from "../fixtures/network-proxy.js";

test.skipIf(process.platform !== "linux")(
  "egress pins CONNECT, rejects mixed DNS and keeps TLS validation at the client",
  async () => {
    const work = await mkdtemp("/tmp/chisel-egress-");
    const path = join(work, "unix");
    const certificates = await networkCertificates();
    let requests = 0;
    const server = createServer(certificates, (_req, res) => {
      requests++;
      res.end("verified");
    });
    const port = await listen(server);
    const host = "127.0.0.1:" + port;
    const proxy = await startEgress(
      path,
      ["https://" + host],
      async () => true,
    );
    const tunnel = async (path: string, authority: string) => {
      const socket = connect(path);
      await once(socket, "connect");
      socket.write(
        `CONNECT ${authority} HTTP/1.1\r\nHost: ${authority}\r\n\r\n`,
      );
      const [head] = await once(socket, "data");
      return { socket, head: String(head) };
    };
    try {
      const denied = await tunnel(path, "127.0.0.1:42");
      expect(denied.head).toContain("403");
      denied.socket.destroy();
      const allowed = await tunnel(path, host);
      expect(allowed.head).toContain("200");
      const client = tls({
        socket: allowed.socket,
        servername: "localhost",
        ca: certificates.ca,
      });
      await once(client, "secureConnect");
      expect(client.authorized).toBe(true);
      client.write(
        "GET / HTTP/1.1\r\nHost: " + host + "\r\nConnection: close\r\n\r\n",
      );
      let body = "";
      for await (const chunk of client) body += chunk;
      expect(body).toContain("verified");
      let dns = 0;
      const guarded = await startEgress(
        path + "-public",
        ["https://public.example"],
        async () => true,
        new UrlPolicy(async () => {
          dns++;
          return [
            { address: "8.8.8.8", family: 4 },
            { address: "127.0.0.1", family: 4 },
          ];
        }),
      );
      try {
        for (const authority of [
          host,
          "[::1]:443",
          "169.254.169.254:443",
          "public.example:443",
        ]) {
          const denied = await tunnel(path + "-public", authority);
          expect(denied.head).toContain("403");
          denied.socket.destroy();
        }
        expect(dns).toBe(1);
        expect(requests).toBe(1);
      } finally {
        await guarded.close();
      }
    } finally {
      await proxy.close();
      server.closeAllConnections();
      server.close();
      await rm(work, { force: true, recursive: true });
    }
  },
);
