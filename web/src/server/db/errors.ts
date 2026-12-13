// Owner WP: P1-04
import "server-only";

import { ConstraintError } from "@/server/contracts";

/**
 * Error mapping of the data layer. Legacy surfaces every SQLite constraint failure, including a
 * trigger's `RAISE(ABORT, 'msg')`, as the PDO exception text
 * `SQLSTATE[23000]: Integrity constraint violation: 19 <msg>` (checked on the legacy oracle,
 * for example `POST /objects/products` with an existing name gives
 * `SQLSTATE[23000]: Integrity constraint violation: 19 UNIQUE constraint failed: products.name`).
 */

/** The PDO prefix of a SQLite constraint error (SQLSTATE 23000, SQLite result code 19). */
export const LEGACY_CONSTRAINT_PREFIX = "SQLSTATE[23000]: Integrity constraint violation: 19 ";

/** `msg` as the legacy API showed it. Idempotent. */
export function legacyConstraintMessage(message: string): string {
  return message.startsWith(LEGACY_CONSTRAINT_PREFIX)
    ? message
    : `${LEGACY_CONSTRAINT_PREFIX}${message}`;
}

/** The SQLite message of a (possibly mapped) constraint error, without the PDO prefix. */
export function sqliteConstraintMessage(error: ConstraintError): string {
  return error.message.startsWith(LEGACY_CONSTRAINT_PREFIX)
    ? error.message.slice(LEGACY_CONSTRAINT_PREFIX.length)
    : error.message;
}

/**
 * Maps the error of a top-level repository statement to what legacy showed: a
 * {@link ConstraintError} gets the PDO prefix (the original stays the `cause`); anything else is
 * returned unchanged.
 */
export function toLegacyError(error: unknown): unknown {
  if (error instanceof ConstraintError && !error.message.startsWith(LEGACY_CONSTRAINT_PREFIX)) {
    return new ConstraintError(legacyConstraintMessage(error.message), { cause: error });
  }
  return error;
}

/** SQLite's message for a failed UNIQUE / PRIMARY KEY constraint. */
export function uniqueConstraintMessage(table: string, columns: readonly string[]): string {
  return `UNIQUE constraint failed: ${columns.map((c) => `${table}.${c}`).join(", ")}`;
}

/** SQLite's message for a failed NOT NULL constraint. */
export function notNullConstraintMessage(table: string, column: string): string {
  return `NOT NULL constraint failed: ${table}.${column}`;
}

interface DuplicateKeyError {
  readonly code: 11000;
  readonly keyPattern?: Record<string, unknown>;
}

function isDuplicateKeyError(error: unknown): error is DuplicateKeyError {
  return (
    typeof error === "object" && error !== null && (error as { code?: unknown }).code === 11000
  );
}

/**
 * A MongoDB duplicate-key error (E11000) → the SQLite UNIQUE message. Unique indexes back the
 * repository's own UNIQUE check against concurrent writers. Other errors pass through.
 */
export function mapDriverError(table: string, error: unknown): unknown {
  if (isDuplicateKeyError(error)) {
    const columns = Object.keys(error.keyPattern ?? { _id: 1 }).map((c) =>
      c === "_id" ? "id" : c,
    );
    return new ConstraintError(uniqueConstraintMessage(table, columns), { cause: error });
  }
  return error;
}
