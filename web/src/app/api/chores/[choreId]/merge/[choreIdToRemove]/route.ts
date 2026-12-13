// Owner WP: P3-09
// Legacy operations (reference/api-endpoints.md):
//   POST /api/chores/{choreIdToKeep}/merge/{choreIdToRemove} -> ChoresApiController::MergeChores (permissions: MASTER_DATA_EDIT)
import { apiRoute, emptyResponse } from "@/server/api";
import { HttpError, PERMISSION } from "@/server/contracts";
import { mergeChores } from "@/server/services/chores";
import { phpValidateInt } from "@/server/services/chores/api";
import { asGenericError } from "@/server/services/stock/api";

/** Port of `ChoresApiController::MergeChores` (`{choreId}` is the chore to keep). */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.MASTER_DATA_EDIT,
    handler: async ({ ctx, params }) => {
      const keep = phpValidateInt(params.choreId);
      const remove = phpValidateInt(params.choreIdToRemove);
      if (keep === null || remove === null) {
        throw new HttpError(
          400,
          "Provided {choreIdToKeep} or {choreIdToRemove} is not a valid integer",
        );
      }
      await asGenericError(() => mergeChores(ctx, keep, remove));
      return emptyResponse();
    },
  },
});
