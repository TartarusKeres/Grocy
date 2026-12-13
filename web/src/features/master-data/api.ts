// Owner WP: P5-04
/**
 * Writes of the master data pages through the typed `/api` client (P1-11): the legacy
 * `Grocy.Api.Post/Put/Delete('objects/…')` calls of the list and form view JS.
 */
import { api } from "@/client/api";
import type { paths } from "@/generated/openapi";

export type MasterDataEntity =
  | "locations"
  | "shopping_locations"
  | "product_groups"
  | "quantity_units"
  | "quantity_unit_conversions";

type Body = Record<string, unknown>;
// The OpenAPI body is a union of a few entity schemas; the server validates the columns.
type ObjectBody = paths["/objects/{entity}"]["post"]["requestBody"]["content"]["application/json"];

/** `POST objects/{entity}` (create) or `PUT objects/{entity}/{id}` (edit). Returns the row id. */
export async function saveObject(
  entity: MasterDataEntity,
  id: number | null,
  body: Body,
): Promise<number> {
  if (id === null) {
    const { data } = await api.POST("/objects/{entity}", {
      params: { path: { entity } },
      body: body as unknown as ObjectBody,
    });
    const created = (data as { created_object_id?: unknown } | undefined)?.created_object_id;
    return Number(created);
  }
  await api.PUT("/objects/{entity}/{objectId}", {
    params: { path: { entity, objectId: id } },
    body: body as unknown as ObjectBody,
  });
  return id;
}

/** `DELETE objects/{entity}/{id}`. */
export async function deleteObject(entity: MasterDataEntity, id: number): Promise<void> {
  await api.DELETE("/objects/{entity}/{objectId}", {
    params: { path: { entity, objectId: id } },
  });
}
