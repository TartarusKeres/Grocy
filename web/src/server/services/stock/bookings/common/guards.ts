// Owner WP: P2-07
import "server-only";

import { HttpError, type RequestContext } from "@/server/contracts";
import type { Repository } from "@/server/contracts";

/** Port of StockService::ProductExists: an active product with this id. */
export async function productExists(repository: Repository, productId: unknown): Promise<boolean> {
  if (productId === null || productId === undefined) return false;
  return (await repository.findOne("products", { id: productId as number, active: 1 })) !== null;
}

/** Port of StockService::LocationExists: an active location with this id. */
export async function locationExists(
  repository: Repository,
  locationId: unknown,
): Promise<boolean> {
  if (locationId === null || locationId === undefined) return false;
  return (await repository.findOne("locations", { id: locationId as number, active: 1 })) !== null;
}

/** `GROCY_USER_ID`: the user the booking is logged for (API routes always have one). */
export function bookingUserId(ctx: RequestContext): number {
  if (!ctx.user) throw new HttpError(401, "Unauthorized");
  return ctx.user.id;
}
