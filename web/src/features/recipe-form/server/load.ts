// Owner WP: P5-14
import "server-only";

/**
 * Server-side reads of the recipe pages: ports of `RecipesController::RecipeEditForm` and
 * `RecipePosEditForm` (ADR-011: no userfields). Reads go through the repository (`''` as `null`).
 */
import type { RequestContext, TableName } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getFormatOptions } from "@/server/i18n";
import { quantity_unit_conversions_resolved } from "@/server/readmodels/quantity_unit_conversions_resolved";

import type {
  IngredientFormData,
  IngredientListRow,
  NamedRow,
  NestingListRow,
  QuantityUnitRef,
  RecipeFormData,
  RecipeFormFlags,
  RecipeFormProduct,
  RecipePosRow,
  RecipeRow,
  ResolvedConversionRow,
} from "../types";
import { ingredientListAmount } from "../values";

type Row = Record<string, unknown>;

function num(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  return Number.isNaN(n) ? fallback : n;
}

function numOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function strOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === "" ? null : String(value);
}

/** SQLite `ORDER BY name COLLATE NOCASE` (ASCII case folding), ties by id. */
function byNameNoCase(a: NamedRow, b: NamedRow): number {
  const x = a.name.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const y = b.name.replace(/[A-Z]/g, (c) => c.toLowerCase());
  if (x < y) return -1;
  if (x > y) return 1;
  return a.id - b.id;
}

async function rows(ctx: RequestContext, table: TableName, filter?: Row): Promise<Row[]> {
  return (await createRepository(ctx).find(table, filter)) as unknown as Row[];
}

/** Legacy page argument: `new` or an integer id; anything else is not found. */
export function parseRecipeArgument(raw: string): number | "new" | null {
  if (raw === "new") return "new";
  const n = Number(raw);
  return raw.trim() !== "" && Number.isInteger(n) ? n : null;
}

function readFlags(ctx: RequestContext): RecipeFormFlags {
  return {
    stock: ctx.config.isFeatureEnabled("STOCK"),
    priceTracking: ctx.config.isFeatureEnabled("STOCK_PRICE_TRACKING"),
  };
}

function toRecipeRow(row: Row): RecipeRow {
  return {
    id: num(row.id),
    name: String(row.name ?? ""),
    description: strOrNull(row.description),
    picture_file_name: strOrNull(row.picture_file_name),
    base_servings: num(row.base_servings, 1),
    not_check_shoppinglist: num(row.not_check_shoppinglist),
    product_id: numOrNull(row.product_id),
  };
}

function toRecipePosRow(row: Row): RecipePosRow {
  return {
    id: num(row.id),
    recipe_id: num(row.recipe_id),
    product_id: num(row.product_id),
    amount: num(row.amount),
    note: strOrNull(row.note),
    qu_id: numOrNull(row.qu_id),
    only_check_single_unit_in_stock: num(row.only_check_single_unit_in_stock),
    ingredient_group: strOrNull(row.ingredient_group),
    not_check_stock_fulfillment: num(row.not_check_stock_fulfillment),
    variable_amount: strOrNull(row.variable_amount),
    price_factor: num(row.price_factor, 1),
    round_up: num(row.round_up),
  };
}

/** `products_view` ordered by name (NOCASE), optionally only active ones. */
async function loadProducts(
  ctx: RequestContext,
  onlyActive: boolean,
): Promise<RecipeFormProduct[]> {
  const [products, barcodeRows] = await Promise.all([
    rows(ctx, "products", onlyActive ? { active: 1 } : undefined),
    rows(ctx, "product_barcodes"),
  ]);
  const barcodes = new Map<number, string[]>();
  for (const b of barcodeRows) {
    const code = strOrNull(b.barcode);
    if (code) barcodes.set(num(b.product_id), [...(barcodes.get(num(b.product_id)) ?? []), code]);
  }
  return products
    .map((p) => ({
      id: num(p.id),
      name: String(p.name ?? ""),
      barcodes: barcodes.get(num(p.id))?.join(",") ?? null,
      qu_id_stock: numOrNull(p.qu_id_stock),
      not_check_stock_fulfillment_for_recipes: num(p.not_check_stock_fulfillment_for_recipes),
    }))
    .sort(byNameNoCase);
}

async function loadQuantityUnits(ctx: RequestContext): Promise<QuantityUnitRef[]> {
  return (await rows(ctx, "quantity_units"))
    .map((u) => ({
      id: num(u.id),
      name: String(u.name ?? ""),
      name_plural: strOrNull(u.name_plural),
    }))
    .sort(byNameNoCase);
}

