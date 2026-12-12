# Первый пакет

[Разработка расширений](README.md) · [Формат](package.md) · [Tools и commands](tools-commands.md)

В текущих исходниках команда `chisel extensions init ./demo --id author.demo` создаёт готовый пример на JavaScript с типами из SDK. Добавьте `--minimal` для пустой фабрики. [Сборка ZIP, режим разработки и обновление](platform.md). Для самостоятельного проекта на TypeScript следуйте шагам ниже.

Создайте отдельный TypeScript-проект. Скачайте в его каталог [архив CLI и SDK 0.6.59](https://github.com/TheAsrada/ChiselCode/releases/download/v0.6.59/chiselcode-0.6.59.tgz) или выберите `chiselcode-<версия>.tgz` на [странице выпуска вашего CLI](https://github.com/TheAsrada/ChiselCode/releases). Установите скачанный файл как зависимость для разработки, заменив `VERSION` номером выпуска.

```bash
npm install --save-dev "./chiselcode-VERSION.tgz"
```

Минимальная версия CLI для базовой загрузки пакета и SDK — **0.6.25**. Типы тем `ThemeContribution` и `ThemeToken` доступны с **0.6.26**. Используйте архив целевой версии CLI, чтобы примеры компилировались с её типами и возможностями.

Добавьте `index.ts`.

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

Соберите `bun build index.ts --target bun --outfile index.mjs`. Type-only import исчезает. Все сторонние runtime dependencies должны попасть в bundle; runtime не запускает npm install и не разрешает dependencies через проект пользователя.

Создайте manifest по [формату пакета](package.md). Разместите только готовый `.mjs`, manifest и assets в отдельной папке. В сборке с менеджером пакетов выполните `chisel extensions inspect ./package --json`, затем `chisel extensions install ./package --json`. Установка по умолчанию выключена и не выдаёт доверие. Для installed location из результата выполните [exact trust](../extensions.md#проверка-и-доверие), затем перезапустите приложение. Старый workflow 0.6.25/0.6.26 с вручную подготовленной папкой внутри Home/extensions продолжает работать; installer не присваивает себе её ownership.

Npm tarball ChiselCode нужен для приложения и SDK declarations. Это **не ZIP расширения** и не аргумент extension install. [Упаковка ZIP и управление версиями](package-management.md).

Полный самостоятельный пример: [examples/extensions/project-notes](../../examples/extensions/project-notes/index.ts) и его [manifest](../../examples/extensions/project-notes/chisel-extension.json). Пример содержит чтение, planned write, полезную команду, side-query, context, chat три UI slots с paginated details и [автоматизацию чтения](automations.md). Он не входит в defaultExtensions или установщики. Для authoring используйте types из packed distribution, а не импорт `../../src`.

Factory выполняется один раз для approved identity/digest в процессе; `activate` — для каждого canonical workspace. Храните workspace state внутри `activate`, а не в глобальной переменной factory.
