// Owner WP: P2-09
import "server-only";

import type { Repository } from "@/server/contracts";
import { isNullOrEmpty, stored } from "@/server/services/products";

/**
 * Body of the triggers `shopping_list_defaults_INS` and `shopping_list_defaults_UPD` (identical
 * SQL): default an empty unit to the product's purchase unit, and a non-numeric amount to 0.
 * `repository` is the hook's raw repository (`ctx.repository`), so nested hooks fire.
 */
export async function applyShoppingListDefaults(repository: Repository, id: number): Promise<void> {
  // UPDATE shopping_list SET qu_id = (SELECT qu_id_purchase FROM products WHERE id = product_id)
  // WHERE IFNULL(qu_id, '') = '' AND id = NEW.id
  const row = await repository.findOne("shopping_list", { id });
  if (row && isNullOrEmpty(row.qu_id)) {
    const productId = stored(row.product_id);
    const product =
      productId === null ? null : await repository.findOne("products", { id: productId as never });
    await repository.update(
      "shopping_list",
      { id, qu_id: { $in: [null, ""] as never[] } },
      { qu_id: (product ? stored(product.qu_id_purchase) : null) as never },
    );
  }

  // UPDATE shopping_list SET amount = 0 WHERE TYPEOF(amount) NOT IN ('integer', 'real') AND id = NEW.id
  const current = await repository.findOne("shopping_list", { id });
  if (current && typeof stored(current.amount) !== "number") {
    await repository.update("shopping_list", { id }, (r) =>
      typeof stored(r.amount) === "number" ? {} : { amount: 0 },
    );
  }
}
