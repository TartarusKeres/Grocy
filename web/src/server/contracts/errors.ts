import "server-only";

import { notImplementedMessage, type WorkPackageId } from "@/lib/not-implemented";

import type { PermissionName } from "./permissions";

/**
 * Error hierarchy shared by all server code (frozen after GATE-1).
 *
 * Legacy behaviour this mirrors:
 * - API controllers catch domain exceptions and answer `400 {"error_message": <message>}`
 *   (`BaseApiController::GenericErrorResponse`). Which domain errors become 400 is decided per
 *   route handler, exactly where legacy catches them.
 * - `ExceptionController` answers every uncaught exception on `/api/*` with JSON
 *   `{"error_message", "error_details"?}`: the status of an `HttpException`, otherwise 500.
 *   The API wrapper (P1-08) does the same with {@link HttpError} (its `status`) and anything else (500).
 *
 * Messages are user-visible and clients match on them: copy legacy messages verbatim and cite the
 * legacy source line next to the `throw`.
 */
export class GrocyError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

/**
 * A SQLite `RAISE(ABORT, '<message>')` from a legacy trigger, thrown by a hook.
 *
 * `message` is the RAISE text exactly as in the trigger SQL. The repository (P1-04) aborts the
 * statement and rolls the transaction back. Mapping to the text the legacy API showed (PDO may add
 * an `SQLSTATE[...]` prefix) is done by P1-04 and verified by the contract tests.
 */
export class ConstraintError extends GrocyError {}

/**
 * A domain object does not exist (legacy: `throw new \Exception('Product does not exist')` and the
 * like). Carries no HTTP status: legacy controllers usually turn it into a 400, the route handler
 * decides.
 */
export class NotFoundError extends GrocyError {}

/**
 * Invalid input detected by domain logic or request validation (legacy: `\Exception` thrown from a
 * service or controller before any write). Carries no HTTP status; the route handler decides.
 */
export class ValidationError extends GrocyError {}

/**
 * An error with a fixed HTTP status (legacy: Slim `HttpException` and subclasses).
 * The API wrapper (P1-08) answers with `status` and `{"error_message": message}`.
 */
export class HttpError extends GrocyError {
  readonly status: number;

  constructor(status: number, message: string, options?: ErrorOptions) {
    super(message, options);
    this.status = status;
  }
}

/**
 * Port of `Grocy\Controllers\Users\PermissionMissingException` (an `HttpForbiddenException`):
 * status 403, message `Permission missing: <PERMISSION>`.
 */
export class PermissionMissingError extends HttpError {
  readonly permission: PermissionName;

  constructor(permission: PermissionName, options?: ErrorOptions) {
    // Legacy: controllers/Users/PermissionMissingException.php, line 13
    super(403, `Permission missing: ${permission}`, options);
    this.permission = permission;
  }
}

/**
 * Thrown by stubs (P1-02) until the owning WP replaces them: status 501, message
 * `Not implemented (WP <ID>)`.
 */
export class NotImplementedError extends HttpError {
  readonly wp: WorkPackageId;

  constructor(wp: WorkPackageId, detail?: string) {
    super(501, detail ? `${notImplementedMessage(wp)}: ${detail}` : notImplementedMessage(wp));
    this.wp = wp;
  }
}

/** True for errors that carry an HTTP status ({@link HttpError} and subclasses). */
export function isHttpError(error: unknown): error is HttpError {
  return error instanceof HttpError;
}
