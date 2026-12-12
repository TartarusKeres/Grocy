// Owner WP: P1-11
import createClient, { type Middleware } from "openapi-fetch";
import type { paths } from "@/generated/openapi";
import { parseApiError } from "./errors";

/** Runtime base path (build-time `NEXT_PUBLIC_GROCY_BASE_PATH`, ADR-009); empty by default. */
export const basePath = process.env.NEXT_PUBLIC_GROCY_BASE_PATH ?? "";

/** Throws a typed `GrocyApiError` (with the legacy `error_message`) for every non-2xx answer. */
const throwOnError: Middleware = {
  async onResponse({ response }) {
    if (!response.ok) {
      throw parseApiError(response.status, await response.clone().text());
    }
    return undefined;
  },
};

export function createApiClient(fetchImpl?: typeof fetch, origin = "") {
  const client = createClient<paths>({
    baseUrl: `${origin}${basePath}/api`,
    ...(fetchImpl ? { fetch: fetchImpl } : {}),
  });
  client.use(throwOnError);
  return client;
}

export const api = createApiClient();
