// Owner WP: P3-02
// Legacy operations (reference/api-endpoints.md):
//   GET /api/objects/{entity}/{objectId} -> GenericEntityApiController::GetObject (permissions: —)
//   PUT /api/objects/{entity}/{objectId} -> GenericEntityApiController::EditObject (permissions: ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_ADD)
//   DELETE /api/objects/{entity}/{objectId} -> GenericEntityApiController::DeleteObject (permissions: ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_DELETE)
import { apiResponse, apiRoute, emptyResponse } from "@/server/api";
import type { ApiHandlerArgs, ApiMethodDefinition } from "@/server/contracts";
import { deleteObject, editObject, getObject } from "@/server/objects";

type Params = { entity: string; objectId: string };
type Args = ApiHandlerArgs<Params>;
type Method = ApiMethodDefinition<Params>;

// Per-entity permissions are checked by the service, where legacy checks them (the controller).
export const { GET, PUT, DELETE, OPTIONS } = apiRoute<
  Params,
  { GET: Method; PUT: Method; DELETE: Method }
>({
  GET: {
    handler: async ({ ctx, params }: Args) =>
      apiResponse(await getObject(ctx, params.entity, params.objectId)),
  },
  PUT: {
    handler: async ({ ctx, params, body }: Args) => {
      await editObject(ctx, params.entity, params.objectId, await body());
      return emptyResponse();
    },
  },
  DELETE: {
    handler: async ({ ctx, params }: Args) => {
      await deleteObject(ctx, params.entity, params.objectId);
      return emptyResponse();
    },
  },
});
