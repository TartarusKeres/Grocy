// Owner WP: P5-15
import "server-only";

/**
 * Server read of the meal plan page: `getMealPlanPageData` (P2-12, the queries of
 * `RecipesController::MealPlan`) shaped into what the cards show, plus the picker rows.
 */
import type { RequestContext } from "@/server/contracts";
import { getFormatOptions } from "@/server/i18n";
import { getReadModel } from "@/server/readmodels";
import {
  MEALPLAN_DAY,
  MEALPLAN_SHADOW,
  getMealPlanPageData,
  mealPlanFirstDayOfWeek,
  mealPlanShadowName,
} from "@/server/services/meal-plan";
import type { FormatOptions } from "@/lib/format";

import { DEFAULT_SECTION_ID } from "../sections";
import type {
  MealPlanEntryRow,
  MealPlanEntryType,
  MealPlanEntryView,
  MealPlanProductInfo,
  MealPlanProductOption,
  MealPlanRecipeOption,
  MealPlanSectionRow,
  MealPlanSummary,
} from "../types";

import { toSectionRow } from "./sections";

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

function toEntry(row: Row): MealPlanEntryRow {
  return {
    id: num(row.id),
    day: String(row.day ?? ""),
    type: String(row.type ?? "recipe") as MealPlanEntryType,
    recipe_id: numOrNull(row.recipe_id),
    recipe_servings: num(row.recipe_servings, 1),
    note: strOrNull(row.note),
    product_id: numOrNull(row.product_id),
    product_amount: num(row.product_amount),
    product_qu_id: numOrNull(row.product_qu_id),
    done: num(row.done),
    section_id: num(row.section_id, DEFAULT_SECTION_ID),
  };
}

function toProductInfo(details: Row): MealPlanProductInfo | null {
  const product = details.product as Row | undefined;
  const qu = details.quantity_unit_stock as Row | undefined;
  if (!product || !qu) return null;
  return {
    id: num(product.id),
    name: String(product.name ?? ""),
    picture_file_name: strOrNull(product.picture_file_name),
    calories: numOrNull(product.calories),
    last_price: numOrNull(details.last_price),
    stock_amount_aggregated: num(details.stock_amount_aggregated),
    qu_stock: {
      id: num(qu.id),
      name: String(qu.name ?? ""),
      name_plural: String(qu.name_plural || qu.name || ""),
    },
  };
}

export interface MealPlanPageProps {
  /** The `start` query parameter (or today). */
  readonly start: string;
  readonly today: string;
  /** `days=0` selects the day view. */
  readonly dayView: boolean;
  /** 0 = Sunday … 6 = Saturday. */
  readonly firstDayOfWeek: number;
  /** Rows of the grid: the sections with entries in the loaded range, or one unnamed row. */
  readonly rowSections: readonly MealPlanSectionRow[];
  /** Every section (entry dialog select). */
  readonly sections: readonly MealPlanSectionRow[];
  readonly entries: readonly MealPlanEntryView[];
  /** Costs and calories per day (internal `mealplan-day` recipes), by day. */
  readonly daySummaries: Readonly<Record<string, MealPlanSummary>>;
  /** The internal week recipe of `start` (legacy quirk: Monday-based `%Y-%W`). */
  readonly weekSummary: MealPlanSummary | null;
  readonly recipes: readonly MealPlanRecipeOption[];
  readonly products: readonly MealPlanProductOption[];
  readonly formatOptions: FormatOptions;
}

