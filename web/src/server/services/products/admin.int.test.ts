// Owner WP: P2-04
import { describe, expect, it } from "vitest";

import { expectTriggerParity, sharedFixture, type SqliteOracle } from "../../../../tests/helpers";

import { copyProduct, getProductIdFromBarcode, mergeProducts } from "./admin";

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const MERGE_TABLES = [
  "products",
  "stock",
  "stock_log",
  "product_barcodes",
  "quantity_unit_conversions",
  "recipes_pos",
  "recipes",
  "meal_plan",
  "shopping_list",
  "cache__quantity_unit_conversions_resolved",
];

/** The statements of `StockService::MergeProducts` (services/StockService.php:1736-1779). */
const legacyMerge = (keep: number, remove: number) => (oracle: SqliteOracle) => {
  const [conversion] = oracle.all(
    "SELECT factor FROM cache__quantity_unit_conversions_resolved WHERE product_id = ? AND from_qu_id = (SELECT qu_id_stock FROM products WHERE id = ?) AND to_qu_id = (SELECT qu_id_stock FROM products WHERE id = ?)",
    [remove, remove, keep],
  );
  const factor = conversion ? conversion.factor : 1.0;
  const p = { keep, remove, factor };
  oracle.exec(
    "UPDATE stock SET product_id = :keep, amount = amount * :factor WHERE product_id = :remove",
    p,
  );
  oracle.exec(
    "UPDATE stock_log SET product_id = :keep, amount = amount * :factor WHERE product_id = :remove",
    p,
  );
  oracle.exec("UPDATE product_barcodes SET product_id = :keep WHERE product_id = :remove", {
    keep,
    remove,
  });
  oracle.exec(
    "UPDATE quantity_unit_conversions SET product_id = :keep WHERE product_id = :remove",
    { keep, remove },
  );
  oracle.exec(
    "UPDATE recipes_pos SET product_id = :keep, amount = amount * :factor WHERE product_id = :remove",
    p,
  );
  oracle.exec("UPDATE recipes SET product_id = :keep WHERE product_id = :remove", {
    keep,
    remove,
  });
  oracle.exec(
    "UPDATE meal_plan SET product_id = :keep, product_amount = product_amount * :factor WHERE product_id = :remove",
    p,
  );
  oracle.exec(
    "UPDATE shopping_list SET product_id = :keep, amount = amount * :factor WHERE product_id = :remove",
    p,
  );
  oracle.exec("DELETE FROM products WHERE id = :remove", { remove });
};

const COPY_COLUMNS =
  "description, product_group_id, active, location_id, shopping_location_id, qu_id_purchase, qu_id_stock, min_stock_amount, default_best_before_days, default_best_before_days_after_open, default_best_before_days_after_freezing, default_best_before_days_after_thawing, picture_file_name, enable_tare_weight_handling, tare_weight, not_check_stock_fulfillment_for_recipes, parent_product_id, calories, cumulate_min_stock_amount_of_sub_products, due_type, quick_consume_amount, hide_on_stock_overview, default_stock_label_type, should_not_be_frozen, treat_opened_as_out_of_stock, no_own_stock, default_consume_location_id, move_on_open, row_created_timestamp, qu_id_consume, auto_reprint_stock_label, quick_open_amount, qu_id_price, disable_open, default_purchase_price_type";

/**
 * The statements of `StockService::CopyProduct` (services/StockService.php:1798-1840), without
 * `cascade_change_qu_id_stock` (the oracle's SQLite cannot compile product writes with it; an
 * INSERT never fires it).
 */
const legacyCopy = (productId: number) => (oracle: SqliteOracle) => {
  oracle.exec("DROP TRIGGER cascade_change_qu_id_stock");
  const [source] = oracle.all("SELECT name FROM products WHERE id = ?", [productId]);
  oracle.exec(
    `INSERT INTO products (name, ${COPY_COLUMNS}) SELECT :new_name, ${COPY_COLUMNS} FROM products WHERE id = :product_id`,
    { product_id: productId, new_name: `Copy of ${String(source?.name)}` },
  );
  const [{ id } = {}] = oracle.all("SELECT MAX(id) AS id FROM products");
  oracle.exec("DELETE FROM quantity_unit_conversions WHERE product_id = ?", [id]);
  oracle.exec(
    `INSERT INTO quantity_unit_conversions (product_id, from_qu_id, to_qu_id, factor)
     SELECT :last_insert_id, from_qu_id, to_qu_id, factor
     FROM quantity_unit_conversions q
     WHERE q.product_id = :product_id
       AND q.id = (
         SELECT MIN(q2.id)
         FROM quantity_unit_conversions q2
         WHERE q2.product_id = q.product_id
           AND MIN(q2.from_qu_id, q2.to_qu_id) = MIN(q.from_qu_id, q.to_qu_id)
           AND MAX(q2.from_qu_id, q2.to_qu_id) = MAX(q.from_qu_id, q.to_qu_id)
       )`,
    { product_id: productId, last_insert_id: id },
  );
};

describe("mergeProducts", () => {
  it.each([
    [10, 1],
    [9, 8],
    [1, 10],
    [11, 16],
  ])("merges product %i ← %i like legacy (edge)", (keep, remove) =>
    parity(
      "edge",
      legacyMerge(keep, remove),
      (_repo, ctx) => mergeProducts(ctx, keep, remove),
      MERGE_TABLES,
    ),
  );

  it.each([
    [999, 1, "$productIdToKeep does not exist or is inactive"],
    [1, 19, "$productIdToRemove does not exist or is inactive"],
    [1, 1, "$productIdToKeep cannot equal $productIdToRemove"],
  ])("rejects %i ← %i", async (keep, remove, message) => {
    const fx = await sharedFixture("edge");
    await expect(mergeProducts(fx.context(), keep, remove)).rejects.toThrow(message);
  });
});

describe("copyProduct", () => {
  it.each([1, 8, 10, 3])("copies product %i like legacy (edge)", (id) =>
    parity("edge", legacyCopy(id), (_repo, ctx) => copyProduct(ctx, id), [
      "products",
      "quantity_unit_conversions",
      "cache__quantity_unit_conversions_resolved",
    ]),
  );

  it("rejects an inactive product", async () => {
    const fx = await sharedFixture("edge");
    await expect(copyProduct(fx.context(), 19)).rejects.toThrow("Product does not exist");
  });
});

describe("getProductIdFromBarcode", () => {
  it.each([
    ["4000000000024", 1],
    ["flour-1kg", 8],
    ["grcy:p:12", 12],
    ["grcy:p:7:x", 7],
  ])("%s → %i", async (barcode, id) => {
    const fx = await sharedFixture("edge");
    expect(await getProductIdFromBarcode(fx.context(), barcode)).toBe(id);
  });

  it("rejects an unknown barcode", async () => {
    const fx = await sharedFixture("edge");
    await expect(getProductIdFromBarcode(fx.context(), "nope")).rejects.toThrow(
      "No product with barcode nope found",
    );
  });

  it("rejects a grocycode of another type", async () => {
    const fx = await sharedFixture("edge");
    await expect(getProductIdFromBarcode(fx.context(), "grcy:c:1")).rejects.toThrow(
      "Invalid Grocycode",
    );
  });
});
