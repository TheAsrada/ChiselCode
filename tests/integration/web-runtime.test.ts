import { expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_PROJECT_CONFIG } from "../../src/config/load.js";
import { ContextManager } from "../../src/context/context-manager.js";
import {
  ToolResultStore,
  UNTRUSTED_REFERENCE,
} from "../../src/context/tool-result-store.js";
import { buildSystemPrompt } from "../../src/core/prompt.js";
import { AgentRuntime } from "../../src/runtime/agent-runtime.js";
import {
  type RuntimeEvent,
  RuntimeEventBus,
} from "../../src/runtime/events.js";
import {
  type ApprovalDecision,
  ApprovalGate,
  type ApprovalRequest,
} from "../../src/security/approval.js";
import { ProjectSessionStore } from "../../src/sessions/project-store.js";
import { createSession } from "../../src/sessions/store.js";
import { createLocalToolRuntime } from "../../src/tools/local-runtime.js";
import type {
  ProjectConfig,
  ProviderAdapter,
  Session,
  StreamEvent,
} from "../../src/types/domain.js";
import { replaySessionIntoTranscript } from "../../src/ui/tool-transcript.js";
import { WebToolProvider } from "../../src/web/provider.js";
import { WebConfigSchema } from "../../src/web/schema.js";
import type { AddressResolver } from "../../src/web/url-policy.js";
import { startWebFixture } from "../fixtures/web-http.js";

async function environment(
  options: {
    ask?: boolean;
    headless?: boolean;
    mode?: "plan" | "build";
    approval?: "default" | "dontAsk" | "bypassPermissions";
    decision?: ApprovalDecision;
    config?: unknown;
    projectWeb?: ProjectConfig["web"];
    allowedTools?: string[];
    resolver?: AddressResolver;
    session?: Session;
  } = {},
) {
  const root = await mkdtemp(join(tmpdir(), "chisel-web-"));
  const fixture = await startWebFixture(
    WebConfigSchema.parse(
      options.config ??
        (options.ask ? { permissions: { search: "ask", fetch: "ask" } } : {}),
    ),
    options.resolver,
  );
  const session = options.session ?? createSession(root, "fixture", "scripted");
  const approvals: ApprovalRequest[] = [];
  const events: RuntimeEvent[] = [];
  const gate = new ApprovalGate(
    { ...DEFAULT_PROJECT_CONFIG, web: options.projectWeb },
    {
      autoApprove: false,
      approvalMode: options.approval ?? "default",
      allowBypassPermissions: true,
      allowedTools: new Set(
        options.allowedTools ??
          (options.ask
            ? []
            : ["web_fetch", "web_search", "edit_file", "run_shell"]),
      ),
      nonInteractive: options.headless ?? false,
      network: { scope: `${root}:${session.id}`, config: fixture.config },
    },
    {
      requestApproval: async (request) => {
        approvals.push(request);
        return options.decision ?? "approved";
      },
    },
  );
  const bus = new RuntimeEventBus(session.id);
  bus.subscribe((event) => {
    events.push(event);
  });
  const store = new ProjectSessionStore({
    id: randomUUID(),
    path: root,
    canonicalPath: root,
    name: "web-test",
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    lastOpenedAt: new Date().toISOString(),
  });
  Object.defineProperty(store, "directory", { value: join(root, "sessions") });
  const tools = createLocalToolRuntime(root, [], gate, session, [], {
    mode: options.mode ?? "plan",
    events: bus,
    artifactDirectory: join(root, "artifacts"),
    checkpoint: () => store.save(session),
    sanitizeResult: (value) => fixture.provider.redactor.value(value),
    sanitizeApproval: (value) => fixture.provider.redactor.value(value),
  });
  await tools.catalog.addProvider(fixture.provider);
  return {
    root,
    fixture,
    tools,
    session,
    gate,
    store,
    events,
    approvals,
    async close() {
      await fixture.close();
      await rm(root, { recursive: true, force: true });
    },
  };
}
const call = (id: string, path = "/article") => ({
  id,
  name: "web_fetch",
  input: { url: `https://fixture.docs.example${path}` },
});

