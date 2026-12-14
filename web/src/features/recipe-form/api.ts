// Owner WP: P5-14
/** Writes of the recipe pages through the typed `/api` client (P1-11), legacy `Grocy.Api.*`. */
import { api } from "@/client/api";
import type { paths } from "@/generated/openapi";

type ObjectBody = paths["/objects/{entity}"]["post"]["requestBody"]["content"]["application/json"];
type Entity = "recipes" | "recipes_pos" | "recipes_nestings";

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
