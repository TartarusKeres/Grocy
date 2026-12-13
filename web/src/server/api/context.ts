import "server-only";

import type { ApiAuthMode, RequestContext } from "@/server/contracts";

// Owner WP: P1-08
/**
 * Builds the request context of an API request: authenticates it (session cookie or API key,
 * mode bypasses) and resolves user, permissions, locale and config. Throws an `HttpError(401)`
 * when the request is not authenticated.
 */
export type ApiContextResolver = (request: Request, auth: ApiAuthMode) => Promise<RequestContext>;

/** The resolver `apiRoute()` uses: P1-09's authentication (`@/server/auth`). */
export { resolveApiRequestContext } from "@/server/auth/api-context";
