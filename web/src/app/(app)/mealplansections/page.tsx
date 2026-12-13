// Owner WP: P5-15
// Legacy route (reference/ui-routes.md):
//   GET /mealplansections -> RecipesController::MealPlanSectionsList (views/mealplansections.blade.php, public/viewjs/mealplansections.js)
import { MealPlanSectionsList } from "@/features/meal-plan/components/sections-list";
import { loadMealPlanSectionList } from "@/features/meal-plan/server/sections";
import { getPageRequestContext } from "@/server/auth";

export default async function Page() {
  const ctx = await getPageRequestContext();
  const rows = await loadMealPlanSectionList(ctx);
  return <MealPlanSectionsList rows={rows} />;
}