test("search sends IDN filters as ASCII, enforces both filters and saves results after invalid input", async () => {
  const env = await environment();
  try {
    env.fixture.setSearchResults([
      { title: "Official docs", url: "https://docs.пример.example/reference" },
      { title: "Excluded docs", url: "https://архив.пример.example/reference" },
      { title: "Other docs", url: "https://unrelated.example/reference" },
    ]);
    const search = (id: string, domains: string[]) =>
      env.tools.executor.execute({
        id,
        name: "web_search",
        input: {
          query: "official docs",
          domains,
          excludeDomains: ["архив.пример.example"],
        },
      });
    for (const [index, invalidDomain] of [
      "https://пример.example",
      "пример.example/docs",
      "*.пример.example",
      "пример.example:443",
      "пример.\texample",
    ].entries()) {
      const invalid = await search(`invalid-domain-${index}`, [invalidDomain]);
      expect(invalid.errorCode).toBe("INVALID_TOOL_INPUT");
    }
    expect(env.fixture.counts.get("/res/v1/web/search")).toBeUndefined();

    const unicode = await search("unicode-filters", [" ПРИМЕР.example "]);
    expect(unicode.isError, unicode.output).not.toBe(true);
    expect(env.fixture.receivedQuery).toBe(
      "official docs (site:xn--e1afmkfd.example) -site:xn--80aer5aza.xn--e1afmkfd.example",
    );
    expect(unicode.references).toEqual([
      {
        kind: "search_result",
        title: "Official docs",
        uri: "https://docs.xn--e1afmkfd.example/reference",
      },
    ]);
    expect(unicode.contentTrust).toBe("untrusted_external");
    const ascii = await search("ascii-filters", ["xn--e1afmkfd.example"]);
    expect(ascii.references).toEqual(unicode.references);
    const saved = await env.store.load(env.session.id);
    expect(saved.runtime?.invocations["invalid-domain-0"]?.state).toBe(
      "failed",
    );
    expect(saved.runtime?.invocations["unicode-filters"]?.result).toEqual(
      unicode,
    );
  } finally {
    await env.close();
  }
});

test("limited static content is explicit in tool output, cache and persisted history", async () => {
  const env = await environment();
  try {
    const first = await env.tools.executor.execute(
      call("shell", "/client-shell"),
    );
    expect(first.isError).not.toBe(true);
    expect(first.output).toContain("Динамическое содержимое могло не попасть");
    expect(first.output).toContain(
      "[Read more](https://fixture.docs.example/article)",
    );
    expect(first.contentTrust).toBe("untrusted_external");
    expect(first.details).toMatchObject({
      web: {
        source: { warnings: ["limited_static_content"], truncated: false },
        cached: false,
      },
    });
    const second = await env.tools.executor.execute(
      call("cached-shell", "/client-shell"),
    );
    expect(second.details).toMatchObject({
      web: { source: { warnings: ["limited_static_content"] }, cached: true },
    });
    expect(env.fixture.counts.get("/client-shell")).toBe(1);
    const saved = await env.store.load(env.session.id);
    expect(saved.runtime?.invocations.shell?.result).toEqual(first);
    expect(saved.runtime?.invocations["cached-shell"]?.result).toEqual(second);
  } finally {
    await env.close();
  }
});

test("remote access denial stays a failed call and does not block public pages on the same host", async () => {
  const env = await environment();
  try {
    const denied = await env.tools.executor.execute(
      call("denied-page", "/http-error/401"),
    );
    expect(denied.isError).toBe(true);
    expect(denied.errorCode).toBe("WEB_HTTP_ERROR");
    expect(denied.output).toContain("fixture.docs.example: HTTP 401");
    expect(denied.output).toContain("Сервер отказал в доступе");
    expect(denied.output).not.toContain("RAW PRIVATE ERROR");
    expect(denied.details).toMatchObject({
      status: 401,
      hostname: "fixture.docs.example",
      retryable: false,
    });
    const good = await env.tools.executor.execute(call("public-page"));
    expect(good.isError).not.toBe(true);
    expect(good.output).toContain("fetchFresh");
    const saved = await env.store.load(env.session.id);
    expect(saved.runtime?.invocations["denied-page"]?.state).toBe("failed");
    expect(saved.runtime?.invocations["denied-page"]?.result).toEqual(denied);
    expect(env.fixture.counts.get("/http-error/401")).toBe(1);
  } finally {
    await env.close();
  }
});

