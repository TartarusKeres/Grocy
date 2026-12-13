// Owner WP: P2-05
// Legacy trigger `stock_next_use_UPD` on `stock_next_use`: INSTEAD OF UPDATE, fire order 1 (final definition in migrations/0200.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";

import { stockValues } from "./write-columns";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER stock_next_use_UPD INSTEAD OF UPDATE ON stock_next_use
// BEGIN
//   UPDATE stock
//   SET product_id = NEW.product_id,
//   amount = NEW.amount,
//   best_before_date = NEW.best_before_date,
//   purchased_date = NEW.purchased_date,
//   stock_id = NEW.stock_id,
//   price = NEW.price,
//   open = NEW.open,
//   opened_date = NEW.opened_date,
//   location_id = NEW.location_id,
//   shopping_location_id = NEW.shopping_location_id,
//   note = NEW.note
//   WHERE id = NEW.id;
// END

export const stock_next_use_UPD: TriggerHook<"stock_next_use", "UPDATE"> = {
  name: "stock_next_use_UPD",
  table: "stock_next_use",
  timing: "INSTEAD OF",
  event: "UPDATE",
  async run(ctx, NEW) {
    await ctx.repository.update("stock", { id: NEW.id } as never, stockValues(NEW) as never);
  },
};
