import "server-only";

// Owner WP: P1-08
/**
 * The API framework (P1-08). Route files use {@link apiRoute} and the response helpers:
 *
 * ```ts
 * export const { GET, OPTIONS } = apiRoute({ GET: { handler: async () => apiResponse({ ok: 1 }) } });
 * ```
 */
export { parseRequestBody } from "./body";
export { resolveApiRequestContext, type ApiContextResolver } from "./context";
export { errorResponse, type ErrorResponseOptions } from "./errors";
export * from "./exposure";
export {
  CACHE_CONTROL_CACHED,
  apiResponse,
  emptyResponse,
  fileResponse,
  genericError,
  type ApiErrorBody,
  type ApiResponseOptions,
  type FileResponseOptions,
} from "./responses";
export { apiRoute, createApiRoute, notFoundRoute, type ApiRouteDependencies } from "./route";
export { filterBodyValue, filterRequestBody, filterStyle, purifyHtml } from "./sanitize";
