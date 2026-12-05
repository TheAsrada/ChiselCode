import { createHash, randomUUID } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SLASH_COMMANDS } from "../commands/slash.js";
import { isInstalledBinary } from "../commands/update.js";
import { globalConfigPath } from "../config/load.js";
import {
  bundledSkillsDir,
  chiselHomeDir,
  skillsRootDir,
  userSkillsDir,
} from "../paths/home.js";
import { clipText } from "../utils/text.js";
import {
  invocationFlag,
  SkillFrontmatterError,
  skillString,
  splitFrontmatter,
} from "./frontmatter.js";

/**
 * Скиллы в духе Claude Code и открытого стандарта Agent Skills
 * (agentskills.io): папка с обязательным `SKILL.md` (YAML-frontmatter
 * с `name`/`description` + markdown-инструкции) и необязательными
 * `scripts/`, `references/`, `assets/`.
 *
 * Прогрессивное раскрытие: в системный промпт попадает только каталог
 * с ограничением по размеру. Агент ищет остальные записи через
 * search_skills и читает инструкции через load_skill.
 * Вручную скилл вызывается как /имя.
 *
 * Живые источники: ChiselCode Home/skills/bundled и /skills/user.
 * Старые project/personal/global каталоги используются только для
 * недеструктивной миграции в /skills/user.
 *
 * Встроенные slash-команды (`/settings`…) перекрыть нельзя.
 */

export type SkillSource = "user" | "bundled";

export interface Skill {
  /** Без слэша: `code-review` для `/code-review`. Совпадает с папкой. */
  name: string;
  /** Когда вызывать: триггер для агента и строка в /skills и подсказках. */
  description: string;
  /** Тело SKILL.md после frontmatter — инструкции для агента. */
  instructions: string;
  /** Предодобренные инструменты скилла (experimental, из frontmatter). */
  allowedTools?: string[];
  /**
   * Можно ли вызывать как /имя. `user-invocable: false` прячет скилл из
   * slash-команд, но не из каталога для агента.
   */
  userInvocable?: boolean;
  /** Ручной вызов разрешён, но автоматическая загрузка моделью запрещена. */
  disableModelInvocation?: boolean;
  source: SkillSource;
  /** Папка скилла: там же scripts/, references/, assets/. */
  dir: string;
}

export interface SkillLocations {
  /** Test/portable override; the application uses chiselHomeDir(). */
  homeDir?: string;
  /** Source files shipped with the app, copied into home/skills/bundled. */
  bundledSourceDir?: string;
  /** Override legacy sources for isolated migration tests. */
  legacyDirs?: string[];
  onDiagnostic?: (message: string) => void;
}

/** Имя скилла по спеке: латиница/цифры/дефис, без висячих и двойных дефисов. */
const SKILL_NAME_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
const MAX_SKILL_FILE_BYTES = 64 * 1024;
const SKILL_FILENAME = "SKILL.md";
const BUNDLED_SKILL_FILES = {
  "skill-creator": [SKILL_FILENAME],
  "code-review": [SKILL_FILENAME],
  "extension-creator": ["references/package-layout.md", SKILL_FILENAME],
};
export const RESERVED_BUNDLED_SKILL_NAMES = new Set(
  Object.keys(BUNDLED_SKILL_FILES),
);

const BUILT_IN_NAMES = new Set(SLASH_COMMANDS.map((c) => c.name.slice(1)));
export function isReservedSkillName(name: string): boolean {
  return RESERVED_BUNDLED_SKILL_NAMES.has(name) || BUILT_IN_NAMES.has(name);
}

function bundledSourceDir(): string {
  if (isInstalledBinary()) {
    const executableDir = dirname(process.execPath);
    const adjacent = join(executableDir, "skills", "bundled");
    if (process.platform === "linux" && executableDir === "/usr/bin") {
      const system = "/usr/share/chiselcode/skills/bundled";
      if (existsSync(system)) return system;
    }
    return adjacent;
  }
  try {
    const here = dirname(fileURLToPath(import.meta.url));
    // Bundled JS lives in package/dist; source modules live in src/skills.
    const packaged = join(here, "..", "skills", "bundled");
    return existsSync(packaged)
      ? packaged
      : join(here, "..", "..", "skills", "bundled");
  } catch {
    return "";
  }
}

