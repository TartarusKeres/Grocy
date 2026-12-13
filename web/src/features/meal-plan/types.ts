// Owner WP: P5-15
/** Plain, serialisable rows the meal plan pages pass from the server to client components. */

/** A `meal_plan_sections` row. Id −1 is the built-in unnamed section. */
export interface MealPlanSectionRow {
  readonly id: number;
  readonly name: string;
  readonly sort_number: number | null;
  readonly time_info: string | null;
}

export type MealPlanEntryType = "recipe" | "product" | "note";

/** A `meal_plan` row. */
export interface MealPlanEntryRow {
  readonly id: number;
  readonly day: string;
  readonly type: MealPlanEntryType;
  readonly recipe_id: number | null;
  readonly recipe_servings: number;
  readonly note: string | null;
  readonly product_id: number | null;
  readonly product_amount: number;
  readonly product_qu_id: number | null;
  readonly done: number;
  readonly section_id: number;
}

/** What an entry card shows about its recipe (the normal recipe and its shadow recipe resolved). */
export interface MealPlanRecipeInfo {
  readonly id: number;
  readonly name: string;
  readonly type: string;
  readonly base_servings: number;
  readonly picture_file_name: string | null;
  /** Id of the internal shadow recipe (`<day>#<entry id>`), consumed by "Consume". */
  readonly shadowRecipeId: number | null;
  readonly needFulfilled: boolean;
  readonly needFulfilledWithShoppingList: boolean;
  /** Costs of the shadow recipe (all servings of the entry). */
  readonly costs: number | null;
  /** Calories of the shadow recipe (all servings of the entry). */
  readonly calories: number | null;
}

/** What an entry card shows about its product (port of the used `GetProductDetails` fields). */
export interface MealPlanProductInfo {
  readonly id: number;
  readonly name: string;
  readonly picture_file_name: string | null;
  readonly calories: number | null;
  readonly last_price: number | null;
  readonly stock_amount_aggregated: number;
  readonly qu_stock: { readonly id: number; readonly name: string; readonly name_plural: string };
}

/** One card on the meal plan. */
export interface MealPlanEntryView {
  readonly entry: MealPlanEntryRow;
  readonly recipe: MealPlanRecipeInfo | null;
  readonly product: MealPlanProductInfo | null;
}

/** Costs and calories of an internal (day or week) recipe. */
export interface MealPlanSummary {
  readonly recipeId: number;
  readonly name: string;
  readonly type: string;
  readonly costs: number | null;
  readonly calories: number | null;
  readonly needFulfilledWithShoppingList: boolean;
}

export interface MealPlanRecipeOption {
  readonly id: number;
  readonly name: string;
  readonly base_servings: number;
}

export interface MealPlanProductOption {
  readonly id: number;
  readonly name: string;
  readonly barcodes: string | null;
  readonly qu_id_stock: number;
}
