// Owner WP: P1-06
// Legacy table `battery_charge_cycles` (last CREATE in migrations/0137.sql); columns: TABLE_SCHEMA.battery_charge_cycles in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const battery_charge_cycles: LegacyModel<"battery_charge_cycles"> = stubModel(
  "battery_charge_cycles",
  "P1-06",
);
