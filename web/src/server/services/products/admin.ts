// Owner WP: P2-04
import "server-only";

import {
  NotFoundError,
  TABLE_SCHEMA,
  ValidationError,
  type InsertValues,
  type RequestContext,
} from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";
import { productIdFromGrocycode } from "@/server/services/grocycode";
import { compareStored, findConversion } from "@/server/services/quantity-units";

import { sqlMultiply, stored } from "./sql";

/** `StockService::ProductExists`: an active product with this id. */
async function productExists(ctx: RequestContext, productId: number): Promise<boolean> {
  return (await createRepository(ctx).count("products", { id: productId, active: 1 })) > 0;
}

/** SQLite `COLLATE NOCASE`: folds ASCII letters only. */
function foldAsciiCase(text: string): string {
  return text.replace(/[A-Z]/g, (c) => c.toLowerCase());
}

/**
 * Port of `StockService::GetProductIdFromBarcode`: a product grocycode's id, else the product of
 * the first barcode (id order) equal to `barcode` ignoring ASCII case.
 */
export async function getProductIdFromBarcode(
  ctx: RequestContext,
  barcode: string,
): Promise<number> {
  const fromGrocycode = productIdFromGrocycode(barcode);
  if (fromGrocycode !== null) return fromGrocycode;

  const wanted = foldAsciiCase(barcode);
  const barcodes = await createRepository(ctx).find("product_barcodes");
  const match = barcodes.find(
    (pb) => typeof pb.barcode === "string" && foldAsciiCase(pb.barcode) === wanted,
  );
  if (!match) {
    // services/StockService.php:868
    throw new NotFoundError(`No product with barcode ${barcode} found`);
  }
  return match.product_id;
}

/**
 * Port of `StockService::MergeProducts`: moves everything of `productIdToRemove` to
 * `productIdToKeep` (amounts converted with the cached stock unit conversion of the removed
 * product, factor 1 when none), then deletes it. One transaction.
 */
export async function mergeProducts(
  ctx: RequestContext,
  productIdToKeep: number,
  productIdToRemove: number,
): Promise<void> {
  // services/StockService.php:1718-1731 (single-quoted PHP: the `$` is literal)
  if (!(await productExists(ctx, productIdToKeep))) {
    throw new NotFoundError("$productIdToKeep does not exist or is inactive");
  }
  if (!(await productExists(ctx, productIdToRemove))) {
    throw new NotFoundError("$productIdToRemove does not exist or is inactive");
  }
  if (productIdToKeep === productIdToRemove) {
    throw new ValidationError("$productIdToKeep cannot equal $productIdToRemove");
  }

  await withTransaction(async () => {
    const repo = createRepository(ctx, { raw: true });
    const keep = await repo.findById("products", productIdToKeep);
    const remove = await repo.findById("products", productIdToRemove);
    const conversion = await findConversion(
      ctx,
      productIdToRemove,
      remove?.qu_id_stock as number,
      keep?.qu_id_stock as number,
    );
    const factor = conversion ? conversion.factor : 1.0;
    const where = { product_id: productIdToRemove } as never;
    const moved = { product_id: productIdToKeep } as never;

    await repo.update("stock", where, (row) => ({
      product_id: productIdToKeep,
      amount: sqlMultiply(row.amount, factor) as never,
    }));
    await repo.update("stock_log", where, (row) => ({
      product_id: productIdToKeep,
      amount: sqlMultiply(row.amount, factor) as never,
    }));
    await repo.update("product_barcodes", where, moved);
    await repo.update("quantity_unit_conversions", where, moved);
    await repo.update("recipes_pos", where, (row) => ({
      product_id: productIdToKeep,
      amount: sqlMultiply(row.amount, factor) as never,
    }));
    await repo.update("recipes", where, moved);
    await repo.update("meal_plan", where, (row) => ({
      product_id: productIdToKeep,
      product_amount: sqlMultiply(row.product_amount, factor),
    }));
    await repo.update("shopping_list", where, (row) => ({
      product_id: productIdToKeep,
      amount: sqlMultiply(row.amount, factor) as never,
    }));
    await repo.delete("products", { id: productIdToRemove });
  });
}

/** The columns `CopyProduct` copies (all but `id` and `name`), in legacy order. */
const COPIED_COLUMNS = TABLE_SCHEMA.products
  .map((c) => c.name)
  .filter((name) => name !== "id" && name !== "name");

/**
 * Port of `StockService::CopyProduct`: inserts "Copy of <name>" with every other column copied,
 * replaces the conversions the product triggers created with the source product's own ones (one per
 * unit pair: the reverse is created by a trigger) and returns the new id. One transaction (legacy
 * ran three separate statements).
 */
export async function copyProduct(ctx: RequestContext, productId: number): Promise<number> {
  if (!(await productExists(ctx, productId))) {
    // services/StockService.php:1794
    throw new NotFoundError("Product does not exist");
  }

  return withTransaction(async () => {
    const repo = createRepository(ctx, { raw: true });
    const source = (await repo.findById("products", productId)) as unknown as Record<
      string,
      unknown
    >;
    const values: Record<string, unknown> = { name: `Copy of ${String(source.name)}` };
    for (const column of COPIED_COLUMNS) values[column] = source[column];
    const newId = await repo.insert("products", values as InsertValues<"products">);

    // First delete maybe auto created (by triggers on "products") product specific QU conversions
    await repo.delete("quantity_unit_conversions", { product_id: newId });

    const conversions = await repo.find("quantity_unit_conversions", { product_id: productId });
    const lower = (a: unknown, b: unknown) =>
      compareStored(stored(a), stored(b)) <= 0 ? stored(a) : stored(b);
    const upper = (a: unknown, b: unknown) =>
      compareStored(stored(a), stored(b)) >= 0 ? stored(a) : stored(b);
    for (const q of conversions) {
      const firstOfPair = conversions.find(
        (q2) =>
          compareStored(lower(q2.from_qu_id, q2.to_qu_id), lower(q.from_qu_id, q.to_qu_id)) === 0 &&
          compareStored(upper(q2.from_qu_id, q2.to_qu_id), upper(q.from_qu_id, q.to_qu_id)) === 0,
      );
      if (firstOfPair?.id !== q.id) continue;
      await repo.insert("quantity_unit_conversions", {
        product_id: newId,
        from_qu_id: q.from_qu_id,
        to_qu_id: q.to_qu_id,
        factor: q.factor,
      });
    }
    return newId;
  });
}
