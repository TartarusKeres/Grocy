// Owner WP: P5-15
/**
 * Writes of the meal plan pages through the typed `/api` client (P1-11): the `Grocy.Api` calls of
 * legacy `mealplan.js`, `mealplansections.js` and `mealplansectionform.js`.
 */
import { api } from "@/client/api";
import type { paths } from "@/generated/openapi";

import type { MealPlanEntryRow } from "./types";

type Body = Record<string, unknown>;
type ObjectBody = paths["/objects/{entity}"]["post"]["requestBody"]["content"]["application/json"];
type Entity = "meal_plan" | "meal_plan_sections" | "recipes";

/** `POST objects/{entity}` (create, `id` null) or `PUT objects/{entity}/{id}`. Returns the id. */
export async function saveObject(entity: Entity, id: number | null, body: Body): Promise<number> {
  if (id === null) {
    const { data } = await api.POST("/objects/{entity}", {
      params: { path: { entity } },
      body: body as unknown as ObjectBody,
    });
    return Number((data as { created_object_id?: unknown } | undefined)?.created_object_id);
  }
  await api.PUT("/objects/{entity}/{objectId}", {
    params: { path: { entity, objectId: id } },
    body: body as unknown as ObjectBody,
  });
  return id;
}

/** `DELETE objects/{entity}/{id}`. */
export async function deleteObject(entity: Entity, id: number): Promise<void> {
  await api.DELETE("/objects/{entity}/{objectId}", { params: { path: { entity, objectId: id } } });
}

/** `PUT objects/meal_plan/{id}` with `{ done }` (done / undone buttons, after a consume). */
export function setEntryDone(id: number, done: boolean): Promise<number> {
  return saveObject("meal_plan", id, { done: done ? 1 : 0 });
}

/**
 * "Copy this day": `GET objects/meal_plan?query[]=day=<from>`, then one POST per entry with the
 * target day and `done` reset (legacy drops `id` and `row_created_timestamp`). Returns the count.
 */
export async function copyDay(from: string, to: string): Promise<number> {
  const { data } = await api.GET("/objects/{entity}", {
    params: { path: { entity: "meal_plan" }, query: { "query[]": [`day=${from}`] } },
  });
  const rows = (data ?? []) as unknown as (Body & Partial<MealPlanEntryRow>)[];
  for (const row of rows) {
    const { id: _id, row_created_timestamp: _ts, ...rest } = row as Body;
    await saveObject("meal_plan", null, { ...rest, day: to, done: 0 });
  }
  return rows.length;
}

/**
 * Legacy sets the recipe's `desired_servings` to the entry's servings first, so that
 * `recipes_resolved` resolves for the planned servings (display, put missing on shopping list).
 */
export async function setDesiredServings(recipeId: number, servings: number): Promise<void> {
  await saveObject("recipes", recipeId, { desired_servings: servings });
}

/** `POST recipes/{id}/add-not-fulfilled-products-to-shoppinglist`. */
export async function addMissingToShoppingList(recipeId: number): Promise<void> {
  await api.POST("/recipes/{recipeId}/add-not-fulfilled-products-to-shoppinglist", {
    params: { path: { recipeId: String(recipeId) } },
    body: {},
  });
}

/** `POST recipes/{id}/consume`. */
export async function consumeRecipe(recipeId: number): Promise<void> {
  await api.POST("/recipes/{recipeId}/consume", {
    params: { path: { recipeId: String(recipeId) } },
    // P1-08 answers 400 "Bad Content-Type" to a POST without a JSON body.
    body: {} as never,
  });
}

/** `POST stock/products/{id}/consume` (not spoiled); answers the booking's transaction id. */
export async function consumeProduct(productId: number, amount: number): Promise<string | null> {
  const { data } = await api.POST("/stock/products/{productId}/consume", {
    params: { path: { productId } },
    body: { amount, spoiled: false },
  });
  const rows = data as unknown as { transaction_id?: string }[] | undefined;
  return rows?.[0]?.transaction_id ?? null;
}

/** `POST stock/transactions/{id}/undo`. */
export async function undoTransaction(transactionId: string): Promise<void> {
  await api.POST("/stock/transactions/{transactionId}/undo", {
    params: { path: { transactionId } },
    // P1-08 answers 400 "Bad Content-Type" to a POST without a JSON body.
    body: {} as never,
  });
}
