// Owner WP: P2-21
import "server-only";

import { readdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { formatLocalDateTime } from "@/server/clock";
import { ValidationError, type RequestContext } from "@/server/contracts";
import { ensureDatabase } from "@/server/db/startup";

/**
 * Ports of `ApplicationService` (installed version, changelog, system info, system time).
 * Field names stay; ADR-003 row 2: `php_version` / `sqlite_version` carry the Node.js and MongoDB
 * versions (decision `p2-21-system-info-mapping`).
 */

/**
 * Repo root (holds `version.json` and `changelog/`). `web/` is the app's working directory.
 * The files are read at runtime from here, never from the build trace: the fs calls below carry
 * `turbopackIgnore` so `next build` does not trace the whole project into `.next/standalone` (FIX-005).
 */
export function appRootPath(): string {
  return process.env.GROCY_APP_ROOT ?? path.resolve(process.cwd(), "..");
}

/**
 * Legacy schema version the data model mirrors: the newest `migrations/NNNN.sql` of the legacy app
 * (`MAX(migrations.migration)` of a fresh legacy database, the `empty` fixture).
 */
export const LEGACY_DB_VERSION = 261;

export interface InstalledVersion {
  readonly Version: string;
  readonly ReleaseDate: string;
}

let installedVersion: Promise<InstalledVersion> | undefined;

/** Port of `ApplicationService::GetInstalledVersion` (`version.json`, read once). */
export function getInstalledVersion(): Promise<InstalledVersion> {
  installedVersion ??= readFile(
    /* turbopackIgnore: true */ path.join(appRootPath(), "version.json"),
    "utf8",
  ).then((text) => JSON.parse(text) as InstalledVersion);
  installedVersion.catch(() => (installedVersion = undefined));
  return installedVersion;
}

export interface ChangelogItem {
  readonly version: string;
  readonly release_date: string;
  readonly body: string;
  readonly release_number: number;
}

export interface Changelog {
  readonly changelog_items: readonly ChangelogItem[];
  readonly newest_release_number: number;
}

/** Parses one changelog file name `<release_number>_<version>_<release_date>.md` (legacy rules). */
export function parseChangelogFileName(fileName: string): Omit<ChangelogItem, "body"> | null {
  if (fileName === "__TEMPLATE.md" || !fileName.endsWith(".md")) return null;
  const parts = fileName.split("_");
  return {
    version: parts[1] ?? "",
    release_date: (parts[2] ?? "").split(".")[0] ?? "",
    // PHP intval: leading digits, 0 otherwise
    release_number: Number.parseInt(parts[0] ?? "", 10) || 0,
  };
}

/** Port of `ApplicationService::GetChangelog` (About page): newest release first. */
export async function getChangelog(
  directory = path.join(appRootPath(), "changelog"),
): Promise<Changelog> {
  const files = (await readdir(/* turbopackIgnore: true */ directory)).sort();
  const items: ChangelogItem[] = [];
  for (const file of files) {
    const meta = parseChangelogFileName(file);
    if (meta === null) continue;
    items.push({
      ...meta,
      body: await readFile(/* turbopackIgnore: true */ path.join(directory, file), "utf8"),
    });
  }
  items.sort((a, b) => b.release_number - a.release_number);
  return { changelog_items: items, newest_release_number: items[0]?.release_number ?? 0 };
}

export interface SystemInfo {
  readonly grocy_version: InstalledVersion;
  /** Node.js version (legacy: PHP version). */
  readonly php_version: string;
  /** MongoDB server version (legacy: SQLite version). */
  readonly sqlite_version: string;
  readonly db_version: number;
  readonly os: string;
  readonly client: string;
}

/** Port of `ApplicationService::GetSystemInfo`. `userAgent`: the request's, `unknown` if absent. */
export async function getSystemInfo(
  ctx: RequestContext,
  userAgent: string | null,
): Promise<SystemInfo> {
  const db = await ensureDatabase(ctx.database);
  const build = (await db.admin().command({ buildInfo: 1 })) as { version?: unknown };
  return {
    grocy_version: await getInstalledVersion(),
    php_version: process.versions.node,
    sqlite_version: String(build.version ?? "unknown"),
    db_version: LEGACY_DB_VERSION,
    // php_uname('s') . ' ' . php_uname('r') . ' ' . php_uname('v') . ' ' . php_uname('m')
    os: `${os.type()} ${os.release()} ${os.version()} ${os.machine()}`,
    // helpers/extensions.php GetClientUserAgent
    client: userAgent ?? "unknown",
  };
}

export interface SystemTime {
  readonly timezone: string;
  readonly time_local: string;
  readonly time_local_sqlite3: string;
  readonly time_utc: string;
  readonly timestamp: number;
  readonly offset: number;
}

/** UTC `YYYY-MM-DD HH:mm:ss`. */
function formatUtcDateTime(date: Date): string {
  return date.toISOString().slice(0, 19).replace("T", " ");
}

/**
 * Parses the `offset` query parameter like `filter_var($v, FILTER_VALIDATE_INT)`: optional sign,
 * no leading zeros, surrounding whitespace allowed. Throws the legacy message otherwise.
 */
export function parseTimeOffset(raw: string | null): number {
  if (raw === null) return 0;
  const text = raw.trim();
  if (!/^[+-]?(0|[1-9]\d*)$/.test(text) || !Number.isSafeInteger(Number(text))) {
    // controllers/Api/SystemApiController.php:75
    throw new ValidationError('Query parameter "offset" is not a valid integer');
  }
  return Number(text);
}

/**
 * Port of `ApplicationService::GetSystemTime($offset)`. `time_local_sqlite3` was SQLite's
 * `datetime('now', '<offset> seconds', 'localtime')`: the same instant in server local time, so it
 * equals `time_local`.
 */
export function getSystemTime(ctx: RequestContext, offset = 0): SystemTime {
  const timestamp = Math.floor(ctx.clock.now().getTime() / 1000) + offset;
  const at = new Date(timestamp * 1000);
  const local = formatLocalDateTime(at);
  return {
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    time_local: local,
    time_local_sqlite3: local,
    time_utc: formatUtcDateTime(at),
    timestamp,
    offset,
  };
}