async function loadConversions(ctx: RequestContext): Promise<ResolvedConversionRow[]> {
  const result = (await quantity_unit_conversions_resolved.query(ctx)) as unknown as Row[];
  return result.map((r) => ({
    product_id: numOrNull(r.product_id),
    from_qu_id: numOrNull(r.from_qu_id),
    to_qu_id: numOrNull(r.to_qu_id),
    to_qu_name: strOrNull(r.to_qu_name),
    to_qu_name_plural: strOrNull(r.to_qu_name_plural),
    factor: numOrNull(r.factor),
  }));
}

/** Port of `RecipesController::RecipeEditForm`; `null` when the recipe does not exist. */
export async function loadRecipeFormData(
  ctx: RequestContext,
  id: number | "new",
): Promise<RecipeFormData | null> {
  let recipe: RecipeRow | null = null;
  if (id !== "new") {
    const row = (await createRepository(ctx).findById("recipes", id)) as unknown as Row | null;
    if (!row) return null;
    recipe = toRecipeRow(row);
  }
  const [products, recipeRows, formatOptions] = await Promise.all([
    loadProducts(ctx, false),
    rows(ctx, "recipes", { type: "normal" }),
    getFormatOptions(ctx),
  ]);
  const recipes = recipeRows
    .map((r) => ({ id: num(r.id), name: String(r.name ?? "") }))
    .sort(byNameNoCase);

  let ingredients: IngredientListRow[] = [];
  let nestings: NestingListRow[] = [];
  if (recipe) {
    const [posRows, nestingRows, units, conversions] = await Promise.all([
      rows(ctx, "recipes_pos", { recipe_id: recipe.id }),
      rows(ctx, "recipes_nestings", { recipe_id: recipe.id }),
      loadQuantityUnits(ctx),
      loadConversions(ctx),
    ]);
    const productById = new Map(products.map((p) => [p.id, p]));
    const unitById = new Map(units.map((u) => [u.id, u]));
    ingredients = posRows.map((raw) => {
      const pos = toRecipePosRow(raw);
      const product = productById.get(pos.product_id);
      const unit = pos.qu_id === null ? undefined : unitById.get(pos.qu_id);
      return {
        id: pos.id,
        product_id: pos.product_id,
        product_name: product?.name ?? "",
        amount: ingredientListAmount(pos, product?.qu_id_stock ?? null, conversions),
        qu_name: unit?.name ?? "",
        qu_name_plural: unit?.name_plural ?? null,
        variable_amount: pos.variable_amount,
        note: pos.note,
        ingredient_group: pos.ingredient_group,
      };
    });
    const allRecipes = new Map(
      (await rows(ctx, "recipes")).map((r) => [num(r.id), String(r.name ?? "")]),
    );
    nestings = nestingRows.map((n) => ({
      id: num(n.id),
      includes_recipe_id: num(n.includes_recipe_id),
      recipe_name: allRecipes.get(num(n.includes_recipe_id)) ?? "",
      servings: num(n.servings, 1),
    }));
  }
  return { recipe, products, recipes, ingredients, nestings, formatOptions };
}

/**
 * Port of `RecipesController::RecipePosEditForm`; `null` when the recipe or the ingredient does
 * not exist (or the ingredient belongs to another recipe). Create mode offers active products only.
 */
export async function loadIngredientFormData(
  ctx: RequestContext,
  recipeId: number,
  posId: number | "new",
): Promise<IngredientFormData | null> {
  const repo = createRepository(ctx);
  const recipeRow = (await repo.findById("recipes", recipeId)) as unknown as Row | null;
  if (!recipeRow) return null;
  let ingredient: RecipePosRow | null = null;
  if (posId !== "new") {
    const row = (await repo.findById("recipes_pos", posId)) as unknown as Row | null;
    if (!row || num(row.recipe_id) !== recipeId) return null;
    ingredient = toRecipePosRow(row);
  }
  const [products, quantityUnits, conversions] = await Promise.all([
    loadProducts(ctx, ingredient === null),
    loadQuantityUnits(ctx),
    loadConversions(ctx),
  ]);
  return {
    recipe: { id: num(recipeRow.id), name: String(recipeRow.name ?? "") },
    ingredient,
    products,
    quantityUnits,
    conversions,
    flags: readFlags(ctx),
  };
}
