// Owner WP: P5-15
// Legacy route (reference/ui-routes.md):
//   GET /mealplan -> RecipesController::MealPlan (views/mealplan.blade.php, public/viewjs/mealplan.js)
import { MealPlanPage } from "@/features/meal-plan/components/meal-plan-page";
import { loadMealPlanPage } from "@/features/meal-plan/server/meal-plan";
import { getPageRequestContext } from "@/server/auth";

function first(value: string | string[] | undefined): string | null {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

export default async function Page({ searchParams }: PageProps<"/mealplan">) {
  const ctx = await getPageRequestContext();
  const query = await searchParams;
  const data = await loadMealPlanPage(ctx, { start: first(query.start), days: first(query.days) });
  return <MealPlanPage key={`${data.start}|${data.dayView}`} {...data} />;
}
