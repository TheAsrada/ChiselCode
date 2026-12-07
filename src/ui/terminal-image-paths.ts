import { isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

function imagePath(value: string): string | undefined {
  let path = value;
  if (/^file:\/\//i.test(path)) {
    try {
      path = fileURLToPath(path);
    } catch {
      return undefined;
    }
  }
  if (
    (isAbsolute(path) || /^\.\.?[/\\]/.test(path)) &&
    /\.(?:png|jpe?g|webp)$/i.test(path)
  )
    return path;
  return undefined;
}

/** A terminal drop arrives as pasted paths, using the terminal's quoting rules. */
export function pastedImagePaths(text: string): string[] | undefined {
  const paths: string[] = [];
  for (const line of text.trim().split("\n")) {
    const value = line.trim();
    if (!value) continue;
    // Windows Terminal quotes paths with spaces. POSIX terminals may escape
    // individual characters or use single quotes (including '\'' for an apostrophe).
    const tokens = value.matchAll(
      /"([^"]+)"|'((?:[^']|'\\'')+)'|((?:\\\s|[^\s"'])+)/g,
    );
    const parsed: string[] = [];
    let end = 0;
    for (const match of tokens) {
      if (value.slice(end, match.index).trim()) break;
      const path = imagePath(
        match[1] ??
          match[2]?.replace(/'\\''/g, "'") ??
          match[3]?.replace(/\\([^\S\n])/g, "$1") ??
          "",
      );
      if (!path) break;
      end = match.index + match[0].length;
      parsed.push(path);
    }
    if (end === value.length) {
      paths.push(...parsed);
    } else {
      const path = parsed.length ? undefined : imagePath(value);
      if (!path) return undefined;
      paths.push(path);
    }
  }
  return paths.length ? paths : undefined;
}