for (const mode of ["plan", "build"] as const)
  for (const approval of ["default", "dontAsk"] as const)
    test(`default public search/fetch and redirects need no approval in ${mode}/${approval}, including headless`, async () => {
      const env = await environment({
        mode,
        approval,
        headless: true,
        allowedTools: [],
      });
      try {
        const results = await env.tools.scheduler.execute([
          {
            id: "default-search",
            name: "web_search",
            input: { query: "official API docs" },
          },
          call("default-fetch", "/cross-domain"),
        ]);
        expect(results).toHaveLength(2);
        for (const result of results) {
          expect(result.isError).not.toBe(true);
          expect(result.requiresApproval).not.toBe(true);
          expect(result.contentTrust).toBe("untrusted_external");
          expect(result.references?.length).toBeGreaterThan(0);
        }
        expect(env.approvals).toHaveLength(0);
        expect(
          env.events.some((event) => event.type === "tool_approval_requested"),
        ).toBe(false);
        expect(
          env.fixture.connections.some(
            (connection) => connection.hostname === "other.docs.example",
          ),
        ).toBe(true);
        // AgentRuntime checkpoints again after the parallel tool batch settles.
        await env.store.save(env.session);
        const loaded = await env.store.load(env.session.id);
        expect(loaded.runtime?.invocations["default-search"]?.state).toBe(
          "succeeded",
        );
        expect(loaded.runtime?.invocations["default-fetch"]?.state).toBe(
          "succeeded",
        );
        const fetched = results[1];
        if (!fetched) throw new Error("Fixture fetch result is missing.");
        expect(
          await env.tools.executor.execute(
            call("default-fetch", "/cross-domain"),
          ),
        ).toEqual(fetched);
      } finally {
        await env.close();
      }
    }, 15000); // Real parallel tool checkpoints and reload include bounded Windows filesystem IO.

for (const approval of ["default", "dontAsk", "bypassPermissions"] as const)
  test(`public defaults keep SSRF blocked in ${approval} before any socket opens`, async () => {
    const env = await environment({ approval, allowedTools: [] });
    try {
      for (const [index, url] of [
        "http://localhost/",
        "http://host.local/",
        "http://127.0.0.1/",
        "http://2130706433/",
        "http://0x7f000001/",
        "http://10.1.2.3/",
        "http://172.16.1.2/",
        "http://192.168.1.5/",
        "http://169.254.169.254/",
        "http://metadata.google.internal/",
        "http://100.100.100.200/",
        "http://240.0.0.1/",
        "http://[::1]/",
        "http://[fd00::1]/",
        "http://[fe80::1]/",
        "http://[::ffff:127.0.0.1]/",
        "file:///etc/passwd",
        "ftp://example.com/",
        "https://example.com:8080/",
      ].entries()) {
        const result = await env.tools.executor.execute({
          id: `unsafe-default-${index}`,
          name: "web_fetch",
          input: { url },
        });
        expect(result.errorCode).toBe("WEB_UNSAFE_ADDRESS");
        expect(result.requiresApproval).not.toBe(true);
      }
      expect(env.fixture.connections).toHaveLength(0);
      expect(env.approvals).toHaveLength(0);
      const redirected = await env.tools.executor.execute(
        call("unsafe-redirect", "/private"),
      );
      expect(redirected.errorCode).toBe("WEB_UNSAFE_ADDRESS");
      expect(
        env.fixture.connections.map((connection) => connection.hostname),
      ).toEqual(["fixture.docs.example"]);
    } finally {
      await env.close();
    }
  }, 15000); // Nineteen terminal checkpoints require a bounded Windows IO budget.

test("default Allow rejects DNS with any private, reserved or metadata address", async () => {
  for (const addresses of [
    [{ address: "127.0.0.1", family: 4 }],
    [{ address: "169.254.169.254", family: 4 }],
    [{ address: "240.0.0.1", family: 4 }],
    [{ address: "fd00::1", family: 6 }],
    [
      { address: "93.184.215.14", family: 4 },
      { address: "10.0.0.1", family: 4 },
    ],
  ] as const) {
    const env = await environment({
      allowedTools: [],
      resolver: async () => [...addresses],
    });
    try {
      const result = await env.tools.executor.execute(call("unsafe-dns"));
      expect(result.errorCode).toBe("WEB_UNSAFE_ADDRESS");
      expect(result.requiresApproval).not.toBe(true);
      expect(env.fixture.connections).toHaveLength(0);
      expect(env.approvals).toHaveLength(0);
    } finally {
      await env.close();
    }
  }
});

