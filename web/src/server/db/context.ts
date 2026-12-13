// Owner WP: P1-04
import "server-only";

import { clock as processClock } from "@/server/clock";
import { getConfig } from "@/server/config";
import type { Clock, Config, RequestContext } from "@/server/contracts";

import { databaseNameFor } from "./connection";
import { afterCommit } from "./transaction";

/** Options of {@link createSystemContext}. */
export interface SystemContextOptions {
  readonly config?: Config;
  readonly clock?: Clock;
  readonly database?: string;
}

/**
 * A request context for work outside an HTTP request (startup, scripts, the importer): no user,
 * no permissions, the configured database, `afterCommit` wired to the transaction layer. The
 * repository uses it when no request context is active.
 */
export function createSystemContext(options: SystemContextOptions = {}): RequestContext {
  const config = options.config ?? getConfig();
  return {
    requestId: "system",
    user: null,
    authenticated: false,
    permissions: new Set(),
    locale: config.settings.DEFAULT_LOCALE,
    mode: config.mode,
    config,
    clock: options.clock ?? processClock,
    userSettings: { get: () => Promise.resolve(null) },
    database: options.database ?? databaseNameFor(config),
    cache: new Map(),
    afterCommit,
  };
}
