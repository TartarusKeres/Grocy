// Owner WP: P2-21
import "server-only";

import { hashPassword } from "@/server/auth/passwords";
import type { RequestContext, TableName } from "@/server/contracts";
import { bumpDbChangedTime } from "@/server/db/changed-time";
import { importLegacyTables, type LegacyTableData } from "@/server/db/legacy-import";
import { createRepository } from "@/server/db/repository";
import { ensureDatabase } from "@/server/db/startup";
import { createLogger } from "@/server/log";

/**
 * Fresh-install bootstrap (ADR-011: fresh installs only). Replaces what the legacy migrations
 * leave in a new database (SQL seed rows plus 0027/0031/0063.php): the result equals the `empty`
 * fixture (oracle/fixtures/empty/dump), ids and `sqlite_sequence` counters included, apart from
 * timestamps and the password salt. English only, so `__t('Fridge')` etc. are the English strings.
 */

const logger = createLogger("system.bootstrap");

/** `_meta` document recording that the database was bootstrapped (or found non-empty). */
export const BOOTSTRAP_META_ID = "bootstrap";

/** Legacy permission tree, ids 1–30 (migrations 0107/0110/...; reference/permissions.md). */
export const PERMISSION_HIERARCHY: readonly (readonly [number, string, number | null])[] = [
  [1, "ADMIN", null],
  [2, "USERS", 1],
  [3, "USERS_CREATE", 2],
  [4, "USERS_EDIT", 3],
  [5, "USERS_READ", 4],
  [6, "USERS_EDIT_SELF", 1],
  [7, "STOCK", 1],
  [8, "SHOPPINGLIST", 1],
  [9, "RECIPES", 1],
  [10, "CHORES", 1],
  [11, "BATTERIES", 1],
  [12, "TASKS", 1],
  [13, "EQUIPMENT", 1],
  [14, "CALENDAR", 1],
  [15, "STOCK_PURCHASE", 7],
  [16, "STOCK_CONSUME", 7],
  [17, "STOCK_INVENTORY", 7],
  [18, "STOCK_TRANSFER", 7],
  [19, "STOCK_OPEN", 7],
  [20, "STOCK_EDIT", 7],
  [21, "SHOPPINGLIST_ITEMS_ADD", 8],
  [22, "SHOPPINGLIST_ITEMS_DELETE", 8],
  [23, "RECIPES_MEALPLAN", 9],
  [24, "CHORE_TRACK_EXECUTION", 10],
  [25, "CHORE_UNDO_EXECUTION", 10],
  [26, "BATTERIES_TRACK_CHARGE_CYCLE", 11],
  [27, "BATTERIES_UNDO_CHARGE_CYCLE", 11],
  [28, "TASKS_UNDO_EXECUTION", 12],
  [29, "TASKS_MARK_COMPLETED", 12],
  [30, "MASTER_DATA_EDIT", 1],
];

/**
 * `sqlite_sequence` of a fresh legacy database (the `empty` fixture): the migrations created and
 * removed some rows, so the first location is 2 and the first quantity units are 2 and 3.
 * `api_keys` is dropped (ADR-011); every other table starts at 0.
 */
export const BOOTSTRAP_SEQUENCES: Readonly<Partial<Record<TableName, number>>> = {
  locations: 2,
  quantity_units: 3,
  users: 1,
  shopping_lists: 1,
  permission_hierarchy: 30,
  user_permissions: 1,
};

/** The tables a bootstrap writes; the database counts as fresh when all of them are empty. */
export const BOOTSTRAP_TABLES: readonly TableName[] = [
  "users",
  "user_permissions",
  "permission_hierarchy",
  "quantity_units",
  "locations",
  "shopping_lists",
  "meal_plan_sections",
];

