import "server-only";

import { HttpError } from "@/server/contracts";

import { filterRequestBody } from "./sanitize";

// Owner WP: P1-08
/**
 * Port of `BaseApiController::GetParsedAndFilteredRequestBody`
 * (controllers/Api/BaseApiController.php, lines 158-199).
 *
 * - `Content-Type` must be `application/json`, else `400 Bad Content-Type`. Deviation: legacy
 *   compared the whole header, we compare the media type, so `; charset=utf-8` is accepted.
 * - The body must be a JSON object. Legacy failed later with a PHP error on anything else; we answer
 *   400 with a clear message.
 * - Every top-level value is filtered like legacy ({@link filterRequestBody}).
 */
export async function parseRequestBody(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("Content-Type") ?? "";
  const mediaType = contentType.split(";")[0]!.trim().toLowerCase();
  if (mediaType !== "application/json") {
    // Legacy: BaseApiController.php, line 162
    throw new HttpError(400, "Bad Content-Type");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(await request.text());
  } catch {
    throw new HttpError(400, "Invalid JSON in request body");
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new HttpError(400, "The request body must be a JSON object");
  }
  return filterRequestBody(parsed as Record<string, unknown>);
}
