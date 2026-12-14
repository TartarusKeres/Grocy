// Owner WP: P5-14
// Legacy route (reference/ui-routes.md):
//   GET /recipe/{recipeId}/pos/{recipePosId} -> RecipesController::RecipePosEditForm (views/recipeposform.blade.php, public/viewjs/recipeposform.js)
//   (`new` = create mode)
import { notFound } from "next/navigation";

import { IngredientForm } from "@/features/recipe-form/components/ingredient-form";
import { loadIngredientFormData, parseRecipeArgument } from "@/features/recipe-form/server/load";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ params }: PageProps<"/recipe/[recipeId]/pos/[recipePosId]">) {
  const ctx = await getPageRequestContext();
  const { recipeId, recipePosId } = await params;
  const recipe = parseRecipeArgument(recipeId);
  const pos = parseRecipeArgument(recipePosId);
  if (recipe === null || recipe === "new" || pos === null) notFound();
  const data = await loadIngredientFormData(ctx, recipe, pos);
  if (!data) notFound();
  return <IngredientForm key={`${recipe}-${String(pos)}`} data={data} />;
}
