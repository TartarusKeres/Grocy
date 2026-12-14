// Owner WP: P5-14
/** Data of the recipe form, ingredient form and their sections (ADR-011: no userfields). */
import type { FormatOptions } from "@/lib/format";

export interface NamedRow {
  readonly id: number;
  readonly name: string;
}

export interface QuantityUnitRef extends NamedRow {
  readonly name_plural: string | null;
}

/** Row of `quantity_unit_conversions_resolved` (the amount picker's input). */
export interface ResolvedConversionRow {
  readonly product_id: number | null;
  readonly from_qu_id: number | null;
  readonly to_qu_id: number | null;
  readonly to_qu_name: string | null;
  readonly to_qu_name_plural: string | null;
  readonly factor: number | null;
}

/** A product as the pickers and the ingredient list need it (`products_view`). */
export interface RecipeFormProduct extends NamedRow {
  readonly barcodes: string | null;
  readonly qu_id_stock: number | null;
  readonly not_check_stock_fulfillment_for_recipes: number;
}

export interface RecipeRow {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly picture_file_name: string | null;
  readonly base_servings: number;
  readonly not_check_shoppinglist: number;
  readonly product_id: number | null;
}

export interface RecipePosRow {
  readonly id: number;
  readonly recipe_id: number;
  readonly product_id: number;
  /** In the product's stock unit. */
  readonly amount: number;
  readonly note: string | null;
  readonly qu_id: number | null;
  readonly only_check_single_unit_in_stock: number;
  readonly ingredient_group: string | null;
  readonly not_check_stock_fulfillment: number;
  readonly variable_amount: string | null;
  readonly price_factor: number;
  readonly round_up: number;
}

/** One line of the "Ingredients list" table. */
export interface IngredientListRow {
  readonly id: number;
  readonly product_id: number;
  readonly product_name: string;
  /** In the ingredient's unit (legacy: stock amount × the resolved conversion factor). */
  readonly amount: number;
  readonly qu_name: string;
  readonly qu_name_plural: string | null;
  /** Shown instead of the amount when not empty. */
  readonly variable_amount: string | null;
  readonly note: string | null;
  readonly ingredient_group: string | null;
}

export interface NestingListRow {
  readonly id: number;
  readonly includes_recipe_id: number;
  readonly recipe_name: string;
  readonly servings: number;
}

export interface RecipeFormFlags {
  readonly stock: boolean;
  readonly priceTracking: boolean;
}

export interface RecipeFormData {
  /** `null` in create mode (`/recipe/new`). */
  readonly recipe: RecipeRow | null;
  readonly products: readonly RecipeFormProduct[];
  /** Recipes of type `normal` (the included recipe picker). */
  readonly recipes: readonly NamedRow[];
  readonly ingredients: readonly IngredientListRow[];
  readonly nestings: readonly NestingListRow[];
  readonly formatOptions: FormatOptions;
}

export interface IngredientFormData {
  readonly recipe: NamedRow;
  /** `null` in create mode (`/recipe/{id}/pos/new`). */
  readonly ingredient: RecipePosRow | null;
  readonly products: readonly RecipeFormProduct[];
  readonly quantityUnits: readonly QuantityUnitRef[];
  readonly conversions: readonly ResolvedConversionRow[];
  readonly flags: RecipeFormFlags;
}
