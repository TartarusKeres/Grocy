// Owner WP: P5-12
/**
 * Writes of the shopping list pages through the typed `/api` client (P1-11): the
 * `Grocy.Api.*` calls of `shoppinglist.js`, `shoppinglistform.js` and `shoppinglistitemform.js`.
 */
import { api } from "@/client/api";
import type { paths } from "@/generated/openapi";

type ObjectBody = paths["/objects/{entity}"]["post"]["requestBody"]["content"]["application/json"];
type Entity = "shopping_list" | "shopping_lists";

/** `POST objects/{entity}` (id `null`) or `PUT objects/{entity}/{id}`; returns the row id. */
export async function saveObject(
  entity: Entity,
  id: number | null,
  body: Record<string, unknown>,
): Promise<number> {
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

export async function deleteObject(entity: Entity, id: number): Promise<void> {
  await api.DELETE("/objects/{entity}/{objectId}", {
    params: { path: { entity, objectId: id } },
  });
}

/** Mark this item as done (toggle). */
export function setItemDone(id: number, done: boolean): Promise<number> {
  return saveObject("shopping_list", id, { done: done ? 1 : 0 });
}

/** `POST stock/shoppinglist/clear` (Clear list / Clear done items). */
export async function clearList(listId: number, doneOnly: boolean): Promise<void> {
  await api.POST("/stock/shoppinglist/clear", {
    body: doneOnly ? { list_id: listId, done_only: true } : { list_id: listId },
  });
}

/** `POST stock/shoppinglist/copy`; returns the new list id. */
export async function copyList(listId: number): Promise<number> {
  const { data } = await api.POST("/stock/shoppinglist/copy", { body: { list_id: listId } });
  return Number((data as { created_object_id?: unknown } | undefined)?.created_object_id);
}

/** "Add products that are below defined min. stock amount". */
export async function addMissingProducts(listId: number): Promise<void> {
  await api.POST("/stock/shoppinglist/add-missing-products", { body: { list_id: listId } });
}

/** "Add overdue/expired products": overdue, then expired (legacy order). */
export async function addOverdueAndExpiredProducts(listId: number): Promise<void> {
  await api.POST("/stock/shoppinglist/add-overdue-products", { body: { list_id: listId } });
  await api.POST("/stock/shoppinglist/add-expired-products", { body: { list_id: listId } });
}

/** `POST stock/shoppinglist/add-product` (item form with `updateexistingproduct`). */
export async function addProductToList(body: {
  product_id: number;
  list_id: number;
  product_amount: number;
  qu_id?: number | null;
  note?: string | null;
}): Promise<void> {
  await api.POST("/stock/shoppinglist/add-product", { body: body as never });
}
