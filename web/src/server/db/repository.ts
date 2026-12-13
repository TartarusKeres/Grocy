// Owner WP: P1-04
import "server-only";

import mongoose from "mongoose";
import type { ClientSession, Collection, Db, Filter } from "mongodb";

import {
  ConstraintError,
  INSTEAD_OF_VIEW_NAMES,
  TABLE_SCHEMA,
  VIEW_SCHEMA,
  ValidationError,
  tryGetRequestContext,
  type AnyTriggerHook,
  type HookContext,
  type InsteadOfViewName,
  type Repository,
  type RequestContext,
  type TableName,
  type TriggerEvent,
  type TriggerTiming,
  type WriteTarget,
} from "@/server/contracts";
import { createLogger } from "@/server/log";

import {
  affinityOf,
  applyAffinity,
  coerceValues,
  defaultValue,
  documentToRow,
  rowToDocument,
  rowWithDefaults,
  tableColumns,
  type RawRow,
  type StoredDocument,
} from "./columns";
import { createSystemContext } from "./context";
import { allocateId, recordId } from "./counters";
import {
  mapDriverError,
  notNullConstraintMessage,
  toLegacyError,
  uniqueConstraintMessage,
} from "./errors";
import { toMongoFilter, toMongoSort } from "./filters";
import { isStubModel } from "./model-for";
import { ensureDatabase } from "./startup";
import { afterCommit, currentSession, markWritten, withTransaction } from "./transaction";
import { UNIQUE_CONSTRAINTS } from "./unique-constraints";

/**
 * The single write path (ADR-002 rule 6) with SQLite trigger semantics (ADR-004), implementing
 * the `Repository` contract on the database of the request context (`ctx.database`).
 *
 * Statement semantics, per call:
 * - every write runs in a transaction (joins the running one, else its own), so a failing hook
 *   rolls the statement back and a committed write bumps the DB-changed time once;
 * - UPDATE/DELETE collect the matching ids first (id order), then process each row that still
 *   exists: BEFORE hooks → constraint checks → write → AFTER hooks (`FOR EACH ROW`);
 * - INSERT: column defaults → BEFORE hooks → NOT NULL, CHECK (model validators), UNIQUE → id
 *   allocation (`_counters`) → write → AFTER hooks (`NEW.id` is set from here on);
 * - INSTEAD OF views (`stock_next_use`): only the INSTEAD OF hooks run, once per view row;
 * - hooks run in registry order, `when` first; stub hooks are skipped; a hook never fires while
 *   it is on the hook stack (`recursive_triggers = OFF`), other hooks do;
 * - constraint failures throw `ConstraintError` with the SQLite text; the outermost statement
 *   (not inside a hook) rethrows it with the legacy PDO prefix (`errors.ts`).
 *
 * Value semantics: values get the column's SQLite affinity (`columns.ts`); `''` is stored as
 * `''`. Reads return `''` as `null` (legacy `NULL_EMPTY_STRING`), except through a hook's
 * `ctx.repository`, which returns raw values like SQL inside a trigger sees them (hooks must tell
 * `''` from NULL where the trigger SQL uses `IS NULL` / `IFNULL`). Hook rows `NEW`/`OLD` are raw
 * and frozen.
 */

const logger = createLogger("db.repository");

/** Where hooks come from: `hooksFor` of `@/server/hooks` unless a test injects its own. */
export type HookSource = (
  target: WriteTarget,
  timing: TriggerTiming,
  event: TriggerEvent,
) => readonly AnyTriggerHook[];

/** Options of {@link createRepository}. */
export interface RepositoryOptions {
  /** The hook stack of the hook this handle belongs to (set for `HookContext.repository`). */
  readonly hookStack?: readonly string[];
  /** Return stored values as they are (`''` kept). Default: false, except for hooks. */
  readonly raw?: boolean;
  /** Hook registry override (tests). */
  readonly hooks?: HookSource;
  /** Model registry override for CHECK validation (tests). Stub models are skipped. */
  readonly models?: Partial<Record<TableName, unknown>>;
}

