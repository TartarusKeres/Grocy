// Owner WP: P1-04
import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";

import type { ClientSession } from "mongodb";

import { clock as processClock } from "@/server/clock";
import { tryGetRequestContext } from "@/server/contracts";
import { createLogger } from "@/server/log";

import { bumpDbChangedTime } from "./changed-time";
import { getConnection } from "./connection";

/**
 * Transactions (ADR-002, data-model.md). `withTransaction(fn)` runs `fn` in a MongoDB
 * transaction whose session is propagated with AsyncLocalStorage: the repository, hooks and
 * Mongoose queries (read models) inside `fn` use it automatically and read their own writes.
 *
 * - Nested calls join the outermost transaction (there are no savepoints: an inner error that
 *   the caller catches does not undo the inner writes; the outer transaction decides).
 * - Transient errors (write conflicts) retry the whole callback (driver `withTransaction`
 *   semantics), so the callback must not have external side effects: use {@link afterCommit}.
 * - After a commit that wrote anything, the DB-changed time is bumped once per database, then the
 *   `afterCommit` callbacks run in registration order. On rollback they are dropped.
 * - Operations of one transaction must not run concurrently (`Promise.all` over repository
 *   writes); MongoDB sessions are not safe for parallel use.
 */

const logger = createLogger("db.transaction");

type AfterCommitFn = () => void | Promise<void>;

interface TransactionState {
  readonly session: ClientSession;
  readonly afterCommit: AfterCommitFn[];
  /** Databases written in this transaction (DB-changed time bumps). */
  readonly written: Set<string>;
  /** Per-attempt scratch state of {@link transactionLocal}. */
  readonly locals: Map<symbol, unknown>;
}

const storage = new AsyncLocalStorage<TransactionState>();

/** The session of the running transaction, or `undefined` outside {@link withTransaction}. */
export function currentSession(): ClientSession | undefined {
  return storage.getStore()?.session;
}

/** True inside {@link withTransaction}. */
export function inTransaction(): boolean {
  return storage.getStore() !== undefined;
}

/**
 * Runs `fn` in a transaction, or inside the running one. Resolves to `fn`'s result after the
 * commit (and after the DB-changed time bump and the `afterCommit` callbacks).
 */
export async function withTransaction<T>(fn: () => Promise<T>): Promise<T> {
  if (storage.getStore()) {
    return fn();
  }
  const connection = await getConnection();
  let attempt: TransactionState | undefined;
  let result: T | undefined;
  await connection.transaction(
    async (session) => {
      // A retried attempt starts with a clean state: callbacks of the failed attempt are dropped.
      attempt = { session, afterCommit: [], written: new Set(), locals: new Map() };
      result = await storage.run(attempt, fn);
      return result;
    },
    { readPreference: "primary" },
  );
  const committed = attempt;
  if (committed) {
    await runAfterCommit(committed);
  }
  return result as T;
}

async function runAfterCommit(state: TransactionState): Promise<void> {
  const clock = tryGetRequestContext()?.clock ?? processClock;
  for (const database of state.written) {
    try {
      await bumpDbChangedTime(database, clock);
    } catch (error) {
      logger.error({ err: error, database }, "could not bump the DB-changed time");
    }
  }
  for (const fn of state.afterCommit) {
    try {
      await fn();
    } catch (error) {
      logger.error({ err: error }, "afterCommit callback failed");
    }
  }
}

/**
 * Schedules `fn` to run after the running transaction commits; dropped on rollback. Outside a
 * transaction it runs right away (asynchronously). `RequestContext.afterCommit` delegates here.
 */
export function afterCommit(fn: AfterCommitFn): void {
  const state = storage.getStore();
  if (state) {
    state.afterCommit.push(fn);
    return;
  }
  void Promise.resolve()
    .then(fn)
    .catch((error: unknown) => {
      logger.error({ err: error }, "afterCommit callback failed");
    });
}

/** Records that the running transaction wrote to `database` (called by the repository). */
export function markWritten(database: string): void {
  const state = storage.getStore();
  if (!state) {
    throw new Error(
      "markWritten() outside a transaction: repository writes run in withTransaction",
    );
  }
  state.written.add(database);
}

/**
 * Scratch state that lives as long as one attempt of the running transaction (a retried attempt
 * starts empty, like its writes), created by `init` on first use. `undefined` outside
 * {@link withTransaction}. For caches of data the transaction itself keeps up to date
 * (FIX-003: the stock_log rows of the cache hooks, id allocation), never for side effects.
 */
export function transactionLocal<T>(key: symbol, init: () => T): T | undefined {
  const state = storage.getStore();
  if (!state) return undefined;
  if (!state.locals.has(key)) state.locals.set(key, init());
  return state.locals.get(key) as T;
}
