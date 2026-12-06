<a name="автоматизации-расширений"></a>

# Automation of extensions

[Extension development](README.md) · [Extension management](../extensions.md) · [Permissions](../permissions.md)

The standard package declares `"requires": ["automations"]` in manifest and calls `context.automations?.register(definition)` during `activate`. The same registration form is used for the built-in extension. Contract SDK v1 exports `AutomationDefinition` and `AutomationSchedule`. Packages without this requirement continue to use the previous API.

```ts
context.automations?.register({
  id: "daily-readme",
  schedule: { kind: "interval", firstAt: "2026-11-25T09:00:00Z", everyMs: 86_400_000 },
  tool: { name: "read_file", input: { path: "README.md" } },
});
```

For one run, use `schedule: { kind: "once", at: "2026-11-25T09:00:00Z" }`. The time is set in UTC. For an interval, a period from one second to 365 days is allowed. Specify a persistent ID within the extension. To change the time or period, create a new ID. You can register up to 32 activation tasks.

The schedule indicates the standard tool or the tool of this extension. The package tool is addressed as `ext:<extension-id>:<tool-name>`. The example assembly can be checked using [quick start](quickstart.md). When run, ChiselCode applies the project, Plan/Build, and normal permission prompt policies. The nested shell with `background: true` receives the owner of the activation and uses the regular queue of background tasks.

The schedule runs while the workspace is open in OpenTUI. The passive commands `extensions inspect` and `extensions status` show the status of the package. When returning to the project, the overdue one-time task is accepted once, and the interval combines the missed triggers into one for the last due date. The active execution will complete before the same ID accepts a new run.

Manage pause in **Settings → Extensions → expansion card → Automations**. Manual pause is maintained between restarts and shutdown of the extension. When re-enabled, the kernel only accepts registrations from the new activation. The last accepted run and up to 16 previous entries remain in local storage. If the application terminated after committing but before recording the result, the next process marks the startup as aborted after the owner acknowledges completion. For an unknown process state, the schedule remains protected from replays.