type AnyRow = Record<string, unknown>;
type Changes = AnyRow | ((row: AnyRow) => AnyRow);
type StoredCollection = Collection<StoredDocument>;

let defaultHookSource: Promise<HookSource> | undefined;
function loadDefaultHooks(): Promise<HookSource> {
  defaultHookSource ??= import("@/server/hooks").then((m) => m.hooksFor);
  return defaultHookSource;
}

let defaultModels: Promise<Partial<Record<TableName, unknown>>> | undefined;
function loadDefaultModels(): Promise<Partial<Record<TableName, unknown>>> {
  defaultModels ??= import("./models/index").then((m) => m.models);
  return defaultModels;
}

const loggedStubs = new Set<string>();

function isInsteadOfView(target: string): target is InsteadOfViewName {
  return (INSTEAD_OF_VIEW_NAMES as readonly string[]).includes(target);
}

function assertTable(target: string): asserts target is TableName {
  if (!Object.hasOwn(TABLE_SCHEMA, target)) {
    throw new Error(`Unknown table: ${target}`);
  }
}

function checkId(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "number" || !Number.isInteger(value)) {
    // SQLite: an INTEGER PRIMARY KEY only takes integers.
    throw new ValidationError("datatype mismatch");
  }
  return value;
}

class RepositoryImpl {
  private readonly stack: readonly string[];
  private readonly raw: boolean;

  constructor(
    private readonly ctx: RequestContext,
    private readonly options: RepositoryOptions,
  ) {
    this.stack = options.hookStack ?? [];
    this.raw = options.raw ?? false;
  }

  // ---------------------------------------------------------------------------------------------
  // Reads

  async find(table: TableName, filter?: AnyRow, options?: FindArgs): Promise<RawRow[]> {
    assertTable(table);
    if (options?.limit === 0) return [];
    const coll = await this.collection(table);
    const docs = await coll
      .find(toMongoFilter(table, filter), {
        session: currentSession(),
        sort: toMongoSort(table, options?.sort),
        ...(options?.limit === undefined ? {} : { limit: options.limit }),
        ...(options?.skip ? { skip: options.skip } : {}),
      })
      .toArray();
    return docs.map((d) => documentToRow(table, d, { emptyAsNull: !this.raw }));
  }

  async findOne(table: TableName, filter: AnyRow, options?: Pick<FindArgs, "sort">) {
    const rows = await this.find(table, filter, { sort: options?.sort, limit: 1 });
    return rows[0] ?? null;
  }

  async findById(table: TableName, id: number) {
    return this.findOne(table, { id });
  }

  async count(table: TableName, filter?: AnyRow): Promise<number> {
    assertTable(table);
    const coll = await this.collection(table);
    return coll.countDocuments(toMongoFilter(table, filter), { session: currentSession() });
  }

  // ---------------------------------------------------------------------------------------------
  // Writes

  insert(target: WriteTarget, values: AnyRow): Promise<number | null> {
    return this.statement(async () => {
      if (isInsteadOfView(target)) {
        await this.insteadOfInsert(target, values);
        return null;
      }
      assertTable(target);
      const NEW = rowWithDefaults(target, coerceValues(target, values, "insert"), this.ctx.clock);
      return this.insertRow(target, NEW, "ABORT");
    });
  }

  insertOrReplace(table: TableName, values: AnyRow): Promise<number> {
    return this.statement(async () => {
      assertTable(table);
      const NEW = rowWithDefaults(table, coerceValues(table, values, "insert"), this.ctx.clock);
      return this.insertRow(table, NEW, "REPLACE");
    });
  }

