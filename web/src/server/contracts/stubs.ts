import "server-only";

import {
  NOT_IMPLEMENTED_STATUS,
  notImplementedMessage,
  type WorkPackageId,
} from "@/lib/not-implemented";

import type { ApiMethod, ApiRouteHandlers, RouteHandler } from "./api";
import { NotImplementedError } from "./errors";
import type { AnyTriggerHook, TriggerHook } from "./hooks";
import { VIEW_SCHEMA, type TableName, type ViewName } from "./legacy-schema";
import type { ReadModel } from "./read-model";
import type { LegacyModel, WriteTarget } from "./repository";
import type { TriggerEvent, TriggerTiming } from "./schema-types";

/**
 * Stub factories used by the files `scripts/create-stubs.ts` generated (P1-02): the minimal
 * implementation that keeps typecheck, lint, tests and `next build` green until each owner WP
 * replaces its stub. Nothing outside generated stubs should import this module.
 */

/**
 * A read model whose `query` rejects with {@link NotImplementedError}. `columns` are the legacy
 * columns from `VIEW_SCHEMA`.
 */
export function stubReadModel<Row extends object>(
  name: ViewName,
  wp: WorkPackageId,
): ReadModel<Row> {
  return {
    name,
    columns: VIEW_SCHEMA[name].map((c) => c.name),
    query: () => Promise.reject(new NotImplementedError(wp, `read model ${name}`)),
    stub: true,
  };
}

/** A hook marked `stub: true` (skipped by the hook runner) whose `run` rejects. */
export function stubHook<T extends WriteTarget, E extends TriggerEvent>(
  meta: { name: string; table: T; timing: TriggerTiming; event: E },
  wp: WorkPackageId,
): TriggerHook<T, E> {
  return {
    ...meta,
    run: () => Promise.reject(new NotImplementedError(wp, `hook ${meta.name}`)),
    stub: true,
  };
}

/** True for hooks created by {@link stubHook}. */
export function isStubHook(hook: AnyTriggerHook): boolean {
  return hook.stub === true;
}

/**
 * A placeholder for a Mongoose model. Any property access throws {@link NotImplementedError}, so
 * importing the registry is safe but using a stubbed model fails loudly.
 */
export function stubModel<T extends TableName>(table: T, wp: WorkPackageId): LegacyModel<T> {
  const target = { __stubModel: table };
  return new Proxy(target, {
    get(obj, prop) {
      // Allow inspection (await, util.inspect, test printers) without throwing.
      if (typeof prop === "symbol" || prop === "then" || prop === "__stubModel") {
        return prop === "__stubModel" ? obj.__stubModel : undefined;
      }
      throw new NotImplementedError(wp, `model ${table}`);
    },
  }) as unknown as LegacyModel<T>;
}

/**
 * Route handlers for a stubbed API route file: each listed method and `OPTIONS` answer
 * `501 {"error_message": "Not implemented (WP <ID>)"}`.
 */
export function stubApiRoute<M extends ApiMethod>(
  wp: WorkPackageId,
  methods: readonly M[],
): ApiRouteHandlers<M> {
  const handler: RouteHandler = () =>
    Promise.resolve(
      Response.json(
        { error_message: notImplementedMessage(wp) },
        { status: NOT_IMPLEMENTED_STATUS },
      ),
    );
  const handlers: Record<string, RouteHandler> = { OPTIONS: handler };
  for (const method of methods) {
    handlers[method] = handler;
  }
  return handlers as ApiRouteHandlers<M>;
}
