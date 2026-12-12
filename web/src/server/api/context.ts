import "server-only";

import type { ApiAuthMode, RequestContext } from "@/server/contracts";
import { NotImplementedError } from "@/server/contracts";

// Owner WP: P1-08
/**
 * Builds the request context of an API request: authenticates it (session cookie or API key,
 * mode bypasses) and resolves user, permissions, locale and config. Throws an `HttpError(401)`
 * when the request is not authenticated.
 */
export type ApiContextResolver = (request: Request, auth: ApiAuthMode) => Promise<RequestContext>;

/**
 * The resolver `apiRoute()` uses. Authentication is P1-09's: until it wires its resolver in here
 * (notes/P1-09__P1-08__api-context-resolver.md), every API route answers 501.
 */
export const resolveApiRequestContext: ApiContextResolver = () =>
  Promise.reject(new NotImplementedError("P1-09", "authentication"));
