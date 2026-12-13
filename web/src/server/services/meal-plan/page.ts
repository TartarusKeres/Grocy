// Owner WP: P2-12
import "server-only";

import type { RequestContext, TableRow, ViewRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getRecipesResolved } from "@/server/services/recipes/resolution";
import { getProductDetails } from "@/server/services/stock/queries";

import { MEALPLAN_WEEK } from "./internal-recipes";
import { computeMealPlanInternalRecipeRelation } from "./relation";
import { mealPlanWeekName } from "./sql";

/**
 * Port of `IsIsoDate` (helpers/extensions.php). A local copy of the one in
 * `@/server/services/stock/api`: importing that module here would close an import cycle
 * (readmodels → meal-plan → stock/api → objects → readmodels).
 */
function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** The meal plan page's time span (`start` ± `days`, legacy defaults: today ± 6). */
export interface MealPlanTimespan {
  start: string;
  days: number;
  /** `DATE(start, '-N days')`; null when SQLite returns NULL (negative `days`). */
  from: string | null;
  /** `DATE(start, '+N days')`. */
  to: string | null;
}

function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(y!, m! - 1, d! + days);
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  return `${year}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

/** Port of the query parameter handling of RecipesController::MealPlan. */
export function mealPlanTimespan(
  today: string,
  query: { start?: string | null; days?: string | null } = {},
): MealPlanTimespan {
  const start = query.start && isIsoDate(query.start) ? query.start : today;
  // filter_var(FILTER_VALIDATE_INT): optional sign, no leading zeros, surrounding whitespace ok.
  const raw = query.days?.trim();
  const days = raw !== undefined && /^[+-]?(0|[1-9]\d*)$/.test(raw) ? Number(raw) : 6;
  // A negative value builds the modifier '--N days' / '+-N days', which SQLite rejects (NULL).
  if (days < 0) return { start, days, from: null, to: null };
  return { start, days, from: addDays(start, -days), to: addDays(start, days) };
}

/** `day BETWEEN from AND to` (text comparison; numbers sort before text, NULL matches nothing). */
export function isInTimespan(day: unknown, span: MealPlanTimespan): boolean {
  if (span.from === null || span.to === null || typeof day !== "string") return false;
  return day >= span.from && day <= span.to;
}

/**
 * `GROCY_MEAL_PLAN_FIRST_DAY_OF_WEEK` resolved like viewjs/mealplan.js: the meal plan setting,
 * else `CALENDAR_FIRST_DAY_OF_WEEK`, else null (FullCalendar default); -1 means today's weekday
 * (0 = Sunday).
 */
export function mealPlanFirstDayOfWeek(
  settings: { CALENDAR_FIRST_DAY_OF_WEEK: string; MEAL_PLAN_FIRST_DAY_OF_WEEK: string },
  today: Date,
): number | null {
  let firstDay: number | null = null;
  if (settings.CALENDAR_FIRST_DAY_OF_WEEK)
    firstDay = Number.parseInt(settings.CALENDAR_FIRST_DAY_OF_WEEK);
  if (settings.MEAL_PLAN_FIRST_DAY_OF_WEEK) {
    firstDay = Number.parseInt(settings.MEAL_PLAN_FIRST_DAY_OF_WEEK);
    if (firstDay === -1) firstDay = today.getDay();
  }
  return firstDay === null || Number.isNaN(firstDay) ? null : firstDay;
}

export interface MealPlanEvent {
  id: number;
  title: string;
  start: string;
  date_format: "date";
  recipe: TableRow<"recipes"> | null;
  mealPlanEntry: TableRow<"meal_plan">;
  type: string | null;
  productDetails: Record<string, unknown> | null;
}

export interface MealPlanPageData {
  timespan: MealPlanTimespan;
  events: MealPlanEvent[];
  /** Normal recipes, by name (case-insensitive). */
  recipes: TableRow<"recipes">[];
  /** Internal recipes of the days in the span, plus the week recipe of `start`. */
  internalRecipes: TableRow<"recipes">[];
  recipesResolved: ViewRow<"recipes_resolved">[];
  mealplanSections: TableRow<"meal_plan_sections">[];
  usedMealplanSections: TableRow<"meal_plan_sections">[];
  weekRecipe: TableRow<"recipes"> | null;
}

const byNameNoCase = (a: { name: unknown }, b: { name: unknown }) => {
  const x = String(a.name ?? "").toLowerCase();
  const y = String(b.name ?? "").toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
};

/** SQLite `ORDER BY sort_number`: NULLs first, then numbers, then text; ties by id. */
const bySortNumber = (a: { sort_number: unknown }, b: { sort_number: unknown }) => {
  const rank = (v: unknown) => (v === null || v === undefined ? 0 : typeof v === "number" ? 1 : 2);
  const ra = rank(a.sort_number);
  const rb = rank(b.sort_number);
  if (ra !== rb) return ra - rb;
  if (ra === 1) return (a.sort_number as number) - (b.sort_number as number);
  return String(a.sort_number ?? "").localeCompare(String(b.sort_number ?? ""));
};

/**
 * Port of the data queries of RecipesController::MealPlan (products, quantity units and
 * conversions come from their own read models). `today` is `date('Y-m-d')`.
 */
export async function getMealPlanPageData(
  ctx: RequestContext,
  query: { start?: string | null; days?: string | null } = {},
): Promise<MealPlanPageData> {
  const timespan = mealPlanTimespan(ctx.clock.today(), query);
  const repo = createRepository(ctx);

  const recipes = (await repo.find("recipes", { type: "normal" })).sort(byNameNoCase);
  const entries = (await repo.find("meal_plan")).filter((e) => isInTimespan(e.day, timespan));
  const events: MealPlanEvent[] = [];
  for (const entry of entries) {
    const recipe = recipes.find((r) => r.id === entry.recipe_id) ?? null;
    events.push({
      id: entry.id,
      title: recipe ? String(recipe.name) : "",
      start: String(entry.day),
      date_format: "date",
      recipe,
      mealPlanEntry: entry,
      type: entry.type ?? null,
      productDetails:
        entry.product_id !== null && entry.product_id !== undefined
          ? await getProductDetails(ctx, Number(entry.product_id))
          : null,
    });
  }

  const weekName = mealPlanWeekName(timespan.start);
  const weekRecipe =
    weekName === null
      ? null
      : await repo.findOne("recipes", { type: MEALPLAN_WEEK, name: weekName });
  const weekRecipeId = weekRecipe ? weekRecipe.id : 0;

  const relation = await computeMealPlanInternalRecipeRelation(
    createRepository(ctx, { raw: true }),
  );
  const internalIds = new Set(
    relation.filter((r) => isInTimespan(r.day, timespan)).map((r) => r.recipe_id),
  );
  internalIds.add(weekRecipeId);
  const internalRecipes = await repo.find("recipes", { id: { $in: [...internalIds] } } as never);
  const recipesResolved = (await getRecipesResolved(ctx)).filter((r) =>
    internalIds.has(Number(r.recipe_id)),
  );

  const sections = (await repo.find("meal_plan_sections")).sort(bySortNumber);
  const usedSectionIds = new Set(entries.map((e) => e.section_id));
  return {
    timespan,
    events,
    recipes,
    internalRecipes,
    recipesResolved,
    mealplanSections: sections,
    usedMealplanSections: sections.filter((s) => usedSectionIds.has(s.id)),
    weekRecipe,
  };
}
