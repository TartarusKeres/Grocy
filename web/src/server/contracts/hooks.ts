import "server-only";

import type { Repository, TargetRow, WriteTarget } from "./repository";
import type { RequestContext } from "./request-context";
import type { TriggerEvent, TriggerTiming } from "./schema-types";

/**
 * Hook contract (frozen after GATE-1, ADR-004).
 *
 * One hook per legacy SQL trigger: `src/server/hooks/<table>/<trigger>.ts` exports
 * `export const <trigger>: TriggerHook<"<table>", "<EVENT>"> = { … }`, with the original trigger SQL
 * in the file header. The registry (`@/server/hooks`) lists all hooks in SQLite firing order; the
 * repository (P1-04) runs them. Parity: `expectTriggerParity` (P1-12).
 */

/** What a hook receives besides the rows. */
export interface HookContext extends RequestContext {
  /**
   * Write and read through this handle only: it joins the running transaction and fires nested
   * hooks (with `recursive_triggers = OFF` semantics).
   */
  readonly repository: Repository;
  /** Names of the hooks currently executing, outermost first (the last entry is this hook). */
  readonly hookStack: readonly string[];
}

/** SQLite `NEW`: absent for DELETE. */
export type HookNewRow<E extends TriggerEvent, Row> = E extends "DELETE" ? undefined : Row;

/** SQLite `OLD`: absent for INSERT. */
export type HookOldRow<E extends TriggerEvent, Row> = E extends "INSERT" ? undefined : Row;

/**
 * A TypeScript port of one legacy trigger.
 *
 * Rows are complete legacy rows (defaults applied). In BEFORE INSERT hooks do not rely on
 * `NEW.id` unless the caller gave one (SQLite leaves it undefined there too).
 * Hooks cannot change `NEW` (SQLite cannot either): they write other rows, or the same row with
 * an explicit update, through `ctx.repository`.
 */
export interface TriggerHook<
  T extends WriteTarget = WriteTarget,
  E extends TriggerEvent = TriggerEvent,
> {
  /** The legacy trigger name, for example `"cascade_product_removal"`. */
  readonly name: string;
  /** The table (or INSTEAD OF view) the trigger is defined on. */
  readonly table: T;
  readonly timing: TriggerTiming;
  readonly event: E;
  /** The trigger's `WHEN` clause; the hook runs only when it returns true. */
  when?(
    ctx: HookContext,
    NEW: HookNewRow<E, TargetRow<T>>,
    OLD: HookOldRow<E, TargetRow<T>>,
  ): boolean | Promise<boolean>;
  /**
   * The trigger body. `RAISE(ABORT, 'msg')` becomes `throw new ConstraintError('msg')` with the
   * identical message.
   */
  run(
    ctx: HookContext,
    NEW: HookNewRow<E, TargetRow<T>>,
    OLD: HookOldRow<E, TargetRow<T>>,
  ): Promise<void>;
  /**
   * Set only by P1-02 stubs. The hook runner skips stub hooks (logging each once at debug
   * level) so that writes work before every hook is ported; the owning WP's trigger-parity tests
   * catch the missing behaviour.
   */
  readonly stub?: true;
}

/** Any hook, for registries and the hook runner. */
export type AnyTriggerHook = TriggerHook<WriteTarget, TriggerEvent>;
