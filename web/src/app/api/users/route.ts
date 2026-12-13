// Owner WP: P3-03
// Legacy operations (reference/api-endpoints.md):
//   GET /api/users -> UsersApiController::GetUsers (permissions: USERS_READ)
//   POST /api/users -> UsersApiController::CreateUser (permissions: USERS_CREATE)
// Merged into P2-01 (ADR-011).
import { apiResponse, apiRoute, emptyResponse } from "@/server/api";
import { HttpError, PERMISSION } from "@/server/contracts";
import { parseOrder } from "@/server/query";
import { createUser, getUsersAsDto } from "@/server/services/users";
import { asGenericError, parseCreateUserBody } from "@/server/services/users/api";

/** `limit`/`offset` query parameters (legacy: one without the other defaults to 0 / all). */
function paging(searchParams: URLSearchParams): { limit?: number; offset?: number } {
  const limit = searchParams.get("limit");
  const offset = searchParams.get("offset");
  if (limit === null && offset === null) return {};
  const number = (value: string) => {
    if (!/^\d+$/.test(value)) throw new HttpError(400, "Invalid query");
    return Number(value);
  };
  return {
    limit: limit === null ? -1 : number(limit),
    offset: offset === null ? 0 : number(offset),
  };
}

export const { GET, POST, OPTIONS } = apiRoute({
  GET: {
    permission: PERMISSION.USERS_READ,
    // Legacy FilteredApiResponse: `order`, `limit`, `offset`; ADR-011 drops `query[]` parsing.
    handler: ({ ctx, searchParams }) =>
      asGenericError(async () => {
        const order = searchParams.get("order");
        const { limit, offset } = paging(searchParams);
        const parsed = order ? parseOrder(order) : undefined;
        const rows = await getUsersAsDto(ctx, {
          ...(parsed ? { order: [[parsed.field as "id", parsed.direction ?? "asc"]] } : {}),
          limit,
          offset,
        });
        return apiResponse(rows);
      }),
  },
  POST: {
    permission: PERMISSION.USERS_CREATE,
    handler: async ({ ctx, body }) => {
      const input = parseCreateUserBody(await body());
      await asGenericError(() => createUser(ctx, input));
      return emptyResponse();
    },
  },
});
