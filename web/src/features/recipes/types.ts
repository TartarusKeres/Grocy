// Owner WP: P5-13
/** Data of the recipes overview page (legacy `recipes` view), serialisable server → client. */
import type { FormatOptions } from "@/lib/format";

/** Fulfillment status of a recipe or ingredient (legacy status filter values). */
export type RecipeStatus = "Xenoughinstock" | "enoughinstockwithshoppinglist" | "notenoughinstock";

/** One row of the list and gallery: a `normal` recipe plus its `recipes_resolved` totals. */
export interface RecipeListRow {
  readonly id: number;
  readonly name: string;
  readonly desired_servings: number | null;
  readonly picture_url: string | null;
  readonly due_score: number;
  readonly status: RecipeStatus;
  readonly missing_products_count: number;
  /** Ingredient product names (searchable, legacy hidden column). */
  readonly product_names: string;
}

/** One ingredient line of the recipe panel. */
export interface IngredientLine {
  readonly recipe_pos_id: number;
  readonly product_id: number;
  readonly product_name: string;
  readonly product_active: boolean;
  /** Effective product when the parent is not in stock (sub product), else `null`. */
  readonly effective_product_name: string | null;
  readonly ingredient_group: string | null;
  readonly product_group: string | null;
  /** Amount in the ingredient's unit (after the stock → recipe unit conversion). */
  readonly amount: number;
  readonly unit_name: string;
  readonly variable_amount: string | null;
  readonly note: string | null;
  readonly due_score: number;
  readonly status: RecipeStatus;
  readonly stock_amount: number;
  readonly stock_unit_name: string;
  readonly missing_amount: number;
  readonly amount_on_shopping_list: number;
  readonly costs: number | null;
  readonly calories: number | null;
}

/** The selected recipe or one of its included (nested) recipes, as shown in the panel. */
export interface RecipeDetail {
  readonly id: number;
  readonly name: string;
  readonly picture_url: string | null;
  /** Preparation (HTML). */
  readonly description: string | null;
  readonly desired_servings: number | null;
  readonly calories: number | null;
  readonly costs: number | null;
  readonly prices_incomplete: boolean;
  /** Missing products already on the shopping list (the shopping list button is disabled). */
  readonly need_fulfilled_with_shopping_list: boolean;
  readonly ingredients: readonly IngredientLine[];
}

/** A product the "Put missing products on shopping list" confirm offers. */
export interface MissingProduct {
  readonly product_id: number;
  readonly name: string;
}

export interface MealPlanSection {
  readonly id: number;
  readonly name: string;
}

export interface RecipesOverviewSettings {
  readonly showListSideBySide: boolean;
  readonly showIngredientCheckbox: boolean;
  readonly groupByProductGroup: boolean;
}

export interface RecipesOverviewData {
  readonly recipes: readonly RecipeListRow[];
  /** `null` when there are no recipes or `?recipe=` names none. */
  readonly selectedId: number | null;
  /** The selected recipe first, then its included recipes by name. Empty without a selection. */
  readonly details: readonly RecipeDetail[];
  readonly missingProducts: readonly MissingProduct[];
  readonly mealPlanSections: readonly MealPlanSection[];
  readonly settings: RecipesOverviewSettings;
  readonly formatOptions: FormatOptions;
}