export function loadSkills(
  cwd: string | undefined,
  overrides: SkillLocations = {},
): Skill[] {
  const home = overrides.homeDir ?? chiselHomeDir();
  const root = overrides.homeDir ? join(home, "skills") : skillsRootDir();
  const bundled = overrides.homeDir
    ? join(root, "bundled")
    : bundledSkillsDir();
  const user = overrides.homeDir ? join(root, "user") : userSkillsDir();
  const diagnostic = overrides.onDiagnostic ?? reportSkillDiagnostic;
  ensureSkillDirs(home, root, bundled, user);
  installBundledSkills(
    overrides.bundledSourceDir ?? bundledSourceDir(),
    bundled,
    diagnostic,
  );
  if (cwd)
    migrateLegacySkills(cwd, user, root, overrides.legacyDirs, diagnostic);
  const found = new Map<string, Skill>();
  for (const { dir, source } of [
    { dir: user, source: "user" },
    { dir: bundled, source: "bundled" },
  ] as const) {
    if (!dir) continue;
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      continue;
    }
    for (const entry of entries.sort()) {
      const name = entry.toLowerCase();
      if (
        !SKILL_NAME_RE.test(name) ||
        BUILT_IN_NAMES.has(name) ||
        found.has(name)
      )
        continue;
      const skillDir = join(dir, entry);
      let isDirectory = false;
      try {
        const info = lstatSync(skillDir);
        isDirectory = info.isDirectory() && !info.isSymbolicLink();
      } catch {
        continue;
      }
      if (!isDirectory) continue;
      if (source === "user" && RESERVED_BUNDLED_SKILL_NAMES.has(name)) {
        diagnostic(
          `Пользовательский скилл «${name}» игнорируется: имя зарезервировано встроенным скиллом.`,
        );
        continue;
      }
      let text: string;
      try {
        const info = lstatSync(join(skillDir, SKILL_FILENAME));
        if (!info.isFile() || info.size > MAX_SKILL_FILE_BYTES) continue;
        text = readFileSync(join(skillDir, SKILL_FILENAME), "utf8");
      } catch {
        continue;
      }
      if (Buffer.byteLength(text, "utf8") > MAX_SKILL_FILE_BYTES) continue;
      const parsed = parseSkillFile(name, text, (error) =>
        diagnostic(
          `Навык «${name}» из ${join(skillDir, SKILL_FILENAME)} пропущен. ${error}`,
        ),
      );
      if (parsed) found.set(name, { ...parsed, source, dir: skillDir });
    }
  }
  return [...found.values()];
}

const reportedDiagnostics = new Set<string>();
function reportSkillDiagnostic(message: string): void {
  if (reportedDiagnostics.has(message)) return;
  reportedDiagnostics.add(message);
  process.stderr.write(`ChiselCode: ${message}\n`);
}

function ensureSkillDirs(...paths: string[]): void {
  for (const path of paths) {
    mkdirSync(path, { recursive: true });
    const info = lstatSync(path);
    if (!info.isDirectory() || info.isSymbolicLink())
      throw new Error(`Unsafe ChiselCode skills directory: ${path}`);
  }
}

function installBundledSkills(
  source: string,
  destination: string,
  diagnostic: (message: string) => void,
): void {
  if (source === destination) return;
  if (!existsSync(source)) return;
  for (const [name, files] of Object.entries(BUNDLED_SKILL_FILES)) {
    const fromDir = join(source, name);
    const toDir = join(destination, name);
    for (const path of files) {
      try {
        const from = join(fromDir, path);
        if (
          !lstatSync(fromDir, { throwIfNoEntry: false })?.isDirectory() ||
          !lstatSync(dirname(from), { throwIfNoEntry: false })?.isDirectory()
        )
          continue;
        const info = lstatSync(from, { throwIfNoEntry: false });
        if (!info?.isFile() || info.size > MAX_SKILL_FILE_BYTES) continue;
        const to = join(toDir, path);
        ensureSkillDirs(toDir, dirname(to));
        const text = readFileSync(from, "utf8");
        const existing = lstatSync(to, { throwIfNoEntry: false });
        if (existing) {
          if (!existing.isFile())
            throw new Error(`Unsafe bundled skill file: ${to}`);
          if (readFileSync(to, "utf8") === text) continue;
        }
        const temporary = join(dirname(to), `.SKILL-${randomUUID()}.tmp`);
        writeFileSync(temporary, text, { flag: "wx" });
        try {
          renameSync(temporary, to);
        } finally {
          rmSync(temporary, { force: true });
        }
      } catch (error) {
        diagnostic(
          `Не удалось обновить файл «${name}/${path}»: ${String(error)}`,
        );
      }
    }
  }
}

