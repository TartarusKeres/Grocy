// Owner WP: P5-14
// Legacy route (reference/ui-routes.md):
//   GET /recipessettings -> RecipesController::RecipesSettings (views/recipessettings.blade.php, public/viewjs/recipessettings.js)
import type { Metadata } from "next";

import { RecipesSettingsForm } from "@/features/recipe-form/components/recipes-settings-form";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Recipes settings" };

export default async function Page() {
  await getPageRequestContext();
  return <RecipesSettingsForm />;
}
