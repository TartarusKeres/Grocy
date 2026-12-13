// Owner WP: P2-04
import "server-only";

import type { SqliteOracle } from "../../../../tests/helpers";

/**
 * Trigger-parity helpers for writes to `products` (tests only).
 *
 * The oracle's SQLite (3.54, newer than legacy's 3.46) cannot compile any write to `products`
 * while `cascade_change_qu_id_stock` exists ("VIEWs and/or subqueries nested too deep": its 14
 * subqueries on the recursive view `quantity_unit_conversions_resolved`).
 */

/** Runs `sql` without `cascade_change_qu_id_stock` (for statements that keep `qu_id_stock`). */
export const legacyWithoutCascade =
  (sql: string) =>
  (oracle: SqliteOracle): void => {
    oracle.exec("DROP TRIGGER cascade_change_qu_id_stock");
    oracle.exec(sql);
  };

const FACTOR_SUBQUERY =
  /\(\s*SELECT\s+factor\s+FROM\s+quantity_unit_conversions_resolved\s+WHERE\s+product_id\s*=\s*NEW\.id\s+AND\s+from_qu_id\s*=\s*OLD\.qu_id_stock\s+AND\s+to_qu_id\s*=\s*NEW\.qu_id_stock\s+LIMIT\s+1\s*\)/gi;
const EXISTS_SUBQUERY =
  /SELECT\s+1\s+FROM\s+quantity_unit_conversions_resolved\s+WHERE\s+product_id\s*=\s*NEW\.id\s+AND\s+from_qu_id\s*=\s*OLD\.qu_id_stock\s+AND\s+to_qu_id\s*=\s*NEW\.qu_id_stock/i;

/**
 * Runs `sql`, an update of product `productId` to stock unit `newQuId`, with the legacy trigger
 * `cascade_change_qu_id_stock` replayed: its view lookups (old unit → new unit, all identical) are
 * evaluated once and inlined as literals; the rest of the trigger SQL is unchanged.
 */
export const legacyWithReplayedCascade =
  (productId: number, newQuId: number, sql: string) =>
  (oracle: SqliteOracle): void => {
    const [product] = oracle.all("SELECT qu_id_stock FROM products WHERE id = ?", [productId]);
    const rows = oracle.all(
      "SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = ? AND from_qu_id = ? AND to_qu_id = ? LIMIT 1",
      [productId, product?.qu_id_stock ?? null, newQuId],
    );
    const [trigger] = oracle.all(
      "SELECT sql FROM sqlite_master WHERE type = 'trigger' AND name = 'cascade_change_qu_id_stock'",
    );
    const original = String(trigger?.sql);
    const factor = rows[0]?.factor;
    const literal = typeof factor === "number" ? String(factor) : "NULL";
    const replayed = original
      .replace(FACTOR_SUBQUERY, `(SELECT ${literal})`)
      .replace(EXISTS_SUBQUERY, `SELECT 1 WHERE ${rows.length > 0 ? 1 : 0}`);
    if (replayed.includes("quantity_unit_conversions_resolved")) {
      throw new Error("could not inline the view lookups of cascade_change_qu_id_stock");
    }
    oracle.exec("DROP TRIGGER cascade_change_qu_id_stock");
    oracle.exec(replayed);
    oracle.exec(sql);
  };
