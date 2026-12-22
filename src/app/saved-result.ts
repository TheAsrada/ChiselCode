import { z } from "zod";
import { admitWorkspace } from "../projects/admission.js";
import { pathIdentity } from "../projects/paths.js";
import { RuntimeError } from "../runtime/errors.js";
import { SessionProjectRegistry } from "../sessions/project-store.js";

/** Only the atomically persisted parent receipt is evidence. Do not recover active
 * tasks, open the extension host, follow artifact paths, repair indexes or call tools. */
export async function savedResult(
  root: string,
  parent: string,
  id: string,
  configPath?: string,
) {
  const workspace = await admitWorkspace(root, {
    configPath,
    allowManaged: false,
  });
  const denied = () =>
    new RuntimeError(
      "PERMISSION_DENIED",
      "Запись помощника не найдена в указанном разговоре и проекте.",
    );
  if (!z.uuid().safeParse(parent).success || !z.uuid().safeParse(id).success)
    throw denied();
  const store = await new SessionProjectRegistry().existingForPath(
    pathIdentity(workspace.root),
  );
  if (!store) throw denied();
  const session = await store.load(parent).catch((e) => {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") throw denied();
    throw e;
  });
  const receipt = session.children?.[id];
  const child = receipt?.child;
  if (
    session.subagent ||
    session.backgroundExecution ||
    !child ||
    child.id !== id ||
    child.rootOwnerId !== parent ||
    child.parentSessionId !== parent ||
    pathIdentity(child.parentRoot) !== pathIdentity(workspace.root) ||
    receipt.revision !== child.revision
  )
    throw denied();
  return {
    source: "saved_receipt" as const,
    parentSessionId: parent,
    id,
    revision: receipt.revision,
    status: child.status,
    confirmed:
      child.status === "completed" &&
      child.cleanup.quiescent &&
      !child.cleanup.recoveryRequired &&
      !child.cleanup.incomplete &&
      !child.persistenceError,
    text: child.text,
    textTruncated: child.textTruncated,
    artifact: child.artifact,
    error: child.error,
    cleanup: child.cleanup,
    persistenceError: child.persistenceError,
  };
}
