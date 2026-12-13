// Owner WP: P5-13
// Legacy route (reference/ui-routes.md):
//   GET /recipes -> RecipesController::Overview (views/recipes.blade.php, public/viewjs/recipes.js)
import { RecipesOverview } from "@/features/recipes/components/recipes-overview";
import { loadRecipesOverview, parseRecipeParam } from "@/features/recipes/server/load";
import { getPageRequestContext } from "@/server/auth";

function first(value: string | string[] | undefined): string | null {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

export default async function Page({ searchParams }: PageProps<"/recipes">) {
  const ctx = await getPageRequestContext();
  const query = await searchParams;
  const data = await loadRecipesOverview(ctx, parseRecipeParam(query.recipe));
  return (
    <RecipesOverview
      data={data}
      params={{
        recipe: first(query.recipe),
        search: first(query.search) ?? "",
        status: first(query.status) ?? "",
        tab: first(query.tab),
      }}
    />
  );
}
