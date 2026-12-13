// Owner WP: P5-13
/** Fulfillment status texts of the recipes overview (legacy `recipes.blade.php` wording). */
import { selectPluralForm, sprintf } from "@/i18n";

import type { RecipeStatus } from "./types";

/** Legacy order of the checks: `need_fulfilled`, then `need_fulfilled_with_shopping_list`. */
export function recipeStatus(needFulfilled: unknown, withShoppingList: unknown): RecipeStatus {
  if (Number(needFulfilled) === 1) return "Xenoughinstock";
  if (Number(withShoppingList) === 1) return "enoughinstockwithshoppinglist";
  return "notenoughinstock";
}

/** Status filter options (legacy `#status-filter`; `""` = All). */
export const STATUS_FILTER_OPTIONS: readonly { value: RecipeStatus; label: string }[] = [
  { value: "Xenoughinstock", label: "Enough in stock" },
  {
    value: "enoughinstockwithshoppinglist",
    label: "Not enough in stock, but already on the shopping list",
  },
  { value: "notenoughinstock", label: "Not enough in stock" },
];

export function isRecipeStatus(value: string | null | undefined): value is RecipeStatus {
  return STATUS_FILTER_OPTIONS.some((option) => option.value === value);
}

/** Group label of the "Requirements fulfilled" column (legacy hidden grouping column). */
export function statusGroupLabel(status: RecipeStatus): string {
  return STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label ?? "";
}

/** The text next to a recipe's status icon in the list and gallery. */
export function recipeStatusText(status: RecipeStatus, missingCount: number): string {
  if (status === "Xenoughinstock") return "Enough in stock";
  const format =
    status === "enoughinstockwithshoppinglist"
      ? selectPluralForm(
          missingCount,
          "Not enough in stock, %s ingredient missing but already on the shopping list",
          "Not enough in stock, %s ingredients missing but already on the shopping list",
        )
      : selectPluralForm(
          missingCount,
          "Not enough in stock, %s ingredient missing",
          "Not enough in stock, %s ingredients missing",
        );
  return sprintf(format, missingCount);
}

/** PHP `round($x, 2)` as printed by Blade (no trailing zeros). */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Text after an ingredient's status icon when it is not enough in stock. */
export function missingIngredientText(missing: number, onShoppingList: number): string {
  return sprintf(
    "Not enough in stock, %1$s missing, %2$s already on shopping list",
    round2(missing),
    round2(onShoppingList),
  );
}