/** The rows of a fresh database (stored values; `''` where legacy stores it). */
export async function bootstrapRows(now: string): Promise<LegacyTableData[]> {
  return [
    {
      table: "permission_hierarchy",
      rows: PERMISSION_HIERARCHY.map(([id, name, parent]) => ({ id, name, parent })),
    },
    {
      // 0027.php: default user admin/admin (GROCY_HTTP_USER from config.php is not supported)
      table: "users",
      rows: [
        {
          id: 1,
          username: "admin",
          first_name: null,
          last_name: null,
          password: await hashPassword("admin"),
          row_created_timestamp: now,
          picture_file_name: null,
        },
      ],
    },
    { table: "user_permissions", rows: [{ id: 1, permission_id: 1, user_id: 1 }] },
    {
      // 0031.php: __n(1|2, 'Piece', 'Pieces') / ('Pack', 'Packs')
      table: "quantity_units",
      rows: [
        { id: 2, name: "Piece", name_plural: "Pieces" },
        { id: 3, name: "Pack", name_plural: "Packs" },
      ].map((qu) => ({
        ...qu,
        description: null,
        row_created_timestamp: now,
        plural_forms: null,
        active: 1,
      })),
    },
    {
      // 0031.php: __t('Fridge')
      table: "locations",
      rows: [
        {
          id: 2,
          name: "Fridge",
          description: null,
          row_created_timestamp: now,
          is_freezer: 0,
          active: 1,
        },
      ],
    },
    {
      // 0063.php: __t('Shopping list')
      table: "shopping_lists",
      rows: [{ id: 1, name: "Shopping list", description: null, row_created_timestamp: now }],
    },
    {
      // internal meal plan section; legacy stores name '' (empty_strings in the fixture)
      table: "meal_plan_sections",
      rows: [{ id: -1, name: "", sort_number: -1, row_created_timestamp: now, time_info: null }],
    },
  ];
}

export interface BootstrapResult {
  /** True when the default rows were written (the database was fresh). */
  readonly seeded: boolean;
  /** True when the 8888 rule inserted location 1. */
  readonly defaultLocationCreated: boolean;
}

/**
 * Prepares `ctx.database` for use: seeds a fresh database once (idempotent: a `_meta` marker, and a
 * database that already holds any bootstrap table row is never seeded), then runs the always-run
 * checks ({@link ensureDefaultLocation}).
 */
export async function bootstrapDatabase(ctx: RequestContext): Promise<BootstrapResult> {
  const db = await ensureDatabase(ctx.database);
  const meta = db.collection<{ _id: string; at?: string; seeded?: boolean }>("_meta");
  let seeded = false;
  if ((await meta.findOne({ _id: BOOTSTRAP_META_ID })) === null) {
    let fresh = true;
    for (const table of BOOTSTRAP_TABLES) {
      if ((await db.collection(table).countDocuments({}, { limit: 1 })) > 0) {
        fresh = false;
        break;
      }
    }
    if (fresh) {
      const now = ctx.clock.nowLocalString();
      await importLegacyTables(db, await bootstrapRows(now), {
        clear: false,
        sequences: BOOTSTRAP_SEQUENCES,
      });
      await bumpDbChangedTime(ctx.database, ctx.clock);
      seeded = true;
      logger.info({ database: ctx.database }, "fresh database bootstrapped");
    }
    await meta.updateOne(
      { _id: BOOTSTRAP_META_ID },
      { $setOnInsert: { at: ctx.clock.nowLocalString(), seeded } },
      { upsert: true },
    );
  }
  const defaultLocationCreated = await ensureDefaultLocation(ctx);
  return { seeded, defaultLocationCreated };
}

/**
 * Port of migrations/8888.php (runs on every start): when location tracking is disabled, some
 * places assume a location with id 1, so create `Default` if it is missing.
 */
export async function ensureDefaultLocation(ctx: RequestContext): Promise<boolean> {
  if (ctx.config.isFeatureEnabled("STOCK_LOCATION_TRACKING")) return false;
  const repository = createRepository(ctx);
  if ((await repository.count("locations", { id: 1 })) > 0) return false;
  await repository.insert("locations", { id: 1, name: "Default" });
  return true;
}
