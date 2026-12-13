// Owner WP: P1-04
import "server-only";

import type { Db } from "mongodb";

/**
 * A Mongo-side schema migration (ADR-002 rule 9): `src/server/db/migrations/NNNN-<slug>.ts`,
 * listed in order in `./index.ts`, applied once per database and recorded in `_migrations`.
 * The legacy SQL migrations are not replayed. `up` must be idempotent: two processes may race on
 * a fresh database, and a failed run is retried on the next start.
 */
export interface Migration {
  /** `NNNN-<slug>`, equal to the file name without extension. */
  readonly id: string;
  up(db: Db): Promise<void>;
}
