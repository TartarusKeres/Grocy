// Owner WP: P5-13
/**
 * Writes of the recipes overview through the typed `/api` client (P1-11): the legacy
 * `Grocy.Api.*` calls of `recipes.js`. POSTs always send a JSON body (`{}`), which the API needs.
 */
import { api } from "@/client/api";
import type { paths } from "@/generated/openapi";

type ObjectBody = paths["/objects/{entity}"]["post"]["requestBody"]["content"]["application/json"];
// Operations the OpenAPI document declares without a body still need `{}` (P1-08 Content-Type).
const EMPTY_BODY = {} as never;

/** `DELETE objects/recipes/{id}`. */
export async function deleteRecipe(recipeId: number): Promise<void> {
  await api.DELETE("/objects/{entity}/{objectId}", {
    params: { path: { entity: "recipes", objectId: recipeId } },
  });
}

/** `POST recipes/{id}/copy`: the id of the copy. */
export async function copyRecipe(recipeId: number): Promise<number> {
  const { data } = await api.POST("/recipes/{recipeId}/copy", {
    params: { path: { recipeId } },
    body: EMPTY_BODY,
  });
  return Number((data as { created_object_id?: unknown } | undefined)?.created_object_id);
}

/** `POST recipes/{id}/consume`. */
export async function consumeRecipe(recipeId: number): Promise<void> {
  await api.POST("/recipes/{recipeId}/consume", {
    params: { path: { recipeId: String(recipeId) } },
    body: EMPTY_BODY,
  });
}

/** `POST recipes/{id}/add-not-fulfilled-products-to-shoppinglist`. */
export async function addMissingToShoppingList(
  recipeId: number,
  excludedProductIds: readonly number[],
): Promise<void> {
  await api.POST("/recipes/{recipeId}/add-not-fulfilled-products-to-shoppinglist", {
    params: { path: { recipeId: String(recipeId) } },
    body: { excludedProductIds: [...excludedProductIds] },
  });
}

/** `PUT objects/recipes/{id}` with the new desired servings. */
export async function saveDesiredServings(recipeId: number, servings: number): Promise<void> {
  await api.PUT("/objects/{entity}/{objectId}", {
    params: { path: { entity: "recipes", objectId: recipeId } },
    body: { desired_servings: servings } as unknown as ObjectBody,
  });
}

export interface MealPlanEntry {
  readonly day: string;
  readonly recipe_id: number;
  readonly recipe_servings: number;
  readonly section_id: number;
}

/** `POST objects/meal_plan` (type `recipe`). */
export async function addMealPlanEntry(entry: MealPlanEntry): Promise<void> {
  await api.POST("/objects/{entity}", {
    params: { path: { entity: "meal_plan" } },
    body: { ...entry, type: "recipe" } as unknown as ObjectBody,
  });
}
