import "server-only";

// Owner WP: P1-08
/**
 * Response helpers, ports of `BaseApiController` (controllers/Api/BaseApiController.php) and
 * `JsonMiddleware` (every response without `Content-Disposition` is `application/json`).
 */

/**
 * `Cache-Control` for cacheable responses (`ApiResponse(..., $cache = true)`); legacy sends it
 * without `private` (FIX-007, security.md L3).
 */
export const CACHE_CONTROL_CACHED = "private, max-age=2592000";

/** The JSON error body of every API error (ADR-011: one shape for all errors). */
export interface ApiErrorBody {
  readonly error_message: string;
  /** Only in `dev` mode: where the error came from. */
  readonly error_details?: { readonly stack_trace: string };
}

export interface ApiResponseOptions {
  /**
   * Adds `Cache-Control: private, max-age=2592000` (legacy `$cache = true`, without `private`;
   * FIX-007: shared caches must not keep user content).
   */
  readonly cache?: boolean;
  /** Default 200. */
  readonly status?: number;
}

/** Port of `BaseApiController::ApiResponse`: `data` as JSON. */
export function apiResponse(data: unknown, options: ApiResponseOptions = {}): Response {
  const headers = new Headers();
  if (options.cache) headers.set("Cache-Control", CACHE_CONTROL_CACHED);
  return Response.json(data, { status: options.status ?? 200, headers });
}

/** Port of `BaseApiController::EmptyApiResponse`: no body, default 204. */
export function emptyResponse(status = 204): Response {
  return new Response(null, { status });
}

/** Port of `BaseApiController::GenericErrorResponse`: `{"error_message": message}`, default 400. */
export function genericError(message: string, status = 400): Response {
  const body: ApiErrorBody = { error_message: message };
  return Response.json(body, { status });
}

export interface FileResponseOptions {
  /** For example `image/png`, `application/octet-stream`. */
  readonly contentType: string;
  /** Sets `Content-Disposition` (`attachment` downloads, `inline` displays). */
  readonly fileName?: string;
  /** Default `inline` when a file name is given. */
  readonly disposition?: "inline" | "attachment";
  /** Adds the legacy long-lived `Cache-Control` (picture thumbnails). */
  readonly cache?: boolean;
  readonly status?: number;
}

/** RFC 6266 `filename` and `filename*` parameters. */
function dispositionValue(kind: "inline" | "attachment", fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

/**
 * A binary or text file (images, downloads). Legacy file endpoints (`FilesApiController`) send the
 * file with its MIME type; `JsonMiddleware` leaves responses with `Content-Disposition` alone.
 */
export function fileResponse(body: BodyInit, options: FileResponseOptions): Response {
  const headers = new Headers({ "Content-Type": options.contentType });
  if (options.fileName !== undefined) {
    headers.set(
      "Content-Disposition",
      dispositionValue(options.disposition ?? "inline", options.fileName),
    );
  }
  if (options.cache) headers.set("Cache-Control", CACHE_CONTROL_CACHED);
  return new Response(body, { status: options.status ?? 200, headers });
}