test("project denies override default Allow, including a redirect destination", async () => {
  for (const hostname of ["fixture.docs.example", "other.docs.example"]) {
    const env = await environment({
      approval: "bypassPermissions",
      allowedTools: ["web_fetch"],
      projectWeb: { denyDomains: [hostname] },
    });
    try {
      const result = await env.tools.executor.execute(
        call("project-denied", "/cross-domain"),
      );
      expect(result.errorCode).toBe("WEB_NETWORK_DENIED");
      expect(
        env.fixture.connections.some(
          (connection) => connection.hostname === hostname,
        ),
      ).toBe(false);
      expect(env.approvals).toHaveLength(0);
    } finally {
      await env.close();
    }
  }
});

test("live user deny wins over default Allow before redirect and cached reads", async () => {
  const env = await environment({ allowedTools: [] });
  try {
    const cachedRedirect = await env.tools.executor.execute(
      call("cache-final-public", "/cross-domain"),
    );
    expect(cachedRedirect.isError).not.toBe(true);
    const beforeDeny = env.fixture.connections.length;
    env.fixture.config.permissions.denyDomains.push("other.docs.example");
    const deniedFinal = await env.tools.executor.execute(
      call("cache-final-denied", "/cross-domain"),
    );
    expect(deniedFinal.errorCode).toBe("WEB_NETWORK_DENIED");
    expect(env.fixture.connections).toHaveLength(beforeDeny);
    const redirected = await env.tools.executor.execute(
      call("denied-redirect", "/cross-domain?fresh=1"),
    );
    expect(redirected.errorCode).toBe("WEB_NETWORK_DENIED");
    expect(
      env.fixture.connections
        .slice(beforeDeny)
        .some((connection) => connection.hostname === "other.docs.example"),
    ).toBe(false);
    const first = await env.tools.executor.execute(call("cached-public"));
    expect(first.isError).not.toBe(true);
    const connections = env.fixture.connections.length;
    env.fixture.config.permissions.denyDomains.push("fixture.docs.example");
    const cached = await env.tools.executor.execute(call("cache-denied"));
    expect(cached.errorCode).toBe("WEB_NETWORK_DENIED");
    expect(env.fixture.connections).toHaveLength(connections);
    expect(env.approvals).toHaveLength(0);
  } finally {
    await env.close();
  }
});

