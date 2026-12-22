import { randomUUID } from "node:crypto";
import {
  lstat,
  mkdir,
  open,
  readdir,
  readFile,
  realpath,
  rm,
  stat,
} from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { z } from "zod";
import {
  type BackgroundReceipt,
  BackgroundReceiptSchema,
} from "../background/contracts.js";
import {
  ensureMainSpend,
  recomputeSessionSpend,
  spendForRecord,
} from "../models/accounting.js";
import {
  isModelRequestActive,
  MODEL_REQUEST_LIMITS,
  type SideQueryRecord,
} from "../models/contracts.js";
import { sessionProjectsDir, sessionsRootDir } from "../paths/home.js";
import type { AgentMode } from "../runtime/agent-mode.js";
import { ScratchWorkspace } from "../scratch/workspace.js";
import type { ApprovalMode } from "../security/approval-mode.js";
import { type ChildReceipt, subagentActive } from "../subagents/contracts.js";
import { ChildReceiptSchema } from "../subagents/schema.js";
import { isUserRequest, type Session } from "../types/domain.js";
import { clipText } from "../utils/text.js";
import { replaceSessionFile } from "./atomic.js";
import { withLock } from "./lock.js";
import {
  legacyProfileId,
  migrateSessionRecord,
  withSessionCompatibility,
} from "./migrate.js";
import { initializeSessionState } from "./migrations.js";
import {
  SessionIdSchema as idSchema,
  SessionV3Schema as persistedSessionSchema,
  SideQueryRecordSchema,
  SessionTimestampSchema as timestamp,
  SessionUsageSchema as usageSchema,
} from "./schema.js";

const projectSchema = z.object({
  schemaVersion: z.literal(1),
  id: idSchema,
  name: z.string(),
  path: z.string(),
  canonicalPath: z.string(),
  createdAt: timestamp,
  lastOpenedAt: timestamp,
  git: z
    .object({ remote: z.string().optional(), branch: z.string().optional() })
    .optional(),
});
const registrySchema = z.object({
  schemaVersion: z.literal(1),
  projects: z.array(projectSchema),
});
const summarySchema = z.object({
  id: idSchema,
  title: z.string(),
  titleSource: z.enum(["auto", "user"]),
  createdAt: timestamp,
  updatedAt: timestamp,
  providerId: z.string().min(1),
  profileId: z.string().min(1),
  model: z.string(),
  gitBranch: z.string().optional(),
  subagentOwnerId: z.uuid().optional(),
  backgroundOwnerId: z.uuid().optional(),
  messageCount: z.number().int().nonnegative(),
  totalTokens: usageSchema,
  lastUserMessage: z.string().optional(),
});
const indexSchema = z.object({
  schemaVersion: z.literal(2),
  sessions: z.array(summarySchema),
});

export type SessionSummary = z.infer<typeof summarySchema>;
export type ProjectMetadata = z.infer<typeof projectSchema>;
// A file/index update gap can be observed by several child checkpoints and the
// viewer together. Share one repair instead of queuing a full scan for each reader.
const indexRepairs = new Map<string, Promise<SessionSummary[]>>();

export function assertSessionId(id: string): string {
  return idSchema.parse(id);
}
const isMissing = (error: unknown): boolean =>
  (error as NodeJS.ErrnoException).code === "ENOENT";