  update(target: WriteTarget, filter: AnyRow, changes: Changes): Promise<number> {
    return this.statement(async () => {
      if (isInsteadOfView(target)) {
        return this.insteadOfUpdate(target, filter, changes);
      }
      assertTable(target);
      const table = target;
      const coll = await this.collection(table);
      const session = currentSession();
      let count = 0;
      for (const id of await this.matchingIds(coll, table, filter, session)) {
        const doc = await coll.findOne({ _id: id }, { session });
        if (!doc) continue; // removed by a hook of an earlier row
        const OLD = documentToRow(table, doc, { emptyAsNull: false });
        const delta =
          typeof changes === "function"
            ? changes(this.raw ? { ...OLD } : documentToRow(table, doc, { emptyAsNull: true }))
            : changes;
        const set = coerceValues(table, delta, "update");
        if ("id" in set) {
          if (set.id !== id) throw new ValidationError("The id of a row cannot change");
          delete set.id;
        }
        const NEW: RawRow = { ...OLD, ...set };
        await this.fire(table, "BEFORE", "UPDATE", NEW, OLD);
        const changed = new Set(Object.keys(set));
        this.checkNotNull(table, NEW, changed);
        await this.checkModel(table, NEW, id, changed);
        await this.assertUnique(coll, table, NEW, id, session);
        if (changed.size > 0) {
          await coll.updateOne({ _id: id }, { $set: set }, { session }).catch((error: unknown) => {
            throw mapDriverError(table, error);
          });
        }
        markWritten(this.ctx.database);
        count++;
        await this.fire(table, "AFTER", "UPDATE", NEW, OLD);
      }
      return count;
    });
  }

  delete(target: WriteTarget, filter: AnyRow): Promise<number> {
    return this.statement(async () => {
      if (isInsteadOfView(target)) {
        return this.insteadOfDelete(target, filter);
      }
      assertTable(target);
      const table = target;
      const coll = await this.collection(table);
      const session = currentSession();
      let count = 0;
      for (const id of await this.matchingIds(coll, table, filter, session)) {
        const doc = await coll.findOne({ _id: id }, { session });
        if (!doc) continue;
        const OLD = documentToRow(table, doc, { emptyAsNull: false });
        await this.fire(table, "BEFORE", "DELETE", undefined, OLD);
        await coll.deleteOne({ _id: id }, { session });
        markWritten(this.ctx.database);
        count++;
        await this.fire(table, "AFTER", "DELETE", undefined, OLD);
      }
      return count;
    });
  }

  // ---------------------------------------------------------------------------------------------
  // Internals