/** Copy legacy user skills once into the central user directory; originals stay put. */
function migrateLegacySkills(
  cwd: string,
  destination: string,
  legacyPersonalRoot: string,
  overrideDirs: string[] | undefined,
  diagnostic: (message: string) => void,
): void {
  const sources = overrideDirs ?? [
    join(cwd, ".chisel", "skills"),
    join(cwd, ".agents", "skills"),
    legacyPersonalRoot,
    join(dirname(globalConfigPath()), "skills"),
    join(dirname(process.execPath), "skills"),
  ];
  for (const source of new Set(sources)) {
    const markerDir = join(dirname(destination), ".migrations");
    const sourceKey = resolve(source);
    const marker = join(
      markerDir,
      createHash("sha256")
        .update(
          process.platform === "win32" ? sourceKey.toLowerCase() : sourceKey,
        )
        .digest("hex"),
    );
    if (pathExistsNoFollowSync(marker)) continue;
    let entries: string[];
    try {
      const info = lstatSync(source);
      if (!info.isDirectory() || info.isSymbolicLink()) continue;
      entries = readdirSync(source);
    } catch {
      continue;
    }
    let sawCandidate = false;
    let complete = true;
    for (const entry of entries) {
      const name = entry.toLowerCase();
      if (!SKILL_NAME_RE.test(name) || entry === "user" || entry === "bundled")
        continue;
      sawCandidate = true;
      const from = join(source, entry);
      const to = join(destination, name);
      if (BUILT_IN_NAMES.has(name)) {
        complete = false;
        diagnostic(
          `Старый скилл «${name}» из ${source} не перенесён: имя занято встроенной командой.`,
        );
        continue;
      }
      if (RESERVED_BUNDLED_SKILL_NAMES.has(name)) {
        if (
          source !== legacyPersonalRoot &&
          source !== join(dirname(process.execPath), "skills")
        ) {
          complete = false;
          diagnostic(
            `Старый скилл «${name}» из ${source} не перенесён: имя зарезервировано встроенным скиллом.`,
          );
        }
        continue;
      }
      if (pathExistsNoFollowSync(to)) {
        try {
          if (
            readFileSync(join(from, SKILL_FILENAME), "utf8") ===
            readFileSync(join(to, SKILL_FILENAME), "utf8")
          )
            continue;
        } catch {
          /* Keep the conflict diagnostic below. */
        }
        complete = false;
        diagnostic(
          `Старый скилл «${name}» из ${source} оставлен на месте: ${to} уже существует.`,
        );
        continue;
      }
      try {
        assertRegularSkillTree(from);
        const instructions = join(from, SKILL_FILENAME);
        if (
          lstatSync(instructions).size > MAX_SKILL_FILE_BYTES ||
          !parseSkillFile(name, readFileSync(instructions, "utf8"))
        ) {
          complete = false;
          diagnostic(
            `Старый скилл «${name}» из ${source} не перенесён: некорректный SKILL.md.`,
          );
          continue;
        }
        const temporary = join(destination, `.migration-${randomUUID()}`);
        try {
          copySkillTree(from, temporary);
          if (!pathExistsNoFollowSync(to)) renameSync(temporary, to);
        } finally {
          if (existsSync(temporary))
            rmSync(temporary, { recursive: true, force: true });
        }
      } catch (error) {
        complete = false;
        diagnostic(
          `Не удалось перенести скилл «${name}» из ${source}: ${String(error)}. Исходные файлы сохранены.`,
        );
      }
    }
    if (complete && sawCandidate) {
      ensureSkillDirs(markerDir);
      try {
        writeFileSync(marker, `${source}\n`, { flag: "wx" });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      }
    }
  }
}

function assertRegularSkillTree(path: string): void {
  const info = lstatSync(path);
  if (info.isSymbolicLink() || (!info.isDirectory() && !info.isFile()))
    throw new Error(`Unsupported link or file: ${path}`);
  if (info.isDirectory())
    for (const entry of readdirSync(path))
      assertRegularSkillTree(join(path, entry));
}

function copySkillTree(source: string, destination: string): void {
  if (lstatSync(source).isDirectory()) {
    mkdirSync(destination);
    for (const entry of readdirSync(source))
      copySkillTree(join(source, entry), join(destination, entry));
  } else copyFileSync(source, destination);
}

