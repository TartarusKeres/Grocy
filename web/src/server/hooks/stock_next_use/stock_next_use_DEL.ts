// Owner WP: P2-05
// Legacy trigger `stock_next_use_DEL` on `stock_next_use`: INSTEAD OF DELETE, fire order 1 (final definition in migrations/0200.sql).
// Stub created by P1-02: Not implemented (WP P2-05)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER stock_next_use_DEL INSTEAD OF DELETE ON stock_next_use
// BEGIN
//   DELETE FROM stock
//   WHERE id = OLD.id;
// END

export const stock_next_use_DEL: TriggerHook<"stock_next_use", "DELETE"> = stubHook(
  { name: "stock_next_use_DEL", table: "stock_next_use", timing: "INSTEAD OF", event: "DELETE" },
  "P2-05",
);
