// Owner WP: P5-15
/** Pure helpers for meal plan sections, shared by server loaders and client components. */
import type { MealPlanSectionRow } from "./types";

/** The built-in unnamed section (legacy `section_id` default −1). */
export const DEFAULT_SECTION_ID = -1;

/** SQLite `ORDER BY sort_number`: NULLs first, then by number; ties by id (rowid order). */
export function bySortNumber(
  a: Pick<MealPlanSectionRow, "id" | "sort_number">,
  b: Pick<MealPlanSectionRow, "id" | "sort_number">,
): number {
  if (a.sort_number === null && b.sort_number !== null) return -1;
  if (a.sort_number !== null && b.sort_number === null) return 1;
  const diff = (a.sort_number ?? 0) - (b.sort_number ?? 0);
  return diff !== 0 ? diff : a.id - b.id;
}

/** Option label of a section in the entry dialogs (legacy: the name; the unnamed one is empty). */
export function sectionLabel(section: Pick<MealPlanSectionRow, "name">): string {
  return section.name;
}
