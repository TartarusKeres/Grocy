// Owner WP: P2-13
import "server-only";

import type { HookContext } from "@/server/contracts";

/**
 * Body of the triggers `default_start_date_when_empty_INS`/`_UPD`:
 * `UPDATE chores SET start_date = DATETIME('now', 'localtime') WHERE id = NEW.id AND
 * IFNULL(start_date, '') = ''`. The row is re-read, like the trigger's UPDATE does.
 */
export async function setDefaultStartDate(ctx: HookContext, id: number): Promise<void> {
  const chore = await ctx.repository.findById("chores", id);
  if (!chore) return;
  const start = chore.start_date as unknown;
  if (start !== null && start !== undefined && start !== "") return;
  await ctx.repository.update("chores", { id }, { start_date: ctx.clock.nowLocalString() });
}
