// Owner WP: P5-15
import "server-only";

/**
 * Server reads of the meal plan section pages: ports of `RecipesController::MealPlanSectionsList`
 * and `MealPlanSectionEditForm`.
 */
import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

import { bySortNumber } from "../sections";
import type { MealPlanSectionRow } from "../types";

type Row = Record<string, unknown>;

function numOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function strOrNull(value: unknown): string | null {
  return value === null || value === undefined || value === "" ? null : String(value);
}

export function toSectionRow(row: Row): MealPlanSectionRow {
  return {
    id: Number(row.id),
    name: String(row.name ?? ""),
    sort_number: numOrNull(row.sort_number),
    time_info: strOrNull(row.time_info),
  };
}

/** Every section ordered by `sort_number` (the built-in −1 section included). */
export async function loadMealPlanSections(ctx: RequestContext): Promise<MealPlanSectionRow[]> {
  const rows = (await createRepository(ctx).find("meal_plan_sections")) as unknown as Row[];
  return rows.map(toSectionRow).sort(bySortNumber);
}

/** `MealPlanSectionsList`: `id > 0` ordered by `sort_number`. */
export async function loadMealPlanSectionList(ctx: RequestContext): Promise<MealPlanSectionRow[]> {
  return (await loadMealPlanSections(ctx)).filter((row) => row.id > 0);
}

/** The row of the edit form, or `null` when it does not exist. */
export async function loadMealPlanSection(
  ctx: RequestContext,
  id: number,
): Promise<MealPlanSectionRow | null> {
  const row = await createRepository(ctx).findById("meal_plan_sections", id);
  return row ? toSectionRow(row as unknown as Row) : null;
}

/** Legacy page argument `new` or an id; anything else finds nothing. */
export function parseSectionId(raw: string): number | "new" | null {
  if (raw === "new") return "new";
  const n = Number(raw);
  return raw.trim() !== "" && Number.isInteger(n) ? n : null;
}