async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8"));
}
async function atomicJson(
  path: string,
  value: unknown,
  assertOwned: () => Promise<void>,
): Promise<void> {
  const temporary = `${path}.${randomUUID()}.tmp`;
  const handle = await open(temporary, "wx", 0o600);
  try {
    await handle.writeFile(`${JSON.stringify(value, null, 2)}\n`, "utf8");
    await handle.sync();
  } finally {
    await handle.close();
  }
  try {
    await replaceSessionFile(temporary, path, assertOwned);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}
async function canonicalize(path: string): Promise<string> {
  let canonical: string;
  try {
    canonical = await realpath(resolve(path));
  } catch {
    canonical = resolve(path);
  }
  return process.platform === "win32"
    ? canonical.replaceAll("/", "\\").toLowerCase()
    : canonical;
}
async function listFiles(directory: string): Promise<string[]> {
  try {
    return await readdir(directory);
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
}
async function recoverProjects(): Promise<ProjectMetadata[]> {
  const projects: ProjectMetadata[] = [];
  for (const id of await listFiles(sessionProjectsDir())) {
    if (!idSchema.safeParse(id).success) continue;
    try {
      const project = projectSchema.parse(
        await readJson(join(sessionProjectsDir(), id, "project.json")),
      );
      if (project.id === id) projects.push(project);
    } catch {
      /* damaged metadata is isolated */
    }
  }
  return projects;
}
export class SessionProjectRegistry {
  /** Inspection must not hide a corrupt registry, scan unrelated history or repair it. */
  async existingForPath(
    path: string,
  ): Promise<ProjectSessionStore | undefined> {
    let registry: z.infer<typeof registrySchema>;
    try {
      registry = registrySchema.parse(
        await readJson(join(sessionsRootDir(), "projects.json")),
      );
    } catch (error) {
      if (isMissing(error)) return;
      throw error;
    }
    const matches = registry.projects.filter((p) => p.canonicalPath === path);
    if (matches.length > 1)
      throw new Error("Неоднозначная запись проекта в реестре сессий.");
    if (matches[0]) return new ProjectSessionStore(matches[0]);
  }

  async list(): Promise<ProjectMetadata[]> {
    try {
      return registrySchema.parse(
        await readJson(join(sessionsRootDir(), "projects.json")),
      ).projects;
    } catch {
      return recoverProjects();
    }
  }
  async forPath(path: string): Promise<ProjectSessionStore> {
    await mkdir(sessionProjectsDir(), { recursive: true });
    const canonicalPath = await canonicalize(path);
    const registryPath = join(sessionsRootDir(), "projects.json");
    const project = await withLock(registryPath, async (assertOwned) => {
      const projects = await this.list();
      const now = new Date().toISOString();
      let item = projects.find(
        (entry) => entry.canonicalPath === canonicalPath,
      );
      if (!item) {
        item = {
          schemaVersion: 1,
          id: randomUUID(),
          name: basename(resolve(path)),
          path: resolve(path),
          canonicalPath,
          createdAt: now,
          lastOpenedAt: now,
        };
        projects.push(item);
      } else item.lastOpenedAt = now;
      const directory = join(sessionProjectsDir(), item.id);
      await mkdir(directory, { recursive: true });
      await atomicJson(join(directory, "project.json"), item, assertOwned);
      await atomicJson(
        registryPath,
        { schemaVersion: 1, projects },
        assertOwned,
      );
      return item;
    });
    const store = new ProjectSessionStore(project);
    await store.migrateLegacy();
    return store;
  }
}

function toSummary(session: Session): SessionSummary {
  const last = [...session.messages].reverse().find(isUserRequest);
  return {
    id: session.id,
    title: session.title ?? "Без названия",
    titleSource: session.titleSource ?? "auto",
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    providerId: session.providerId,
    profileId: session.profileId,
    model: session.model,
    gitBranch: session.gitBranch,
    ...(session.subagent ? { subagentOwnerId: session.subagent.ownerId } : {}),
    ...(session.backgroundExecution
      ? { backgroundOwnerId: session.backgroundExecution.ownerId }
      : {}),
    messageCount: session.messages.length,
    totalTokens: session.totalTokens,
    lastUserMessage: last
      ? clipText(
          last.content
            .flatMap((item) => (item.type === "text" ? [item.text] : []))
            .join(" ") || "Фото",
          300,
        )
      : undefined,
  };
}
export class ProjectSessionStore {
  readonly projectId: string;
  readonly directory: string;
  constructor(readonly project: ProjectMetadata) {
    this.projectId = project.id;
    this.directory = join(sessionProjectsDir(), project.id);
  }
  private file(id: string): string {
    return join(this.directory, `${assertSessionId(id)}.json`);
  }
  private get indexPath(): string {
    return join(this.directory, "index.json");
  }
  create(provider: Session["providerId"], model: string): Session {
    const now = new Date().toISOString();
    return withSessionCompatibility({
      id: randomUUID(),
      projectPath: this.project.path,
      messages: [],
      providerId: provider,
      profileId: legacyProfileId(provider),
      model,
      title: "Без названия",
      titleSource: "auto",
      totalTokens: {
        inputTokens: 0,
        outputTokens: 0,
      },
      totalCost: 0,
      undoStack: [],
      createdAt: now,
      updatedAt: now,
    });
  }
  async startNew(
    currentId: string | undefined,
    defaults: { provider: Session["providerId"]; model: string },
    overrides: { provider?: Session["providerId"]; model?: string } = {},
  ): Promise<Session> {
    const current = currentId ? await this.load(currentId) : undefined;
    const provider =
      overrides.provider ?? current?.providerId ?? defaults.provider;
    const model = overrides.model ?? current?.model ?? defaults.model;
    if (current) {
      current.providerId = provider;
      if (overrides.provider) current.profileId = legacyProfileId(provider);
      if (current.model !== model) current.contextSnapshot = undefined;
      current.model = model;
      await this.save(current);
    }
    const next = this.create(provider, model);
    next.profileId = overrides.provider
      ? legacyProfileId(provider)
      : (current?.profileId ?? legacyProfileId(provider));
    await this.save(next);
    return next;
  }
  async save(session: Session): Promise<void> {
    await this.writeSession(session, false);
  }
  async insertImported(session: Session): Promise<boolean> {
    return this.writeSession(session, true);
  }
  private async writeSession(
    session: Session,
    insertOnly: boolean,
  ): Promise<boolean> {
    assertSessionId(session.id);
    initializeSessionState(session);
    if (!insertOnly) session.updatedAt = new Date().toISOString();
    if (!session.titleSource) session.titleSource = "auto";
    await mkdir(this.directory, { recursive: true });
    const { projectPath: _projectPath, ...fields } = session;
    let persisted = persistedSessionSchema.parse({
      ...migrateSessionRecord(fields),
      schemaVersion: 3,
      title: session.title || "Без названия",
    });
    await this.list();
    return withLock(this.indexPath, async (assertOwned) => {
      if (insertOnly) {
        try {
          await lstat(this.file(session.id));
          return false;
        } catch (error) {
          if (!isMissing(error)) throw error;
        }
      }
      let prior: z.infer<typeof persistedSessionSchema> | undefined;
      try {
        prior = persistedSessionSchema.parse(
          migrateSessionRecord(await readJson(this.file(session.id))),
        );
      } catch (error) {
        if (!isMissing(error)) throw error;
      }
      // This writer owns main state only. Side metadata is read *inside* the lock,
      // so a checkpoint captured before a side completion cannot erase it.
      ensureMainSpend(session);
      const merged = withSessionCompatibility({
        ...persisted,
        projectPath: session.projectPath,
        mainSpend: structuredClone(session.mainSpend),
        sideQueries: prior?.sideQueries ?? persisted.sideQueries,
        sideQuerySpend: prior?.sideQuerySpend ?? persisted.sideQuerySpend,
        children: prior?.children ?? persisted.children,
        backgroundTasks: prior?.backgroundTasks ?? persisted.backgroundTasks,
      });
      recomputeSessionSpend(merged);
      if (!insertOnly) merged.updatedAt = new Date().toISOString();
      const { projectPath: _mergedPath, ...mergedFields } = merged;
      persisted = persistedSessionSchema.parse({
        ...mergedFields,
        schemaVersion: 3,
      });
      await atomicJson(this.file(session.id), persisted, assertOwned);
      let index: z.infer<typeof indexSchema>;
      try {
        index = indexSchema.parse(await readJson(this.indexPath));
      } catch {
        index = { schemaVersion: 2, sessions: [] };
      }
      index.sessions = [
        toSummary(merged),
        ...index.sessions.filter((entry) => entry.id !== session.id),
      ];
      await atomicJson(this.indexPath, index, assertOwned);
      session.children = structuredClone(merged.children);
      session.backgroundTasks = structuredClone(merged.backgroundTasks);
      session.sideQueries = structuredClone(merged.sideQueries);
      session.sideQuerySpend = structuredClone(merged.sideQuerySpend);
      session.totalTokens = { ...merged.totalTokens };
      session.totalCost = merged.totalCost;
      session.costEstimate = merged.costEstimate;
      return true;
    });
  }
  /** A process patch owns only its narrow receipt; no messages, spend or raw logs. */
  async patchBackground(
    id: string,
    update: BackgroundReceipt,
  ): Promise<Session> {
    const receipt = BackgroundReceiptSchema.parse(update);
    assertSessionId(id);
    await this.list();
    return withLock(this.indexPath, async (assertOwned) => {
      const session = await this.load(id);
      const prior = session.backgroundTasks?.[receipt.id];
      if (prior && prior.revision >= receipt.revision) return session;
      session.backgroundTasks ??= {};
      session.backgroundTasks[receipt.id] = receipt;
      session.updatedAt = new Date().toISOString();
      await this.writePatchedSession(session, assertOwned);
      return session;
    });
  }
  /** A child patch owns only its receipt/spend; it cannot overwrite main or /btw state. */
  async patchChild(id: string, update: ChildReceipt): Promise<Session> {
    const receipt = ChildReceiptSchema.parse(update);
    if (
      receipt.child.parentSessionId !== assertSessionId(id) ||
      receipt.child.rootOwnerId !== id
    )
      throw new Error("Помощник принадлежит другому разговору.");
    await this.list();
    return withLock(this.indexPath, async (assertOwned) => {
      const session = await this.load(id);
      ensureMainSpend(session);
      const prior = session.children?.[receipt.child.id];
      if (prior && prior.revision >= receipt.revision) return session;
      if (
        prior &&
        (prior.child.parentRoot !== receipt.child.parentRoot ||
          prior.child.invocationId !== receipt.child.invocationId)
      )
        throw new Error("Владелец помощника изменился.");
      session.children ??= {};
      session.children[receipt.child.id] = receipt;
      recomputeSessionSpend(session);
      session.updatedAt = new Date().toISOString();
      await this.writePatchedSession(session, assertOwned);
      return session;
    });
  }
  /** The side writer owns one record/accounting entry, never messages/runtime/preferences. */
  async patchSideQuery(id: string, update: SideQueryRecord): Promise<Session> {
    const record = SideQueryRecordSchema.parse(update);
    if (record.owner.sessionId !== assertSessionId(id))
      throw new Error("Side request belongs to a different session.");
    await this.list();
    return withLock(this.indexPath, async (assertOwned) => {
      const session = await this.load(id);
      ensureMainSpend(session);
      const records = session.sideQueries ?? [];
      const prior = records.find(
        (item) => item.operationId === record.operationId,
      );
      if (prior && prior.revision >= record.revision) return session;
      if (
        prior &&
        (prior.owner.extensionId !== record.owner.extensionId ||
          prior.owner.generation !== record.owner.generation)
      )
        throw new Error("Side request owner changed.");
      session.sideQueries = records.filter(
        (item) => item.operationId !== record.operationId,
      );
      session.sideQueries.push(record);
      const terminal = session.sideQueries.filter(
        (item) => !isModelRequestActive(item.status),
      );
      const retained = new Set(
        terminal
          .slice(-MODEL_REQUEST_LIMITS.retainedRecords)
          .map((item) => item.operationId),
      );
      session.sideQueries = session.sideQueries.filter(
        (item) =>
          isModelRequestActive(item.status) || retained.has(item.operationId),
      );
      // Small per-operation expense entries outlive retained text. Assignment,
      // rather than addition, makes duplicate terminal checkpoints idempotent.
      session.sideQuerySpend ??= {};
      session.sideQuerySpend[record.operationId] = spendForRecord(record);
      recomputeSessionSpend(session);
      session.updatedAt = new Date().toISOString();
      await this.writePatchedSession(session, assertOwned);
      return session;
    });
  }
  /** Called at an owner resume boundary, never by ordinary checkpoint/load. */
  async interruptSideQueries(id: string): Promise<Session> {
    await this.list();
    return withLock(this.indexPath, async (assertOwned) => {
      const session = await this.load(id);
      let changed = false;
      for (const record of session.sideQueries ?? []) {
        if (!isModelRequestActive(record.status)) continue;
        changed = true;
        record.status = "interrupted";
        record.error = {
          code: "MODEL_REQUEST_INTERRUPTED",
          message:
            "Побочный запрос прерван при завершении приложения; автоматически не повторяется.",
        };
        record.updatedAt = record.finishedAt = new Date().toISOString();
        record.revision++;
      }
      if (changed) await this.writePatchedSession(session, assertOwned);
      return session;
    });
  }
  private async writePatchedSession(
    session: Session,
    assertOwned: () => Promise<void>,
  ): Promise<void> {
    const { projectPath: _projectPath, ...fields } = session;
    const persisted = persistedSessionSchema.parse({
      ...fields,
      schemaVersion: 3,
    });
    await atomicJson(this.file(session.id), persisted, assertOwned);
    const index = indexSchema.parse(await readJson(this.indexPath));
    index.sessions = [
      toSummary(session),
      ...index.sessions.filter((entry) => entry.id !== session.id),
    ];
    await atomicJson(this.indexPath, index, assertOwned);
  }
  async load(id: string): Promise<Session> {
    const raw = await readJson(this.file(id));
    let parsed: z.infer<typeof persistedSessionSchema>;
    try {
      parsed = persistedSessionSchema.parse(migrateSessionRecord(raw));
    } catch {
      throw new Error(
        `Invalid session at ${this.file(id)}; original file was not changed.`,
      );
    }
    if (parsed.id !== id)
      throw new Error(`ID сессии не совпадает с именем файла: ${id}`);
    const session = withSessionCompatibility({
      ...parsed,
      projectPath: this.project.path,
    });
    initializeSessionState(session);
    if (
      session.context?.activeCheckpoint &&
      session.context.activeCheckpoint.throughMessageIndex >
        session.messages.length
    )
      throw new Error("Invalid context checkpoint boundary.");
    return session;
  }
  async list(): Promise<SessionSummary[]> {
    let index: z.infer<typeof indexSchema>;
    try {
      index = indexSchema.parse(await readJson(this.indexPath));
    } catch {
      return this.rebuildIndex();
    }
    const files = (await listFiles(this.directory)).filter(
      (name) =>
        name.endsWith(".json") && idSchema.safeParse(name.slice(0, -5)).success,
    );
    const ids = new Set(files.map((name) => name.slice(0, -5)));
    if (
      ids.size !== index.sessions.length ||
      index.sessions.some((entry) => !ids.has(entry.id))
    )
      return this.rebuildIndex();
    // Metadata-only stat detects a session file written before a crashed index update.
    const indexStat = await stat(this.indexPath);
    for (const name of files)
      if (
        (await stat(join(this.directory, name))).mtimeMs >
        indexStat.mtimeMs + 2
      )
        return this.rebuildIndex();
    return index.sessions.sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }
  /** History browsing is app-owned and never repairs indexes, migrates or opens a root. */
  async listReadonly(): Promise<SessionSummary[]> {
    try {
      return indexSchema
        .parse(await readJson(this.indexPath))
        .sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch {
      const summaries: SessionSummary[] = [];
      for (const name of await listFiles(this.directory)) {
        const id = name.endsWith(".json") ? name.slice(0, -5) : "";
        if (!idSchema.safeParse(id).success) continue;
        try {
          summaries.push(toSummary(await this.load(id)));
        } catch {
          /* Preserve damaged history. */
        }
      }
      return summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
  }
  async getSummary(id: string): Promise<SessionSummary | undefined> {
    return (await this.list()).find((item) => item.id === assertSessionId(id));
  }
  async rebuildIndex(): Promise<SessionSummary[]> {
    const key =
      process.platform === "win32"
        ? this.indexPath.toLowerCase()
        : this.indexPath;
    const prior = indexRepairs.get(key);
    if (prior) return structuredClone(await prior);
    const rebuild = Promise.resolve().then(() =>
      withLock(this.indexPath, async (assertOwned) => {
        const sessions: SessionSummary[] = [];
        for (const name of await listFiles(this.directory)) {
          if (!name.endsWith(".json")) continue;
          const id = name.slice(0, -5);
          if (!idSchema.safeParse(id).success) continue;
          try {
            sessions.push(toSummary(await this.load(id)));
          } catch {
            /* corrupt session remains on disk */
          }
        }
        sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        await atomicJson(
          this.indexPath,
          { schemaVersion: 2, sessions },
          assertOwned,
        );
        return sessions;
      }),
    );
    indexRepairs.set(key, rebuild);
    void rebuild
      .finally(() => {
        if (indexRepairs.get(key) === rebuild) indexRepairs.delete(key);
      })
      .catch(() => {});
    return structuredClone(await rebuild);
  }
  async rename(id: string, title: string): Promise<void> {
    const trimmed = title.trim();
    if (!trimmed) throw new Error("Название сессии не может быть пустым.");
    const session = await this.load(id);
    session.title = clipText(trimmed, 120);
    session.titleSource = "user";
    await this.save(session);
  }
  /** Update only the selection under the same lock as checkpoints, preserving history. */
  async setMode(id: string, mode: AgentMode): Promise<void> {
    await this.setExecutionModes(id, { mode });
  }
  async setExecutionModes(
    id: string,
    modes: { mode?: AgentMode; approvalMode?: ApprovalMode },
  ): Promise<void> {
    await this.setPreferences(id, modes);
  }
  async setPreferences(
    id: string,
    preferences: Partial<
      Pick<
        Session,
        | "mode"
        | "approvalMode"
        | "providerId"
        | "profileId"
        | "model"
        | "reasoningEfforts"
      >
    >,
  ): Promise<void> {
    await this.list();
    await withLock(this.indexPath, async (assertOwned) => {
      const session = await this.load(id);
      const changedModel =
        (preferences.providerId !== undefined &&
          preferences.providerId !== session.providerId) ||
        (preferences.model !== undefined &&
          preferences.model !== session.model) ||
        (preferences.profileId !== undefined &&
          preferences.profileId !== session.profileId);
      if (changedModel) {
        session.contextSnapshot = undefined;
      }
      const { projectPath: _projectPath, ...fields } = session;
      const persisted = persistedSessionSchema.parse({
        ...fields,
        schemaVersion: 3,
        ...preferences,
      });
      const index = indexSchema.parse(await readJson(this.indexPath));
      await atomicJson(this.file(id), persisted, assertOwned);
      index.sessions = index.sessions.map((entry) =>
        entry.id === id
          ? toSummary(
              withSessionCompatibility({
                ...persisted,
                projectPath: session.projectPath,
              }),
            )
          : entry,
      );
      await atomicJson(this.indexPath, index, assertOwned);
    });
  }
  async delete(id: string): Promise<void> {
    await this.list();
    await withLock(this.indexPath, async (assertOwned) => {
      const existing = await this.load(id);
      if (
        Object.values(existing.children ?? {}).some(({ child }) =>
          subagentActive(child.status),
        )
      )
        throw new Error("Сначала остановите активных помощников разговора.");
      await rm(this.file(id));
      let index: z.infer<typeof indexSchema>;
      try {
        index = indexSchema.parse(await readJson(this.indexPath));
      } catch {
        index = { schemaVersion: 2, sessions: [] };
      }
      index.sessions = index.sessions.filter((entry) => entry.id !== id);
      await atomicJson(this.indexPath, index, assertOwned);
    });
    // Session commits must not wait for a live or unconfirmed shell process.
    // The retention sweep retries scratch cleanup if the scope is still busy.
    await ScratchWorkspace.removeSession(this.project.canonicalPath, id).catch(
      () => {},
    );
  }
  async resolve(ref: string): Promise<SessionSummary> {
    const value = ref.trim().toLowerCase();
    if (!value || /[\\/%:]|\.\./.test(value))
      throw new Error("Некорректный ID сессии.");
    const matches = (await this.list()).filter((item) =>
      item.id.toLowerCase().startsWith(value),
    );
    if (matches.length === 0)
      throw new Error(`Сессия «${ref}» не найдена в текущем проекте.`);
    if (matches.length > 1)
      throw new Error(
        `Префикс «${ref}» неоднозначен: ${matches.length} сессий.`,
      );
    const found = matches[0];
    if (!found) throw new Error(`Сессия «${ref}» не найдена.`);
    return found;
  }
  async migrateLegacy(): Promise<void> {
    const marker = join(this.directory, ".legacy-v2-migrated");
    try {
      await stat(marker);
      return;
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
    const oldRoot =
      process.platform === "win32"
        ? join(process.env.APPDATA ?? "", "chiselcode", "sessions")
        : join(
            process.env.XDG_CONFIG_HOME ??
              join(process.env.HOME ?? "", ".config"),
            "chiselcode",
            "sessions",
          );
    for (const sourceRoot of [oldRoot, sessionsRootDir()]) {
      for (const name of await listFiles(sourceRoot)) {
        if (
          !name.endsWith(".json") ||
          !idSchema.safeParse(name.slice(0, -5)).success
        )
          continue;
        const source = join(sourceRoot, name);
        let legacy: Session | undefined;
        try {
          legacy = (await readJson(source)) as Session;
        } catch {
          /* malformed legacy data remains untouched */
        }
        if (
          !legacy ||
          legacy.id !== name.slice(0, -5) ||
          !legacy.projectPath ||
          !Array.isArray(legacy.messages)
        )
          continue;
        if (
          (await canonicalize(legacy.projectPath)) !==
          this.project.canonicalPath
        )
          continue;
        try {
          await stat(this.file(legacy.id));
          continue;
        } catch (error) {
          if (!isMissing(error)) throw error;
        }
        try {
          await this.save({
            ...legacy,
            titleSource: legacy.titleSource ?? "auto",
          });
        } catch {}
      }
    }
    let handle: Awaited<ReturnType<typeof open>>;
    try {
      handle = await open(marker, "wx");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") return;
      throw error;
    }
    try {
      await handle.writeFile("Legacy originals retained.\n");
      await handle.sync();
    } finally {
      await handle.close();
    }
  }
}

export async function projectSessionStore(
  path: string,
): Promise<ProjectSessionStore> {
  return new SessionProjectRegistry().forPath(path);
}
