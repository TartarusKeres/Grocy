/**
 * Shared helpers for stub files (P1-02).
 *
 * Every file that a later work package (WP) owns starts as a stub created by `scripts/create-stubs.ts`.
 * Stubs carry the marker text `Not implemented (WP <ID>)` so that the Definition of Done check
 * `grep -r "Not implemented (WP <ID>)" web/` finds every unfinished file of a WP.
 *
 * This module is isomorphic (no server imports): non-API route stubs and client code may use it.
 * Server-side stub factories (read models, hooks, models, API routes) live in
 * `@/server/contracts/stubs`.
 */

/** A work-package id as used in the migration plan: `P2-05`, `P2-05a`, `FIX-001`, `ADD-002`. */
export type WorkPackageId = `P${number}-${string}` | `FIX-${string}` | `ADD-${string}`;

const WORK_PACKAGE_ID = /^(P\d-\d{2}[a-z]?|FIX-\d{3}|ADD-\d{3})$/;

/** HTTP status returned by every stubbed route. */
export const NOT_IMPLEMENTED_STATUS = 501;

/** Returns true when `value` is a syntactically valid work-package id. */
export function isWorkPackageId(value: string): value is WorkPackageId {
  return WORK_PACKAGE_ID.test(value);
}

/**
 * The stub marker text: `Not implemented (WP P3-02)`.
 * Stub API routes return it as `error_message`; the DoD grep searches for it.
 */
export function notImplementedMessage(wp: WorkPackageId): string {
  return `Not implemented (WP ${wp})`;
}

/**
 * The response of a stubbed route handler: status 501 with the legacy error body shape
 * `{ "error_message": "Not implemented (WP <ID>)" }`.
 */
export function notImplementedResponse(wp: WorkPackageId): Response {
  return Response.json(
    { error_message: notImplementedMessage(wp) },
    { status: NOT_IMPLEMENTED_STATUS },
  );
}
