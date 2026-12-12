import type { Json, PackageExchange } from "../extension-sdk/index.js";
import { cancelled } from "../runtime/errors.js";
import type { ExtensionActivation } from "./activation.js";
import type { ChiselExtension } from "./contracts.js";
import {
  compatibleRange,
  type ExtensionManifest,
} from "./external/manifest.js";
import { abortable, activationError, frozenClone } from "./lifecycle.js";

type Handler = Parameters<PackageExchange["expose"]>[1];
type Publication = {
  owner: ExtensionActivation;
  version: string;
  handlers: Map<string, Handler>;
};

/** Linked definitions retain composition order. Package ties follow the ASCII id. */
export function packagePlan(definitions: readonly ChiselExtension[]) {
  const packages = new Map(
    definitions.filter((d) => d.packageDependencies).map((d) => [d.id, d]),
  );
  const ordered = definitions.filter((d) => !packages.has(d.id));
  const visited = new Set<string>();
  const path: string[] = [];
  const cycles = new Map<string, string>();
  const visit = (id: string) => {
    const definition = packages.get(id);
    if (!definition || visited.has(id)) return;
    if (path.includes(id)) {
      const members = path.slice(path.indexOf(id));
      for (const member of members)
        cycles.set(member, [...members, id].join(" → "));
      return;
    }
    path.push(id);
    for (const dependency of definition.packageDependencies!().slice().sort())
      visit(dependency);
    path.pop();
    visited.add(id);
    ordered.push(definition);
  };
  for (const id of [...packages.keys()].sort()) visit(id);
  return { ordered, cycles };
}

export function consumers(definitions: readonly ChiselExtension[], id: string) {
  const affected = new Set([id]);
  const { ordered } = packagePlan(definitions);
  let count: number;
  do {
    count = affected.size;
    for (const definition of ordered)
      if (definition.packageDependencies?.().some((dep) => affected.has(dep)))
        affected.add(definition.id);
  } while (affected.size !== count);
  return ordered.filter((d) => d.id !== id && affected.has(d.id));
}

function issue(message: string): never {
  throw activationError("Invalid extension dependency.", message);
}

function packet(value: Json): Json {
  const text = JSON.stringify(value);
  if (!text || Buffer.byteLength(text) > 65536)
    throw new Error("Сервис принимает до 64 КиБ JSON.");
  return frozenClone(JSON.parse(text));
}

/** The workspace owns endpoints. Clients never receive a registry or another owner's objects. */
export class WorkspacePackages {
  private readonly publications = new Map<string, Publication>();
  bind(
    owner: ExtensionActivation,
    manifest: ExtensionManifest,
    cycle?: string,
  ) {
    const { id, version, dependencies = {}, exports: names = [] } = manifest;
    if (cycle) issue(`Цикл зависимостей: ${cycle}.`);
    const imports = new Map<string, Publication>();
    for (const [provider, range] of Object.entries(dependencies)) {
      const target = this.publications.get(provider);
      if (!target?.owner.available)
        issue(`Не активирована зависимость ${provider} (${range}).`);
      if (!compatibleRange(range, target.version))
        issue(
          `Зависимость ${provider}: нужна версия ${range}, активна ${target.version}.`,
        );
      imports.set(provider, target);
    }
    const handlers = new Map<string, Handler>();
    let open = true;
    const exchange: PackageExchange = Object.freeze({
      expose(name: string, handler: Handler) {
        cancelled(owner.signal);
        if (
          !open ||
          !names.includes(name) ||
          handlers.has(name) ||
          typeof handler !== "function"
        )
          issue(
            "Сервис должен быть объявлен в exports и зарегистрирован один раз при активации.",
          );
        handlers.set(name, handler);
      },
      async call(
        provider: string,
        name: string,
        input: Json,
        operation?: AbortSignal,
      ) {
        cancelled(owner.signal);
        const target = imports.get(provider);
        const handler = target?.handlers.get(name);
        if (!target?.owner.available || !handler)
          issue(
            "Нет доступного экспортированного сервиса у объявленной зависимости.",
          );
        const signal = AbortSignal.any([
          owner.signal,
          target.owner.signal,
          AbortSignal.timeout(2000),
          ...(operation ? [operation] : []),
        ]);
        const data = packet(input);
        return abortable(
          () =>
            target.owner.run(async () => {
              cancelled(signal);
              const result = await handler(
                data,
                Object.freeze({ caller: id, signal }),
              );
              cancelled(signal);
              return packet(result);
            }),
          signal,
        );
      },
    });
    const publication = { owner, version, handlers };
    this.publications.set(id, publication);
    return {
      exchange,
      finish() {
        open = false;
        for (const name of names)
          if (!handlers.has(name))
            issue(`Не зарегистрирован сервис ${name} из exports.`);
      },
      dispose: () => {
        open = false;
        handlers.clear();
        if (this.publications.get(id) === publication)
          this.publications.delete(id);
      },
    };
  }
}
