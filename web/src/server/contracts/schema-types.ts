import "server-only";

/**
 * Building blocks of the generated legacy schema metadata (`legacy-schema.ts`).
 * Frozen after GATE-1.
 */

/** A column as reported by SQLite `PRAGMA table_info` on the final legacy schema. */
export interface ColumnSchema {
  readonly name: string;
  /** Declared SQLite type, for example `INTEGER`, `TEXT`, `DECIMAL(15, 2)`; `""` for computed view columns. */
  readonly type: string;
  readonly notNull: boolean;
  /** The `DEFAULT` clause as SQL text, for example `"(datetime('now', 'localtime'))"`; `null` if none. */
  readonly defaultSql: string | null;
  readonly primaryKey: boolean;
}

/** When a trigger fires relative to the write. */
export type TriggerTiming = "BEFORE" | "AFTER" | "INSTEAD OF";

/** The write a trigger fires on. */
export type TriggerEvent = "INSERT" | "UPDATE" | "DELETE";

/** One legacy trigger, from `sqlite_master` and reference/db-triggers.md. */
export interface TriggerSchema {
  readonly name: string;
  /** Table (or, for INSTEAD OF, view) the trigger is defined on. */
  readonly table: string;
  readonly timing: TriggerTiming;
  readonly event: TriggerEvent;
  /**
   * 1-based position among the triggers of the same table, timing and event, in SQLite firing
   * order (the most recently created fires first).
   */
  readonly fireOrder: number;
  /** True when the trigger has a `WHEN` clause. */
  readonly hasWhen: boolean;
  /** True when the trigger can `RAISE(ABORT, …)`. */
  readonly raises: boolean;
}
