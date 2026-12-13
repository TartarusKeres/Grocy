// Owner WP: P5-15
// Legacy route (reference/ui-routes.md):
//   GET /mealplansection/{sectionId} -> RecipesController::MealPlanSectionEditForm (`new` = create mode)
import { notFound } from "next/navigation";

import { MealPlanSectionEditPage } from "@/features/meal-plan/components/section-form";
import { loadMealPlanSection, parseSectionId } from "@/features/meal-plan/server/sections";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ params }: PageProps<"/mealplansection/[sectionId]">) {
  const ctx = await getPageRequestContext();
  const id = parseSectionId((await params).sectionId);
  if (id === null) notFound();
  const row = id === "new" ? null : await loadMealPlanSection(ctx, id);
  if (id !== "new" && !row) notFound();
  return <MealPlanSectionEditPage key={String(id)} row={row} />;
}
