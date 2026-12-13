// Owner WP: P3-02
// Legacy operations (reference/api-endpoints.md):
//   GET /api/objects/{entity} -> GenericEntityApiController::GetObjects (permissions: —)
//   POST /api/objects/{entity} -> GenericEntityApiController::AddObject (permissions: ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_ADD)
import { apiResponse, apiRoute } from "@/server/api";
import type { ApiHandlerArgs, ApiMethodDefinition } from "@/server/contracts";
import { addObject, listObjects, parseObjectsQuery } from "@/server/objects";

type Params = { entity: string };
type Args = ApiHandlerArgs<Params>;
type Method = ApiMethodDefinition<Params>;

// Per-entity permissions are checked by the service, where legacy checks them (the controller).
export const { GET, POST, OPTIONS } = apiRoute<Params, { GET: Method; POST: Method }>({
  GET: {
    handler: async ({ ctx, params, searchParams }: Args) =>
      apiResponse(await listObjects(ctx, params.entity, parseObjectsQuery(searchParams))),
  },
  POST: {
    handler: async ({ ctx, params, body }: Args) =>
      apiResponse({ created_object_id: await addObject(ctx, params.entity, await body()) }),
  },
});
