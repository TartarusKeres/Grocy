// Owner WP: P5-14
// Legacy route (reference/ui-routes.md):
//   GET /recipe/{recipeId} -> RecipesController::RecipeEditForm (views/recipeform.blade.php, public/viewjs/recipeform.js)
//   (`new` = create mode)
import { notFound } from "next/navigation";

import { RecipeForm } from "@/features/recipe-form/components/recipe-form";
import { loadRecipeFormData, parseRecipeArgument } from "@/features/recipe-form/server/load";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ params }: PageProps<"/recipe/[recipeId]">) {
  const ctx = await getPageRequestContext();
  const id = parseRecipeArgument((await params).recipeId);
  if (id === null) notFound();
  const data = await loadRecipeFormData(ctx, id);
  if (!data) notFound();
  return <RecipeForm key={String(id)} data={data} />;
}
