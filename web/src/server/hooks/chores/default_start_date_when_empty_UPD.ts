// Owner WP: P2-13
// Legacy trigger `default_start_date_when_empty_UPD` on `chores`: AFTER UPDATE, fire order 1 (final definition in migrations/0164.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { setDefaultStartDate } from "@/server/services/chores/start-date";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER default_start_date_when_empty_UPD AFTER UPDATE ON chores
// BEGIN
//   UPDATE chores
//   SET start_date =  DATETIME('now', 'localtime')
//   WHERE id = NEW.id
//     AND IFNULL(start_date, '') = '';
// END

export const default_start_date_when_empty_UPD: TriggerHook<"chores", "UPDATE"> = {
  name: "default_start_date_when_empty_UPD",
  table: "chores",
  timing: "AFTER",
  event: "UPDATE",
  run: (ctx, NEW) => setDefaultStartDate(ctx, NEW.id),
};
