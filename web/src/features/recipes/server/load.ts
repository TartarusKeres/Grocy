// Owner WP: P5-13
import "server-only";

/**
 * Server-side read of the recipes overview: port of `RecipesController::Overview`. Values are
 * converted to plain numbers/strings for the client; userfields are dropped (ADR-011).
 */
import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getFormatOptions } from "@/server/i18n";
import {
  computeRecipesNestingsResolved,
  getRecipesPosResolved,
  getRecipesResolved,
} from "@/server/services/recipes/resolution";

import { recipeStatus } from "../status";
import type {
  IngredientLine,
  MealPlanSection,
  MissingProduct,
  RecipeDetail,
  RecipeListRow,
  RecipesOverviewData,
} from "../types";

type Row = Record<string, unknown>;

function num(value: unknown): number {
  return typeof value === "number" ? value : Number(value ?? 0) || 0;
}

function numOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function strOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === "" ? null : String(value);
}

/** Legacy `BoolVal` of a user setting. */
function boolSetting(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") return ["1", "true"].includes(value.toLowerCase());
  return false;
}

/** SQLite `COLLATE NOCASE` (ASCII case folding), ties by id. */
function byNameNoCase(a: Row, b: Row): number {
  const x = String(a.name ?? "").replace(/[A-Z]/g, (c) => c.toLowerCase());
  const y = String(b.name ?? "").replace(/[A-Z]/g, (c) => c.toLowerCase());
  return x < y ? -1 : x > y ? 1 : num(a.id) - num(b.id);
}

/** Legacy picture URL (`/api/files/recipepictures/<base64 name>?force_serve_as=picture`). */
export function recipePictureUrl(fileName: unknown, bestFitWidth?: number): string | null {
  const name = strOrNull(fileName);
  if (name === null) return null;
  const encoded = Buffer.from(name, "utf8").toString("base64");
  const fit = bestFitWidth === undefined ? "" : `&best_fit_width=${bestFitWidth}`;
  return `/api/files/recipepictures/${encodeURIComponent(encoded)}?force_serve_as=picture${fit}`;
}

/** `?recipe=` as an integer id, else `null`. */
export function parseRecipeParam(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined || !/^-?\d+$/.test(value.trim())) return null;
  return Number(value);
}

/** Stable sort by `ingredient_group ASC` (SQLite: NULL first, binary text order). */
function byIngredientGroup(a: Row, b: Row): number {
  const x = strOrNull(a.ingredient_group);
  const y = strOrNull(b.ingredient_group);
  if (x === y) return 0;
  if (x === null) return -1;
  if (y === null) return 1;
  return x < y ? -1 : 1;
}

