<a name="первый-пакет"></a>

# First package

[Extension development](README.md) · [Format](package.md) · [Tools and commands](tools-commands.md)

Create a separate TypeScript project. Download [archive CLI and SDK 0.6.59](https://github.com/TheAsrada/ChiselCode/releases/download/v0.6.59/chiselcode-0.6.59.tgz) to its catalog or select `chiselcode-<версия>.tgz` on the [release page of your CLI](https://github.com/TheAsrada/ChiselCode/releases). Install the downloaded file as a development dependency, replacing `VERSION` with the release number.

```bash
npm install --save-dev "./chiselcode-VERSION.tgz"
```

The minimum version of CLI for the basic download of the package and SDK is **0.6.25**. Theme types `ThemeContribution` and `ThemeToken` are available with **0.6.26**. Use the archive of the target version CLI so that the examples are compiled with its types and capabilities.

Add `index.ts`.

```ts
import type { ExtensionFactory } from "chiselcode/extension-sdk";

const factory: ExtensionFactory = ({sdk, manifest}) => ({
  id: manifest.id,
  version: manifest.version,
  apiVersion: 1,
  entry: manifest.entry,
  activate(ctx) {
    ctx.tools.register(sdk.defineTool<{path: string}>({
      name: "read_text",
      description: "Прочитать текст проекта",
      effect: "read",
      inputSchema: {
        type: "object", properties: {path: {type: "string", minLength: 1}},
        required: ["path"], additionalProperties: false
      },
      prepare(invocation, input) { return invocation.plan.readText(input.path); },
      execute(invocation) { return invocation.effects.run(); }
    }));
  }
});
export default factory;
```

Collect `bun build index.ts --target bun --outfile index.mjs`. Type-only import disappears. All third-party runtime dependencies should be included in the bundle; runtime does not run npm install and does not resolve dependencies through the user's project.

Create manifest using [package format](package.md). Place only the finished `.mjs`, manifest and assets in a separate folder. In a package manager build, run `chisel extensions inspect ./package --json`, then `chisel extensions install ./package --json`. The default setting is disabled and does not show trust. For installed location from the result, execute [exact trust](../extensions.md#verification-and-trust), then restart the application. The old workflow 0.6.25/0.6.26 with a manually prepared folder inside Home/extensions continues to work; installer does not take ownership of it.

Npm tarball ChiselCode is needed for the application and SDK declarations. This is **not ZIP extension** and not extension install argument. [Packaging ZIP and version control](package-management.md).

Full standalone example: [examples/extensions/project-notes](../../examples/extensions/project-notes/index.ts) and its [manifest](../../examples/extensions/project-notes/chisel-extension.json). The example contains read, planned write, useful command, side-query, context, chat three UI slots with paginated details and [read automation](automations.md). It is not included in defaultExtensions or installers. For authoring, use types from the packed distribution rather than importing `../../src`.

Factory is executed once for an approved identity/digest in a process; `activate` - for every canonical workspace. Store workspace state inside `activate`, not in the global factory variable.