export async function loadMealPlanPage(
  ctx: RequestContext,
  query: { start?: string | null; days?: string | null },
): Promise<MealPlanPageProps> {
  const data = await getMealPlanPageData(ctx, query);
  const resolvedById = new Map<number, Row>();
  for (const row of data.recipesResolved as unknown as Row[]) {
    resolvedById.set(num(row.recipe_id), row);
  }
  const internal = data.internalRecipes as unknown as Row[];
  const findInternal = (type: string, name: string) =>
    internal.find((r) => r.type === type && String(r.name) === name) ?? null;

  const summary = (recipe: Row | null): MealPlanSummary | null => {
    if (!recipe) return null;
    const resolved = resolvedById.get(num(recipe.id));
    return {
      recipeId: num(recipe.id),
      name: String(recipe.name ?? ""),
      type: String(recipe.type ?? ""),
      costs: numOrNull(resolved?.costs),
      calories: numOrNull(resolved?.calories),
      needFulfilledWithShoppingList: num(resolved?.need_fulfilled_with_shopping_list) === 1,
    };
  };

  const entries: MealPlanEntryView[] = [];
  const daySummaries: Record<string, MealPlanSummary> = {};
  for (const event of data.events) {
    const entry = toEntry(event.mealPlanEntry as unknown as Row);
    if (entry.type === "recipe") {
      // Legacy renders nothing for an entry whose recipe is gone or not a normal recipe.
      const recipe = event.recipe as unknown as Row | null;
      if (!recipe) continue;
      const shadowName = mealPlanShadowName(entry.day, entry.id);
      const shadow = shadowName === null ? null : findInternal(MEALPLAN_SHADOW, shadowName);
      const resolved = shadow ? resolvedById.get(num(shadow.id)) : undefined;
      entries.push({
        entry,
        product: null,
        recipe: {
          id: num(recipe.id),
          name: String(recipe.name ?? ""),
          type: String(recipe.type ?? "normal"),
          base_servings: num(recipe.base_servings, 1),
          picture_file_name: strOrNull(recipe.picture_file_name),
          shadowRecipeId: shadow ? num(shadow.id) : null,
          needFulfilled: num(resolved?.need_fulfilled) === 1,
          needFulfilledWithShoppingList: num(resolved?.need_fulfilled_with_shopping_list) === 1,
          costs: numOrNull(resolved?.costs),
          calories: numOrNull(resolved?.calories),
        },
      });
    } else if (entry.type === "product") {
      const product = event.productDetails ? toProductInfo(event.productDetails as Row) : null;
      if (!product) continue;
      entries.push({ entry, recipe: null, product });
    } else {
      entries.push({ entry, recipe: null, product: null });
    }
    const day = entry.day.slice(0, 10);
    if (!daySummaries[day]) {
      const daySummary = summary(findInternal(MEALPLAN_DAY, day));
      if (daySummary) daySummaries[day] = daySummary;
    }
  }

  const sections = (data.mealplanSections as unknown as Row[]).map(toSectionRow);
  const used = (data.usedMealplanSections as unknown as Row[]).map(toSectionRow);
  const rowSections =
    used.length > 0
      ? used
      : [{ id: DEFAULT_SECTION_ID, name: "", sort_number: null, time_info: null }];

  const today = ctx.clock.today();
  const firstDayOfWeek =
    mealPlanFirstDayOfWeek(ctx.config.settings, new Date(`${today}T12:00:00`)) ?? 0;

  const productsModel = getReadModel("products_view");
  const productRows = (await productsModel.query(ctx, {})) as unknown as Row[];
  const products = productRows
    .map((p) => ({
      id: num(p.id),
      name: String(p.name ?? ""),
      barcodes: strOrNull(p.barcodes),
      qu_id_stock: num(p.qu_id_stock),
    }))
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

  return {
    start: data.timespan.start,
    today,
    dayView: data.timespan.days === 0,
    firstDayOfWeek,
    rowSections,
    sections,
    entries,
    daySummaries,
    weekSummary: summary(data.weekRecipe as unknown as Row | null),
    recipes: (data.recipes as unknown as Row[]).map((r) => ({
      id: num(r.id),
      name: String(r.name ?? ""),
      base_servings: num(r.base_servings, 1),
    })),
    products,
    formatOptions: await getFormatOptions(ctx),
  };
}
