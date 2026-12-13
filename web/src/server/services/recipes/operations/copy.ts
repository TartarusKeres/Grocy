// Owner WP: P2-11
import "server-only";

import type { RequestContext } from "@/server/contracts";
import { withTransaction } from "@/server/db/transaction";
import { getTranslator } from "@/server/i18n";

import { assertRecipeExists, rawRepository } from "./shared";

const RECIPE_COLUMNS = [
  "description",
  "picture_file_name",
  "base_servings",
  "desired_servings",
  "not_check_shoppinglist",
  "type",
  "product_id",
] as const;

const POSITION_COLUMNS = [
  "product_id",
  "amount",
  "note",
  "qu_id",
  "only_check_single_unit_in_stock",
  "ingredient_group",
  "not_check_stock_fulfillment",
  "variable_amount",
  "price_factor",
] as const;

function pick(row: object, columns: readonly string[]) {
  return Object.fromEntries(columns.map((c) => [c, (row as Record<string, unknown>)[c] ?? null]));
}

/**
 * Port of RecipesService::CopyRecipe (services/RecipesService.php:152-167): copies the recipe as
 * "Copy of <name>" with its positions and nestings (the `INSERT … SELECT` column lists, so the
 * picture file is shared, not duplicated). Userfields are dropped (ADR-011). Returns the new id.
 * Runs in one transaction (legacy ran three separate statements).
 */
export async function copyRecipe(ctx: RequestContext, recipeId: number): Promise<number> {
  return withTransaction(async () => {
    await assertRecipeExists(ctx, recipeId);
    const repo = rawRepository(ctx);
    const recipe = (await repo.findById("recipes", recipeId))!;
    const name = getTranslator(ctx).__t("Copy of %s", String(recipe.name ?? ""));

    const newId = await repo.insert("recipes", {
      name,
      ...pick(recipe, RECIPE_COLUMNS),
    } as never);

    for (const position of await repo.find("recipes_pos", { recipe_id: recipeId })) {
      await repo.insert("recipes_pos", {
        recipe_id: newId,
        ...pick(position, POSITION_COLUMNS),
      } as never);
    }

    for (const nesting of await repo.find("recipes_nestings", { recipe_id: recipeId })) {
      await repo.insert("recipes_nestings", {
        recipe_id: newId,
        includes_recipe_id: nesting.includes_recipe_id,
        servings: nesting.servings,
      } as never);
    }

    return newId;
  });
}