/** Port of `RecipesController::Overview` (`selectedRecipeId` = `?recipe=`, else the first recipe). */
export async function loadRecipesOverview(
  ctx: RequestContext,
  selectedRecipeId: number | null,
): Promise<RecipesOverviewData> {
  const repo = createRepository(ctx, { raw: true });
  const allRecipes = (await repo.find("recipes")) as unknown as Row[];
  const recipes = allRecipes.filter((r) => r.type === "normal").sort(byNameNoCase);

  const resolved = new Map<number, Row>();
  for (const row of (await getRecipesResolved(ctx)) as unknown as Row[]) {
    if (num(row.recipe_id) > 0) resolved.set(num(row.recipe_id), row);
  }

  const list: RecipeListRow[] = recipes.map((recipe) => {
    const r = resolved.get(num(recipe.id)) ?? {};
    return {
      id: num(recipe.id),
      name: String(recipe.name ?? ""),
      desired_servings: numOrNull(recipe.desired_servings),
      picture_url: recipePictureUrl(recipe.picture_file_name, 400),
      due_score: num(r.due_score),
      status: recipeStatus(r.need_fulfilled, r.need_fulfilled_with_shopping_list),
      missing_products_count: num(r.missing_products_count),
      product_names: String(r.product_names_comma_separated ?? ""),
    };
  });

  const selected =
    selectedRecipeId === null
      ? (recipes[0] ?? null)
      : (allRecipes.find((r) => num(r.id) === selectedRecipeId) ?? null);

  const [sections, settings, formatOptions] = await Promise.all([
    loadMealPlanSections(ctx),
    loadSettings(ctx),
    getFormatOptions(ctx),
  ]);
  const base = { recipes: list, mealPlanSections: sections, settings, formatOptions };
  if (selected === null) {
    return { ...base, selectedId: null, details: [], missingProducts: [] };
  }
  const selectedId = num(selected.id);

  // Included recipes (recipes_nestings_resolved), by name.
  const nestings = (await computeRecipesNestingsResolved(repo)) as unknown as Row[];
  const includedIds = new Set(
    nestings
      .filter((n) => num(n.recipe_id) === selectedId && num(n.includes_recipe_id) !== selectedId)
      .map((n) => num(n.includes_recipe_id)),
  );
  const subRecipes = allRecipes.filter((r) => includedIds.has(num(r.id))).sort(byNameNoCase);
  const shown = [selected, ...subRecipes];

  const positions = (await getRecipesPosResolved(ctx)) as unknown as Row[];
  const selectedPositions = positions.filter((p) => num(p.recipe_id) === selectedId);
  const products = new Map<number, Row>();
  for (const p of (await repo.find("products")) as unknown as Row[]) products.set(num(p.id), p);
  const units = new Map<number, Row>();
  for (const u of (await repo.find("quantity_units")) as unknown as Row[]) units.set(num(u.id), u);
  const conversions = (await repo.find(
    "cache__quantity_unit_conversions_resolved",
  )) as unknown as Row[];

  const unitName = (quId: unknown, amount: number): string => {
    const unit = units.get(num(quId));
    if (!unit) return "";
    const singular = String(unit.name ?? "");
    const plural = strOrNull(unit.name_plural) ?? singular;
    return Math.abs(amount) === 1 ? singular : plural;
  };

  const ingredientLine = (pos: Row, recipeId: number): IngredientLine => {
    let recipeAmount = num(pos.recipe_amount);
    let missingAmount = num(pos.missing_amount);
    if (recipeId !== selectedId) {
      // Amounts of an included recipe come from the selected recipe's nested position.
      const nested = selectedPositions.find(
        (p) => num(p.recipe_pos_id) === num(pos.recipe_pos_id) && num(p.is_nested_recipe_pos) === 1,
      );
      recipeAmount = num(nested?.recipe_amount);
      missingAmount = num(nested?.missing_amount);
    }
    const productId = num(pos.product_id);
    const product = products.get(productId) ?? {};
    const conversion = conversions.find(
      (c) =>
        numOrNull(c.product_id) === productId &&
        num(c.from_qu_id) === num(product.qu_id_stock) &&
        num(c.to_qu_id) === num(pos.qu_id),
    );
    if (conversion && num(pos.only_check_single_unit_in_stock) === 0) {
      recipeAmount = recipeAmount * num(conversion.factor);
    }
    // Status of the line as part of the selected recipe (legacy looks it up by recipe_pos_id).
    const own = selectedPositions.find((p) => num(p.recipe_pos_id) === num(pos.id)) ?? {};
    const effectiveId = num(pos.product_id_effective);
    const stockAmount = num(pos.stock_amount);
    return {
      recipe_pos_id: num(pos.recipe_pos_id),
      product_id: productId,
      product_name: String(product.name ?? ""),
      product_active: num(pos.product_active) !== 0,
      effective_product_name:
        effectiveId !== productId ? String(products.get(effectiveId)?.name ?? "") : null,
      ingredient_group: strOrNull(pos.ingredient_group),
      product_group: strOrNull(pos.product_group),
      amount: recipeAmount,
      unit_name: unitName(pos.qu_id, recipeAmount),
      variable_amount: strOrNull(pos.recipe_variable_amount),
      note: strOrNull(pos.note),
      due_score: num(pos.due_score),
      status: recipeStatus(own.need_fulfilled, own.need_fulfilled_with_shopping_list),
      stock_amount: stockAmount,
      stock_unit_name: unitName(product.qu_id_stock, stockAmount),
      missing_amount: missingAmount,
      amount_on_shopping_list: num(pos.amount_on_shopping_list),
      costs: numOrNull(pos.costs),
      calories: numOrNull(pos.calories),
    };
  };

  const details: RecipeDetail[] = shown.map((recipe) => {
    const id = num(recipe.id);
    const r = resolved.get(id) ?? {};
    const own = positions
      .filter((p) => num(p.recipe_id) === id && num(p.is_nested_recipe_pos) === 0)
      .sort(byIngredientGroup);
    return {
      id,
      name: String(recipe.name ?? ""),
      picture_url: recipePictureUrl(recipe.picture_file_name),
      description: strOrNull(recipe.description),
      desired_servings: numOrNull(recipe.desired_servings),
      calories: numOrNull(r.calories),
      costs: numOrNull(r.costs),
      prices_incomplete: num(r.prices_incomplete) !== 0,
      need_fulfilled_with_shopping_list: num(r.need_fulfilled_with_shopping_list) === 1,
      ingredients: own.map((pos) => ingredientLine(pos, id)),
    };
  });

  const missingProducts: MissingProduct[] = selectedPositions
    .filter((p) => num(p.missing_amount) > 0)
    .map((p) => ({
      product_id: num(p.product_id),
      name: String(products.get(num(p.product_id))?.name ?? ""),
    }));

  return { ...base, selectedId, details, missingProducts };
}

async function loadMealPlanSections(ctx: RequestContext): Promise<MealPlanSection[]> {
  const rows = (await createRepository(ctx).find("meal_plan_sections")) as unknown as Row[];
  return rows
    .sort((a, b) => num(a.sort_number) - num(b.sort_number) || num(a.id) - num(b.id))
    .map((row) => ({ id: num(row.id), name: String(row.name ?? "") }));
}

async function loadSettings(ctx: RequestContext) {
  const [sideBySide, checkbox, groupByProductGroup] = await Promise.all([
    ctx.userSettings.get("recipes_show_list_side_by_side"),
    ctx.userSettings.get("recipes_show_ingredient_checkbox"),
    ctx.userSettings.get("recipe_ingredients_group_by_product_group"),
  ]);
  return {
    showListSideBySide: boolSetting(sideBySide),
    showIngredientCheckbox: boolSetting(checkbox),
    groupByProductGroup: boolSetting(groupByProductGroup),
  };
}
