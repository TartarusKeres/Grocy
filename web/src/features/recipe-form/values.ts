// Owner WP: P5-14
/**
 * Pure logic of the recipe form and the ingredient form: ports of the amount column of
 * `views/recipeform.blade.php` and the request bodies of `recipeform.js` / `recipeposform.js`.
 */
import type { RecipePosRow, RecipeRow, ResolvedConversionRow } from "./types";

/** `objects/recipes` body fields of the recipe form (legacy `$('#recipe-form').serializeJSON()`). */
export interface RecipeFormValues {
  name: string;
  base_servings: number | null;
  not_check_shoppinglist: number;
  product_id: number | null;
  description: string | null;
}

export function initialRecipeValues(recipe: RecipeRow | null): RecipeFormValues {
  return {
    name: recipe?.name ?? "",
    base_servings: recipe ? recipe.base_servings : 1,
    not_check_shoppinglist: recipe?.not_check_shoppinglist ?? 0,
    product_id: recipe?.product_id ?? null,
    description: recipe?.description ?? "",
  };
}

export function recipeRequestBody(values: RecipeFormValues): Record<string, unknown> {
  return {
    name: values.name,
    base_servings: values.base_servings,
    not_check_shoppinglist: values.not_check_shoppinglist ? 1 : 0,
    product_id: values.product_id,
    description: values.description ?? "",
  };
}

/** Where "Save & continue" / "Save & return to recipes" go (legacy `data-location`). */
export function recipeSaveTarget(action: string, recipeId: number): string {
  return action === "return" ? `/recipes?recipe=${recipeId}` : `/recipe/${recipeId}`;
}

/**
 * Legacy amount column of the ingredients list: the stored stock amount converted to the
 * ingredient's unit by the product's resolved conversion `qu_id_stock → qu_id`, unless "Only check
 * if any amount is in stock" is set. A non-numeric stored amount counts as 0.
 */
export function ingredientListAmount(
  pos: Pick<RecipePosRow, "amount" | "qu_id" | "only_check_single_unit_in_stock" | "product_id">,
  quIdStock: number | null,
  conversions: readonly ResolvedConversionRow[],
): number {
  const amount = Number.isFinite(Number(pos.amount)) ? Number(pos.amount) : 0;
  if (pos.only_check_single_unit_in_stock !== 0) return amount;
  const conversion = conversions.find(
    (c) =>
      c.product_id === pos.product_id && c.from_qu_id === quIdStock && c.to_qu_id === pos.qu_id,
  );
  return conversion && conversion.factor !== null ? amount * conversion.factor : amount;
}

/** The ingredient form (`recipeposform`) fields. */
export interface IngredientFormValues {
  product_id: number | null;
  only_check_single_unit_in_stock: number;
  display_amount: number | null;
  qu_id: number | null;
  amount: number | null;
  variable_amount: string;
  round_up: number;
  not_check_stock_fulfillment: number;
  ingredient_group: string;
  note: string;
  price_factor: number | null;
}

/**
 * Initial values. Edit mode shows the stored stock amount in the ingredient's unit (legacy
 * productamountpicker initial value × factor; factor 1 in "any unit" mode). The fulfillment
 * checkbox is also checked when the product disables it for recipes.
 */
export function initialIngredientValues(
  pos: RecipePosRow | null,
  productNotCheck: boolean,
  displayFactor: number,
  decimals: number,
): IngredientFormValues {
  if (!pos) {
    return {
      product_id: null,
      only_check_single_unit_in_stock: 0,
      display_amount: 1,
      qu_id: null,
      amount: null,
      variable_amount: "",
      round_up: 0,
      not_check_stock_fulfillment: 0,
      ingredient_group: "",
      note: "",
      price_factor: 1,
    };
  }
  const factor = pos.only_check_single_unit_in_stock ? 1 : displayFactor;
  return {
    product_id: pos.product_id,
    only_check_single_unit_in_stock: pos.only_check_single_unit_in_stock ? 1 : 0,
    display_amount: Number((pos.amount * factor).toFixed(Math.max(decimals, 0))),
    qu_id: pos.qu_id,
    amount: pos.amount,
    variable_amount: pos.variable_amount ?? "",
    round_up: pos.round_up ? 1 : 0,
    not_check_stock_fulfillment: pos.not_check_stock_fulfillment || productNotCheck ? 1 : 0,
    ingredient_group: pos.ingredient_group ?? "",
    note: pos.note ?? "",
    price_factor: pos.price_factor,
  };
}

/** `objects/recipes_pos` body (legacy: the serialized form without `display_amount`). */
export function ingredientRequestBody(
  values: IngredientFormValues,
  recipeId: number,
  priceTracking: boolean,
): Record<string, unknown> {
  return {
    recipe_id: recipeId,
    product_id: values.product_id,
    only_check_single_unit_in_stock: values.only_check_single_unit_in_stock ? 1 : 0,
    amount: values.amount,
    qu_id: values.qu_id,
    variable_amount: values.variable_amount,
    round_up: values.round_up ? 1 : 0,
    not_check_stock_fulfillment: values.not_check_stock_fulfillment ? 1 : 0,
    ingredient_group: values.ingredient_group,
    note: values.note,
    price_factor: priceTracking ? values.price_factor : 1,
  };
}
