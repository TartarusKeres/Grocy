import "server-only";

import { isHttpError } from "@/server/contracts";
import { createLogger } from "@/server/log";

import { type ApiErrorBody } from "./responses";

// Owner WP: P1-08
const log = createLogger("api");

export interface ErrorResponseOptions {
  /** Adds `error_details` (stack trace). Only in `dev` mode; legacy always sent it. */
  readonly details?: boolean;
  readonly requestId?: string;
}

/**
 * Port of `ExceptionController::__invoke` for `/api/*` routes: JSON `{"error_message"}` with the
 * status of an {@link HttpError}, else 500. Unexpected errors (500) are logged.
 */
export function errorResponse(error: unknown, options: ErrorResponseOptions = {}): Response {
  const status = isHttpError(error) ? error.status : 500;
  const message = error instanceof Error ? error.message : String(error);
  if (status >= 500 && status !== 501) {
    log.error({ err: error, requestId: options.requestId }, "Unhandled API error");
  }
  const body: ApiErrorBody =
    options.details && error instanceof Error
      ? { error_message: message, error_details: { stack_trace: error.stack ?? "" } }
      : { error_message: message };
  return Response.json(body, { status });
}
