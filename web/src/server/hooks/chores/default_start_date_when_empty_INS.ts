// Owner WP: P2-13
// Legacy trigger `default_start_date_when_empty_INS` on `chores`: AFTER INSERT, fire order 1 (final definition in migrations/0164.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { setDefaultStartDate } from "@/server/services/chores/start-date";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER default_start_date_when_empty_INS AFTER INSERT ON chores
// BEGIN
//   UPDATE chores
//   SET start_date =  DATETIME('now', 'localtime')
//   WHERE id = NEW.id
//     AND IFNULL(start_date, '') = '';
// END

export const default_start_date_when_empty_INS: TriggerHook<"chores", "INSERT"> = {
  name: "default_start_date_when_empty_INS",
  table: "chores",
  timing: "AFTER",
  event: "INSERT",
  run: (ctx, NEW) => setDefaultStartDate(ctx, NEW.id),
};