function pathExistsNoFollowSync(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

export interface ParsedSkill {
  name: string;
  description: string;
  instructions: string;
  allowedTools?: string[];
  userInvocable?: boolean;
  disableModelInvocation?: boolean;
}

/** Imported folder names are selectors; frontmatter defines the managed name. */
export function parseImportedSkill(
  fallbackName: string,
  text: string,
  onDiagnostic?: SkillLocations["onDiagnostic"],
): ParsedSkill | undefined {
  return parseSkill(fallbackName, text, true, onDiagnostic);
}

/** Скиллы, доступные как /команды (без `user-invocable: false`). */
export function invocableSkills<T extends { userInvocable?: boolean }>(
  skills: readonly T[],
): T[] {
  return skills.filter((skill) => skill.userInvocable !== false);
}

/** Скиллы, доступные модели через каталог и load_skill. */
export function modelInvocableSkills(skills: readonly Skill[]): Skill[] {
  return skills.filter((skill) => skill.disableModelInvocation !== true);
}

/**
 * Разбирает SKILL.md: YAML-frontmatter (`---`…`---`) + markdown-тело.
 * Мягкий режим: без frontmatter имя берётся из папки, описание — из первой
 * непустой строки тела. Пустые/битые скиллы отсекаются (undefined).
 */
export function parseSkillFile(
  dirName: string,
  text: string,
  onDiagnostic?: SkillLocations["onDiagnostic"],
): ParsedSkill | undefined {
  return parseSkill(dirName, text, false, onDiagnostic);
}

function parseSkill(
  dirName: string,
  text: string,
  imported: boolean,
  onDiagnostic?: SkillLocations["onDiagnostic"],
): ParsedSkill | undefined {
  try {
    const { data, body } = splitFrontmatter(text);
    const frontName = skillString(data, "name").toLowerCase();
    const frontDescription = skillString(data, "description");
    const userInvocable = invocationFlag(data, "user-invocable");
    const disableModelInvocation = invocationFlag(
      data,
      "disable-model-invocation",
    );
    const allowedTools = skillString(data, "allowed-tools")
      .split(/\s+/)
      .filter(Boolean);
    const fallbackName = dirName.trim().toLowerCase();
    if (imported && (!frontName || !frontDescription)) return;
    if (!imported && frontName && frontName !== fallbackName) return;
    const name = frontName || fallbackName;
    const instructions = body.trim();
    if (!SKILL_NAME_RE.test(name) || !instructions) return;
    const description =
      frontDescription || instructions.split("\n", 1)[0]?.trim() || "";
    return {
      name,
      description:
        description.length > 1024
          ? `${clipText(description, 1023)}…`
          : description,
      instructions,
      ...(allowedTools.length ? { allowedTools } : {}),
      ...(userInvocable === false ? { userInvocable } : {}),
      ...(disableModelInvocation === undefined
        ? {}
        : { disableModelInvocation }),
    };
  } catch (error) {
    if (!(error instanceof SkillFrontmatterError)) throw error;
    onDiagnostic?.(error.message);
    return;
  }
}

/**
 * Подставляет аргументы в инструкции. `$ARGUMENTS` заменяется как есть;
 * если плейсхолдера нет, аргументы дописываются с новой строки.
 */
export function expandSkill(
  skill: { instructions: string },
  args: string,
): string {
  const trimmed = args.trim();
  if (skill.instructions.includes("$ARGUMENTS"))
    return skill.instructions.split("$ARGUMENTS").join(trimmed);
  if (!trimmed) return skill.instructions;
  return `${skill.instructions}\n\n${trimmed}`;
}

/** Маркер начала блока задействованных скиллов в запросе к агенту. */
export const ACTIVE_SKILLS_HEADER = "◈ Активные скиллы:";
/** Маркер конца блока: всё между ним и шапкой — инструкции, не задача. */
export const ACTIVE_SKILLS_FOOTER = "◈ Конец скиллов.";

/**
 * Прикладывает инструкции задействованных скиллов к запросу. Пустой список —
 * запрос как есть. Маркированный блок нужен, чтобы журнал при /resume мог
 * скрыть инструкции и показать только саму задачу.
 */
export function buildActiveSkillsPrompt(
  active: Skill[],
  prompt: string,
): string {
  if (active.length === 0) return prompt;
  const names = active.map((skill) => `/${skill.name}`).join(", ");
  const bodies = active
    .map((skill) => expandSkill(skill, ""))
    .join("\n\n---\n\n");
  return `${ACTIVE_SKILLS_HEADER} ${names}\n${bodies}\n${ACTIVE_SKILLS_FOOTER}\n\n${prompt}`;
}

/** Вырезает блок задействованных скиллов, оставляя саму задачу (для вида). */
export function stripActiveSkillsBlock(text: string): string {
  const lines = text.split("\n");
  const start = lines.findIndex((line) =>
    line.startsWith(ACTIVE_SKILLS_HEADER),
  );
  const end = lines.findIndex((line) => line.startsWith(ACTIVE_SKILLS_FOOTER));
  if (start === -1 || end === -1 || end < start) return text;
  return lines
    .slice(end + 1)
    .join("\n")
    .replace(/^\n+/, "");
}
