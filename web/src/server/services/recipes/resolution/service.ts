// Owner WP: P2-10
import "server-only";

import type { ReadModelQueryOptions, RequestContext, ViewRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import type { VolatileStatusInput } from "@/server/services/stock/queries";
import { applyReadModelOptions } from "@/server/auth/permission-views";

import { computeRecipesPosResolved, computeRecipesResolved } from "./views";

/** The `products_volatile_status` inputs (current local time, the user's due-soon days). */
export async function volatileStatusInput(ctx: RequestContext): Promise<VolatileStatusInput> {
  return {
    now: ctx.clock.nowLocalString(),
    dueSoonDays: await ctx.userSettings.get("stock_due_soon_days"),
  };
}

/** Port of RecipesService::GetRecipesPosResolved (`SELECT * FROM recipes_pos_resolved`). */
export async function getRecipesPosResolved(
  ctx: RequestContext,
): Promise<ViewRow<"recipes_pos_resolved">[]> {
  const rows = await computeRecipesPosResolved(
    createRepository(ctx, { raw: true }),
    await volatileStatusInput(ctx),
  );
  return rows as unknown as ViewRow<"recipes_pos_resolved">[];
}

/** Port of RecipesService::GetRecipesResolved (`customWhere` = `options.where` / `query`). */
export async function getRecipesResolved(
  ctx: RequestContext,
  options?: ReadModelQueryOptions<ViewRow<"recipes_resolved">>,
): Promise<ViewRow<"recipes_resolved">[]> {
  const rows = await computeRecipesResolved(
    createRepository(ctx, { raw: true }),
    await volatileStatusInput(ctx),
  );
  return applyReadModelOptions(
    "recipes_resolved",
    rows as unknown as ViewRow<"recipes_resolved">[],
    options,
  );
}