  private async statement<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await withTransaction(fn);
    } catch (error) {
      throw this.stack.length === 0 ? toLegacyError(error) : error;
    }
  }

  private async db(): Promise<Db> {
    return ensureDatabase(this.ctx.database);
  }

  private async collection(table: TableName): Promise<StoredCollection> {
    return (await this.db()).collection(table);
  }

  private async matchingIds(
    coll: StoredCollection,
    table: TableName,
    filter: AnyRow,
    session: ClientSession | undefined,
  ): Promise<number[]> {
    const docs = await coll
      .find(toMongoFilter(table, filter), { session, projection: { _id: 1 }, sort: { _id: 1 } })
      .toArray();
    return docs.map((d) => d._id);
  }

  private async insertRow(table: TableName, NEW: RawRow, mode: "ABORT" | "REPLACE") {
    const db = await this.db();
    const coll: StoredCollection = db.collection(table);
    const session = currentSession();
    await this.fire(table, "BEFORE", "INSERT", NEW, undefined);
    let id = checkId(NEW.id);
    if (mode === "REPLACE") {
      // REPLACE resolves a NOT NULL conflict with the column default when there is one.
      for (const col of tableColumns(table).list) {
        if (col.notNull && !col.primaryKey && NEW[col.name] === null) {
          NEW[col.name] = defaultValue(col, this.ctx.clock) ?? null;
        }
      }
    }
    this.checkNotNull(table, NEW);
    await this.checkModel(table, NEW, id);
    const conflicts = await this.uniqueConflicts(coll, table, NEW, id, undefined, session);
    if (conflicts.length > 0) {
      if (mode === "ABORT") {
        throw new ConstraintError(uniqueConstraintMessage(table, conflicts[0]?.columns ?? []));
      }
      // INSERT OR REPLACE: delete the conflicting rows without firing DELETE hooks.
      const ids = [...new Set(conflicts.flatMap((c) => c.ids))];
      await coll.deleteMany({ _id: { $in: ids } }, { session });
    }
    if (id === undefined) {
      id = await allocateId(db, table, session);
    } else {
      await recordId(db, table, id, session);
    }
    await coll.insertOne(rowToDocument(table, NEW, id), { session }).catch((error: unknown) => {
      throw mapDriverError(table, error);
    });
    markWritten(this.ctx.database);
    await this.fire(table, "AFTER", "INSERT", { ...NEW, id }, undefined);
    return id;
  }

  private checkNotNull(table: TableName, row: RawRow, only?: ReadonlySet<string>): void {
    for (const col of tableColumns(table).list) {
      if (col.primaryKey || !col.notNull || (only && !only.has(col.name))) continue;
      if (row[col.name] === null || row[col.name] === undefined) {
        throw new ConstraintError(notNullConstraintMessage(table, col.name));
      }
    }
  }

  /**
   * CHECK constraints: the validators of the table's Mongoose model (P1-05/P1-06), run on the
   * full row. Cast and `required` errors are ignored (affinity and NOT NULL are checked here with
   * SQLite semantics). On UPDATE only errors on changed columns count.
   */
  private async checkModel(
    table: TableName,
    row: RawRow,
    id: number | undefined,
    only?: ReadonlySet<string>,
  ): Promise<void> {
    const registry = this.options.models ?? (await loadDefaultModels());
    const model = registry[table];
    if (!model || isStubModel(model)) return;
    const Model = model as mongoose.Model<AnyRow>;
    const doc = new Model(rowToDocument(table, row, id ?? 0));
    try {
      await doc.validate();
    } catch (error) {
      if (!(error instanceof mongoose.Error.ValidationError)) throw error;
      const relevant = Object.entries(error.errors).filter(
        ([path, e]) =>
          e.name !== "CastError" &&
          (e as { kind?: string }).kind !== "required" &&
          (!only || only.has(path)),
      );
      const first = relevant[0];
      if (first) {
        throw new ConstraintError(first[1].message);
      }
    }
  }

  private async uniqueConflicts(
    coll: StoredCollection,
    table: TableName,
    row: RawRow,
    id: number | undefined,
    excludeId: number | undefined,
    session: ClientSession | undefined,
  ): Promise<{ columns: readonly string[]; ids: number[] }[]> {
    const conflicts: { columns: readonly string[]; ids: number[] }[] = [];
    if (id !== undefined && excludeId === undefined) {
      const existing = await coll.findOne({ _id: id }, { session, projection: { _id: 1 } });
      if (existing) conflicts.push({ columns: ["id"], ids: [id] });
    }
    for (const columns of UNIQUE_CONSTRAINTS[table]) {
      // SQLite: NULL never conflicts ('' does).
      if (columns.some((c) => row[c] === null || row[c] === undefined)) continue;
      const filter: Filter<StoredDocument> = Object.fromEntries(columns.map((c) => [c, row[c]]));
      if (excludeId !== undefined) filter._id = { $ne: excludeId };
      const docs = await coll.find(filter, { session, projection: { _id: 1 } }).toArray();
      if (docs.length > 0) conflicts.push({ columns, ids: docs.map((d) => d._id) });
    }
    return conflicts;
  }

  private async assertUnique(
    coll: StoredCollection,
    table: TableName,
    row: RawRow,
    id: number,
    session: ClientSession | undefined,
  ): Promise<void> {
    const conflicts = await this.uniqueConflicts(coll, table, row, undefined, id, session);
    const first = conflicts[0];
    if (first) {
      throw new ConstraintError(uniqueConstraintMessage(table, first.columns));
    }
  }

  // INSTEAD OF views ------------------------------------------------------------------------------

  private viewRow(view: InsteadOfViewName, values: AnyRow): RawRow {
    const row: RawRow = {};
    for (const col of VIEW_SCHEMA[view]) {
      row[col.name] = applyAffinity(values[col.name], affinityOf(col.type));
    }
    for (const name of Object.keys(values)) {
      if (!(name in row)) throw new ValidationError(`table ${view} has no column named ${name}`);
    }
    return row;
  }

  private async viewRows(view: InsteadOfViewName, filter: AnyRow): Promise<RawRow[]> {
    const { getReadModel } = await import("@/server/readmodels");
    return (await getReadModel(view).query(this.ctx, { where: filter })) as RawRow[];
  }

  private async insteadOfInsert(view: InsteadOfViewName, values: AnyRow): Promise<void> {
    await this.fire(view, "INSTEAD OF", "INSERT", this.viewRow(view, values), undefined);
  }

  private async insteadOfUpdate(
    view: InsteadOfViewName,
    filter: AnyRow,
    changes: Changes,
  ): Promise<number> {
    const rows = await this.viewRows(view, filter);
    for (const OLD of rows) {
      const delta = typeof changes === "function" ? changes({ ...OLD }) : changes;
      const NEW = { ...OLD, ...this.viewRow(view, { ...OLD, ...delta }) };
      await this.fire(view, "INSTEAD OF", "UPDATE", NEW, OLD);
    }
    return rows.length;
  }

  private async insteadOfDelete(view: InsteadOfViewName, filter: AnyRow): Promise<number> {
    const rows = await this.viewRows(view, filter);
    for (const OLD of rows) {
      await this.fire(view, "INSTEAD OF", "DELETE", undefined, OLD);
    }
    return rows.length;
  }

  // Hooks -----------------------------------------------------------------------------------------

  private async fire(
    target: WriteTarget,
    timing: TriggerTiming,
    event: TriggerEvent,
    NEW: RawRow | undefined,
    OLD: RawRow | undefined,
  ): Promise<void> {
    const source = this.options.hooks ?? (await loadDefaultHooks());
    const hooks = source(target, timing, event);
    if (hooks.length === 0) return;
    const newRow = NEW && Object.freeze({ ...NEW });
    const oldRow = OLD && Object.freeze({ ...OLD });
    for (const hook of hooks) {
      if (hook.stub) {
        if (!loggedStubs.has(hook.name)) {
          loggedStubs.add(hook.name);
          logger.debug({ hook: hook.name }, "skipping stub hook");
        }
        continue;
      }
      // recursive_triggers = OFF: a hook on the stack does not fire again.
      if (this.stack.includes(hook.name)) continue;
      const hookCtx = this.hookContext([...this.stack, hook.name]);
      const args = [hookCtx, newRow, oldRow] as unknown as Parameters<AnyTriggerHook["run"]>;
      if (hook.when && !(await hook.when(...args))) continue;
      await hook.run(...args);
    }
  }

  private hookContext(stack: readonly string[]): HookContext {
    const repository = createRepository(this.ctx, {
      ...this.options,
      hookStack: Object.freeze([...stack]),
      raw: true,
    });
    const hookCtx = Object.create(this.ctx) as HookContext;
    Object.defineProperties(hookCtx, {
      repository: { value: repository, enumerable: true },
      hookStack: { value: Object.freeze([...stack]), enumerable: true },
      afterCommit: { value: afterCommit, enumerable: true },
    });
    return hookCtx;
  }
}