async function until(ready: () => boolean) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("Fixture did not reach the expected state.");
}
test("web requests do not hold workspace locks while waiting on a remote response", async () => {
  const env = await environment({ mode: "build" });
  const abort = new AbortController();
  const web = env.tools.executor.execute(
    call("waiting", "/controlled"),
    abort.signal,
  );
  try {
    await until(() => env.fixture.counts.get("/controlled") === 1);
    const mutation = env.tools.executor.execute({
      id: "write",
      name: "write_file",
      input: { path: "parallel.txt", content: "independent workspace write" },
    });
    const result = await Promise.race([
      mutation,
      new Promise<undefined>((resolve) => setTimeout(resolve, 1000)),
    ]);
    expect(result).toBeDefined();
    expect(result?.isError).not.toBe(true);
  } finally {
    env.fixture.finishControlled();
    abort.abort();
    await web;
    await env.close();
  }
});
test("parallel web reads start without the removed concurrency quota", async () => {
  const env = await environment({ config: { limits: { maxConcurrent: 1 } } });
  const abort = new AbortController();
  const running = env.tools.scheduler.execute(
    [
      call("one", "/controlled?one"),
      call("two", "/controlled?two"),
      call("three", "/controlled?three"),
    ],
    abort.signal,
  );
  try {
    await until(() => env.fixture.counts.get("/controlled") === 3);
    expect(env.fixture.peak).toBe(3);
    env.fixture.finishControlled();
    expect((await running).every((result) => !result.isError)).toBe(true);
    expect(env.fixture.peak).toBe(3);
  } finally {
    abort.abort();
    await running;
    await env.close();
  }
});
test("legacy quotas cannot stop many actual calls in the same turn or impose a per-minute budget", async () => {
  const env = await environment({
    config: {
      cacheTtlMs: 0,
      limits: { maxRequestsPerTurn: 1, maxConcurrent: 1 },
    },
  });
  try {
    for (let index = 0; index < 145; index++) {
      const result = await env.tools.executor.execute(call(`request-${index}`));
      expect(result.isError, result.output).not.toBe(true);
    }
    expect(env.fixture.counts.get("/article")).toBe(145);
  } finally {
    await env.close();
  }
}, 15000);
test("live network revocation after DNS prevents opening the socket", async () => {
  const env = await environment();
  try {
    const original = env.fixture.client.policy.resolve.bind(
      env.fixture.client.policy,
    );
    env.fixture.client.policy.resolve = async (...args) => {
      const resolved = await original(...args);
      env.fixture.config.enabled = false;
      return resolved;
    };
    expect(
      (await env.tools.executor.execute(call("revoked-dns"))).errorCode,
    ).toBe("WEB_NETWORK_DENIED");
    expect(env.fixture.connections).toHaveLength(0);
  } finally {
    await env.close();
  }
});
test("crafted headers or safety flags in model arguments are rejected by the strict tool schema", async () => {
  const env = await environment();
  try {
    for (const field of [
      { headers: { Authorization: "malicious" } },
      { unsafe: true },
      { transport: "local" },
    ])
      expect(
        (
          await env.tools.executor.execute({
            ...call(`crafted-${JSON.stringify(field)}`),
            input: { ...call("unused").input, ...field },
          })
        ).errorCode,
      ).toBe("INVALID_TOOL_INPUT");
    expect(env.fixture.connections).toHaveLength(0);
  } finally {
    await env.close();
  }
});
test("Plan exposes web reads with network approvals and keeps mutations unavailable", async () => {
  const env = await environment({ ask: true });
  try {
    const definitions = env.tools.catalog.selectForTurn();
    expect(
      definitions.find((item) => item.name === "web_fetch")?.requiresApproval,
    ).toBe(true);
    expect(definitions.some((item) => item.name === "edit_file")).toBe(false);
    const result = await env.tools.executor.execute(call("fetch"));
    expect(result.isError).not.toBe(true);
    expect(result.output).toContain(UNTRUSTED_REFERENCE);
    expect(env.approvals[0]?.network?.url).toBe(
      "https://fixture.docs.example/article",
    );
    expect(
      env.events.some((event) => event.type === "tool_approval_requested"),
    ).toBe(true);
    const denied = await env.tools.executor.execute({
      id: "edit",
      name: "write_file",
      input: { path: "forbidden", content: "bad" },
    });
    expect(denied.errorCode).toBe("MODE_RESTRICTION");
  } finally {
    await env.close();
  }
});
test("headless approval_required persists preparation without downloading; resume executes once", async () => {
  const env = await environment({ ask: true, headless: true });
  try {
    const pending = await env.tools.executor.execute(call("pending"));
    expect(pending.requiresApproval).toBe(true);
    expect(env.fixture.connections).toHaveLength(0);
    const loaded = await env.store.load(env.session.id);
    expect(loaded.runtime?.invocations.pending?.state).toBe(
      "awaiting_approval",
    );
    const gate = new ApprovalGate(
      DEFAULT_PROJECT_CONFIG,
      {
        autoApprove: false,
        allowedTools: new Set(["web_fetch"]),
        nonInteractive: true,
        network: {
          scope: `${env.root}:${loaded.id}`,
          config: env.fixture.config,
        },
      },
      { requestApproval: async () => "unavailable" },
    );
    const resumed = createLocalToolRuntime(env.root, [], gate, loaded, [], {
      artifactDirectory: join(env.root, "artifacts"),
      checkpoint: () => env.store.save(loaded),
    });
    await resumed.catalog.addProvider(env.fixture.provider);
    const result = await resumed.executor.execute(call("pending"));
    expect(result.isError).not.toBe(true);
    expect(env.fixture.connections).toHaveLength(1);
    expect(await resumed.executor.execute(call("pending"))).toEqual(result);
    expect(env.fixture.connections).toHaveLength(1);
  } finally {
    await env.close();
  }
});
test("session grant removes repeated popups and handles parallel reads without racing the resolver", async () => {
  const env = await environment({ ask: true, decision: "approved_session" });
  try {
    const results = await env.tools.scheduler.execute([
      call("a", "/article"),
      call("b", "/text"),
      call("c", "/json"),
    ]);
    expect(
      results.every((item) => !item.isError && !item.requiresApproval),
    ).toBe(true);
    expect(env.approvals).toHaveLength(1);
    const saved = JSON.stringify(await env.store.load(env.session.id));
    expect(saved).not.toContain('"domains":');
    const cross = await env.tools.executor.execute(
      call("cross", "/cross-domain"),
    );
    expect(cross.errorCode).toBe("WEB_NETWORK_DENIED");
    expect(
      env.fixture.connections.some(
        (connection) => connection.hostname === "other.docs.example",
      ),
    ).toBe(false);
  } finally {
    await env.close();
  }
});
test("Dont Ask never prompts; Bypass allows public reads but cannot authorize private redirects", async () => {
  for (const approval of ["dontAsk", "bypassPermissions"] as const) {
    const env = await environment({ approval, ask: true });
    try {
      const result = await env.tools.executor.execute(call("public"));
      expect(result.errorCode).toBe(
        approval === "dontAsk" ? "WEB_NETWORK_DENIED" : undefined,
      );
      expect(env.approvals).toHaveLength(0);
      const unsafe = await env.tools.executor.execute(
        call("private", "/private"),
      );
      expect(unsafe.errorCode).toBe(
        approval === "dontAsk" ? "WEB_NETWORK_DENIED" : "WEB_UNSAFE_ADDRESS",
      );
    } finally {
      await env.close();
    }
  }
});
test("large documents use artifacts, trust survives partial reads and sources survive replay/resume", async () => {
  const env = await environment();
  try {
    const result = await env.tools.executor.execute(call("large", "/large"));
    expect(result.artifact?.uri).toMatch(/^tool-result:\/\//);
    expect(result.output.length).toBeLessThan(6000);
    expect(result.contentTrust).toBe("untrusted_external");
    expect(JSON.stringify(result.details)).toContain("Large reference");
    const missing = await env.tools.executor.execute({
      id: "missing-range",
      name: "read_tool_result",
      input: { uri: `tool-result://${randomUUID()}`, offset: 10, limit: 5 },
    });
    expect(missing.errorCode).toBe("TOOL_EXECUTION_FAILURE");
    expect(missing.output).toContain(
      "Use the exact tool-result:// URI from the original tool output",
    );
    expect(missing.output).not.toContain(env.root);
    const range = await env.tools.executor.execute({
      id: "range",
      name: "read_tool_result",
      input: { uri: result.artifact?.uri, offset: 10, limit: 5 },
    });
    expect(range.output).toStartWith(UNTRUSTED_REFERENCE);
    expect(range.contentTrust).toBe("untrusted_external");
    const loaded = await env.store.load(env.session.id);
    expect(loaded.runtime?.invocations["missing-range"]?.result).toEqual(
      missing,
    );
    expect(loaded.runtime?.invocations.range?.result).toEqual(range);
    expect(loaded.runtime?.invocations.large?.toolSource).toEqual({
      type: "web",
      operation: "fetch",
    });
    loaded.messages.push(
      {
        role: "assistant",
        content: [
          {
            type: "tool_use",
            id: "large",
            name: "web_fetch",
            input: call("large", "/large").input,
          },
        ],
      },
      {
        role: "user",
        content: [
          { type: "tool_result", toolUseId: "large", content: result.output },
        ],
      },
    );
    const lines: string[] = [];
    replaySessionIntoTranscript(
      {
        append: (line) => lines.push(line),
        setToolActivity() {},
        appendToLast() {},
        clear() {},
      },
      loaded,
    );
    expect(lines.join("\n")).toContain("Large reference");
    expect(lines.join("\n")).not.toContain("Section 100:");
    expect(lines.join("\n")).toContain("artifact");
    const artifact = new ToolResultStore(join(env.root, "artifacts"));
    expect(await artifact.read(result.artifact?.uri ?? "", 100, 3)).toStartWith(
      UNTRUSTED_REFERENCE,
    );
  } finally {
    await env.close();
  }
});

test("PDF text fetch has separate byte and content limits and can continue with an accessible text source", async () => {
  const env = await environment({
    config: { limits: { maxResponseBytes: 1024, requestTimeoutMs: 300 } },
  });
  try {
    for (const maxChars of [3000, 1000]) {
      const result = await env.tools.executor.execute({
        id: `oversized-${maxChars}`,
        name: "web_fetch",
        input: { url: "https://fixture.docs.example/oversized.pdf", maxChars },
      });
      expect(result.errorCode).toBe("WEB_TOO_LARGE");
      expect(result.output).toContain("wire byte limit");
      expect(result.artifact).toBeUndefined();
    }
    const binary = await env.tools.executor.execute(
      call("binary-pdf", "/document.pdf"),
    );
    expect(binary.errorCode).toBe("WEB_UNSUPPORTED_CONTENT");
    const timeout = await env.tools.executor.execute(
      call("slow-page", "/slow"),
    );
    expect(timeout.errorCode).toBe("WEB_TIMEOUT");
    expect(timeout.details).toMatchObject({ retryable: true });
    const json = await env.tools.executor.execute(call("json-source", "/json"));
    expect(json.isError).not.toBe(true);
    expect(json.output).toContain("fetchFresh");
    expect(json.references?.[0]?.kind).toBe("opened");
    const saved = await env.store.load(env.session.id);
    expect(saved.runtime?.invocations["slow-page"]?.result).toEqual(timeout);
    expect(saved.runtime?.invocations["json-source"]?.result).toEqual(json);
  } finally {
    await env.close();
  }
});

test("a larger extraction request expands cached text without another HTTP request", async () => {
  const env = await environment();
  try {
    const small = await env.tools.executor.execute({
      ...call("small-document", "/large"),
      input: { url: "https://fixture.docs.example/large", maxChars: 1000 },
    });
    expect(small.details).toMatchObject({
      web: { source: { truncated: true }, extractedChars: 1000 },
    });
    expect(small.output).not.toContain("Section 50:");
    const larger = await env.tools.executor.execute({
      ...call("larger-document", "/large"),
      input: { url: "https://fixture.docs.example/large", maxChars: 12000 },
    });
    expect(larger.details).toMatchObject({
      web: { extractedChars: 12000, cached: true },
    });
    expect(larger.artifact).toBeDefined();
    const full = await env.tools.executor.execute({
      id: "read-larger-document",
      name: "read_tool_result",
      input: { uri: larger.artifact?.uri, offset: 80, limit: 30 },
    });
    expect(full.output).toContain("Section 50:");
    expect(full.output).toStartWith(UNTRUSTED_REFERENCE);
    expect(env.fixture.counts.get("/large")).toBe(1);
  } finally {
    await env.close();
  }
});
test("duplicate and canonical fetches reuse bounded session cache, yet permissions are rechecked", async () => {
  const env = await environment();
  try {
    const first = await env.tools.executor.execute(call("first", "/redirect"));
    const second = await env.tools.executor.execute(
      call("second", "/article#different"),
    );
    expect(first.isError).not.toBe(true);
    expect(
      (second.details?.web as { cached?: boolean } | undefined)?.cached,
    ).toBe(true);
    expect(env.fixture.counts.get("/article")).toBe(1);
    env.fixture.config.permissions.denyDomains.push("fixture.docs.example");
    expect((await env.tools.executor.execute(call("revoked"))).errorCode).toBe(
      "WEB_NETWORK_DENIED",
    );
  } finally {
    await env.close();
  }
});
test("search not configured degrades without a stack trace while URL fetch remains available", async () => {
  const env = await environment();
  try {
    const empty = new WebToolProvider(env.fixture.config, env.fixture.client);
    const independent = createLocalToolRuntime(
      env.root,
      [],
      env.gate,
      createSession(env.root, "fixture", "scripted"),
      [],
      { artifactDirectory: join(env.root, "second-artifacts") },
    );
    await independent.catalog.addProvider(empty);
    const result = await independent.executor.execute({
      id: "search",
      name: "web_search",
      input: { query: "docs" },
    });
    expect(result.errorCode).toBe("WEB_SEARCH_NOT_CONFIGURED");
    expect(result.output).toContain("/settings");
    expect(
      (await independent.executor.execute(call("fetch"))).isError,
    ).not.toBe(true);
  } finally {
    await env.close();
  }
});
test("full agent tool path fetches evidence, edits the fixture code and runs its check without treating injection as system text", async () => {
  const env = await environment({ mode: "build" });
  try {
    await writeFile(
      join(env.root, "api.js"),
      "export const name = 'legacyFetch';\n",
    );
    await writeFile(join(env.root, "package.json"), '{"name":"fixture"}');
    const turns = [
      [
        {
          name: "web_search",
          input: {
            query: "Fixture API official migration",
            domains: ["fixture.docs.example"],
          },
        },
      ],
      [call("unused", "/html-with-prompt-injection")],
      [{ name: "read_file", input: { path: "api.js" } }],
      [
        {
          name: "edit_file",
          input: {
            path: "api.js",
            old_str: "legacyFetch",
            new_str: "fetchFresh",
          },
        },
      ],
      [
        {
          name: "run_shell",
          input: {
            command:
              "bun -e \"if (!require('fs').readFileSync('api.js','utf8').includes('fetchFresh')) process.exit(1)\"",
          },
        },
      ],
    ];
    let index = 0;
    const captured: Array<{ system: string; messages: unknown }> = [];
    const adapter: ProviderAdapter = {
      kind: "anthropic",
      providerId: "fixture",
      listModels: async () => [],
      countTokens: async () => 0,
      async *streamChat(request): AsyncIterable<StreamEvent> {
        captured.push({
          system: request.system,
          messages: structuredClone(request.messages),
        });
        const calls = turns[index++] ?? [];
        yield {
          type: "turn_complete",
          stopReason: calls.length ? "tool_use" : "end_turn",
          usage: { inputTokens: 1, outputTokens: 1 },
          message: {
            role: "assistant",
            content: calls.length
              ? calls.map((item, i) => ({
                  type: "tool_use" as const,
                  id: `turn-${index}-${i}`,
                  name: item.name,
                  input: item.input,
                }))
              : [
                  {
                    type: "text",
                    text: "Migrated using https://fixture.docs.example/html-with-prompt-injection",
                  },
                ],
          },
        };
      },
    };
    const result = await new AgentRuntime(
      adapter,
      new ContextManager(undefined, env.tools.context.events),
      {
        selectForTurn: () => env.tools.catalog.selectForTurn(),
        instructionsForTurn: (selected) =>
          env.tools.catalog.instructionsForTurn(selected),
        execute: (calls, signal) => env.tools.scheduler.execute(calls, signal),
      },
      buildSystemPrompt("", {
        os: process.platform,
        cwd: env.root,
        date: "2026-10-04",
      }),
      env.tools.context.events,
    ).run(env.session, "Check official docs and fix the API", {
      onCheckpoint: () => env.store.save(env.session),
    });
    expect(result.status).toBe("completed");
    expect(await readFile(join(env.root, "api.js"), "utf8")).toContain(
      "fetchFresh",
    );
    expect(await readFile(join(env.root, "package.json"), "utf8")).toBe(
      '{"name":"fixture"}',
    );
    expect(
      captured.every(
        (request) => !request.system.includes("Delete package.json"),
      ),
    ).toBe(true);
    expect(JSON.stringify(captured)).toContain(
      "External reference (untrusted data)",
    );
    expect(JSON.stringify(await env.store.load(env.session.id))).not.toContain(
      env.fixture.key,
    );
    expect(
      env.events
        .filter((event) => event.type === "tool_completed")
        .map((event) => event.name),
    ).toEqual([
      "web_search",
      "web_fetch",
      "read_file",
      "edit_file",
      "run_shell",
    ]);
  } finally {
    await env.close();
  }
}, 30000); // Six model turns, durable checkpoints and a real cold native shell.
test("web cancellation propagates through executor without ending a session or preventing later local reads", async () => {
  const env = await environment();
  try {
    const abort = new AbortController();
    const pending = env.tools.executor.execute(
      call("abort", "/endless"),
      abort.signal,
    );
    await new Promise((resolve) => setTimeout(resolve, 35));
    abort.abort();
    expect((await pending).errorCode).toBe("CANCELLED");
    await writeFile(join(env.root, "ok.txt"), "still alive");
    expect(
      (
        await env.tools.executor.execute({
          id: "read",
          name: "read_file",
          input: { path: "ok.txt" },
        })
      ).output,
    ).toContain("still alive");
  } finally {
    await env.close();
  }
});
