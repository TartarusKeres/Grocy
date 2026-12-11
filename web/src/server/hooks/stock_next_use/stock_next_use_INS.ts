// Owner WP: P2-05
// Legacy trigger `stock_next_use_INS` on `stock_next_use`: INSTEAD OF INSERT, fire order 1 (final definition in migrations/0200.sql).
// Stub created by P1-02: Not implemented (WP P2-05)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER stock_next_use_INS INSTEAD OF INSERT ON stock_next_use
// BEGIN
//   INSERT INTO stock
//     (product_id, amount, best_before_date, purchased_date, stock_id,
//     price, open, opened_date, location_id, shopping_location_id, note)
//   VALUES
//     (NEW.product_id, NEW.amount, NEW.best_before_date, NEW.purchased_date, NEW.stock_id,
//     NEW.price, NEW.open, NEW.opened_date, NEW.location_id, NEW.shopping_location_id, NEW.note);
// END

export const stock_next_use_INS: TriggerHook<"stock_next_use", "INSERT"> = stubHook(
  { name: "stock_next_use_INS", table: "stock_next_use", timing: "INSTEAD OF", event: "INSERT" },
  "P2-05",
);
