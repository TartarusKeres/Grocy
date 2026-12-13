// Owner WP: P2-07
import "server-only";

import type { RequestContext } from "@/server/contracts";

import { createUniqid, type BookingOptions, type NewBookingId } from "./ids";

/** The id generator of a booking: the injected one, else `uniqid()` on the request clock. */
export function bookingIds(ctx: RequestContext, options: BookingOptions = {}): NewBookingId {
  return options.newId ?? createUniqid(ctx.clock);
}
