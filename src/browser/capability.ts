/** Browser handlers operate in the private profile outside the repository.
 * A third-party declaration of workspaceAccess:none cannot opt into this. */
const isolated = new WeakSet<object>();
export function browserOperation<T extends object>(tool: T) {
  isolated.add(tool);
  return tool;
}
export function isolatedBrowser(tool: object) {
  return isolated.has(tool);
}

// A fresh core owner object belongs to a single command runtime. Its id and
// signal alone do not confer the right to act during a manual takeover.
const manualCommands = new WeakSet<object>();
export function attestBrowserPanel(owner: object) {
  manualCommands.add(owner);
}
export function fromBrowserPanel(owner?: object) {
  return !!owner && manualCommands.has(owner);
}