interface FindArgs {
  readonly sort?: readonly (readonly [string, "asc" | "desc"])[];
  readonly limit?: number;
  readonly skip?: number;
}

/**
 * A repository bound to `ctx` (its database, clock and user). Services normally use
 * {@link repository}; hooks use `ctx.repository`.
 */
export function createRepository(ctx: RequestContext, options: RepositoryOptions = {}): Repository {
  return new RepositoryImpl(ctx, options) as unknown as Repository;
}

function contextRepository(): Repository {
  return createRepository(tryGetRequestContext() ?? createSystemContext());
}

/**
 * The repository of the current request context (`runWithRequestContext`), or of a system
 * context outside requests. Never use it inside a hook: `ctx.repository` carries the hook stack.
 */
export const repository: Repository = {
  find: (table, filter, options) => contextRepository().find(table, filter, options),
  findOne: (table, filter, options) => contextRepository().findOne(table, filter, options),
  findById: (table, id) => contextRepository().findById(table, id),
  count: (table, filter) => contextRepository().count(table, filter),
  insert: (target, values) => contextRepository().insert(target, values),
  insertOrReplace: (table, values) => contextRepository().insertOrReplace(table, values),
  update: (target, filter, changes) => contextRepository().update(target, filter, changes),
  delete: (target, filter) => contextRepository().delete(target, filter),
};
