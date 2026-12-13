// Owner WP: P1-12
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { LegacySnapshot } from "@/server/db/legacy-import";

/**
 * The oracle fixtures (P0-02, `oracle/fixtures/README.md`): `empty`, `demo`, `edge`. Each has
 * `grocy.db`, `storage/`, `dump/<table>.json`, `views/<view>.json` and `manifest.json`.
 */

export const FIXTURES = ["empty", "demo", "edge"] as const;
export type FixtureName = (typeof FIXTURES)[number];

/** `oracle/fixtures` (absolute). Override with `GROCY_FIXTURES_DIR`. */
export const FIXTURES_DIR =
  process.env.GROCY_FIXTURES_DIR ??
  fileURLToPath(new URL("../../../oracle/fixtures", import.meta.url));

/** `manifest.json` of a fixture. */
export interface FixtureManifest {
  readonly fixture: FixtureName;
  /** The fixture instant (`YYYY-MM-DD HH:mm:ss`, local time in `timezone`). */
  readonly now: string;
  readonly timezone: string;
  /** The user the views were evaluated for. */
  readonly user_id: number;
  readonly tables: Readonly<Record<string, number>>;
  readonly views: Readonly<Record<string, number>>;
}

/** Tables of features dropped by ADR-011: not seeded, ignored by the parity helpers. */
export const DROPPED_TABLES: readonly string[] = [
  "api_keys",
  "batteries",
  "battery_charge_cycles",
  "equipment",
  "task_categories",
  "tasks",
  "userentities",
  "userfield_values",
  "userfields",
  "userobjects",
];

/** Views of features dropped by ADR-011: `expectReadModelParity` refuses them. */
export const DROPPED_VIEWS: readonly string[] = [
  "batteries_current",
  "tasks_current",
  "userfield_values_resolved",
];

export function assertFixture(name: string): asserts name is FixtureName {
  if (!(FIXTURES as readonly string[]).includes(name)) {
    throw new Error(`Unknown fixture "${name}" (expected ${FIXTURES.join(", ")})`);
  }
}

/** Absolute path of a file or directory of a fixture. */
export function fixturePath(fixture: FixtureName, ...parts: string[]): string {
  assertFixture(fixture);
  return path.join(FIXTURES_DIR, fixture, ...parts);
}

const jsonCache = new Map<string, unknown>();

function readJson<T>(file: string): T {
  let value = jsonCache.get(file);
  if (value === undefined) {
    value = JSON.parse(readFileSync(file, "utf8")) as unknown;
    jsonCache.set(file, value);
  }
  return value as T;
}

export function fixtureManifest(fixture: FixtureName): FixtureManifest {
  return readJson<FixtureManifest>(fixturePath(fixture, "manifest.json"));
}

/** A table snapshot (`dump/<table>.json`). Rows show `''` as `null`; see `storedRows`. */
export function tableSnapshot(fixture: FixtureName, table: string): LegacySnapshot {
  return readJson<LegacySnapshot>(fixturePath(fixture, "dump", `${table}.json`));
}

/** A view snapshot (`views/<view>.json`), evaluated for the manifest user at the manifest `now`. */
export function viewSnapshot(fixture: FixtureName, view: string): LegacySnapshot {
  return readJson<LegacySnapshot>(fixturePath(fixture, "views", `${view}.json`));
}
