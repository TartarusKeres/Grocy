import "server-only";

import pino, { type Logger } from "pino";

// Owner WP: P1-03

/**
 * Structured server logger (pino). Server code never uses `console.*` (lint). Never log secrets,
 * tokens, password hashes or database credentials: the redaction list below is a safety net, not
 * a licence.
 *
 * - `GROCY_LOG_LEVEL` (default `info`, `debug` in mode `dev`)
 * - `GROCY_LOG_QUERIES=true` (or mode `dev`) enables database/query logging at `debug`.
 */

const REDACT_PATHS = [
  "password",
  "*.password",
  "token",
  "*.token",
  "authorization",
  "*.authorization",
  "cookie",
  "*.cookie",
  "LDAP_BIND_PW",
  "*.LDAP_BIND_PW",
  "mongodbUri",
  "*.mongodbUri",
];

const LEVELS = ["fatal", "error", "warn", "info", "debug", "trace", "silent"] as const;

function isDevMode(): boolean {
  return process.env.GROCY_MODE === "dev";
}

function resolveLevel(): string {
  const raw = process.env.GROCY_LOG_LEVEL?.trim().toLowerCase();
  if (raw && (LEVELS as readonly string[]).includes(raw)) return raw;
  return isDevMode() ? "debug" : "info";
}

/** Whether database/query logging is switched on (`GROCY_LOG_QUERIES` or mode `dev`). */
export function isQueryLoggingEnabled(): boolean {
  const raw = process.env.GROCY_LOG_QUERIES?.trim().toLowerCase();
  if (raw === "true" || raw === "1") return true;
  if (raw === "false" || raw === "0") return false;
  return isDevMode();
}

/** The root logger. */
export const log: Logger = pino({
  level: resolveLevel(),
  redact: { paths: REDACT_PATHS, censor: "[redacted]" },
});

/** A child logger tagged with a module name, for example `createLogger("config")`. */
export function createLogger(module: string): Logger {
  return log.child({ module });
}

/** Logs a database query at `debug`, only when query logging is on. */
export function logQuery(collection: string, operation: string, detail?: unknown): void {
  if (!isQueryLoggingEnabled()) return;
  log.debug({ module: "db", collection, operation, detail }, "query");
}
