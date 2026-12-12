# P1-08 · API framework (route wrapper, errors, body parsing, sanitisation, entity exposure)

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M |
| Model | sonnet |
| Effort | medium |
| Release | base |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md), [P1-03](P1-03-configuration-feature-flags-clock-logging.md), [P1-07](P1-07-generic-query-engine-legacy-query-order-limit-of.md) |
| Unblocks | [P2-01](P2-01-users-user-settings-permission-administration.md), [P2-09](P2-09-shopping-lists.md), [P2-18](P2-18-files-image-processing.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P3-06](P3-06-api-printing-external-barcode-lookup.md), [P3-08](P3-08-api-recipes.md), [P3-09](P3-09-api-chores.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

`apiRoute()` makes every route handler behave like the legacy Slim stack without per-route boilerplate.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No CORS handling and no byte-identical legacy error bodies. Use one consistent JSON error shape (`{ "error_message": string }`) and correct status codes.
- The entity exposure list excludes dropped entities (batteries, tasks, task categories, equipment, userentities, userobjects, userfields, api_keys).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/api/**`
- `web/src/app/api/[...notFound]/route.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-08
- `controllers/Api/BaseApiController.php`
- `controllers/ExceptionController.php`
- `middleware/CorsMiddleware.php`
- `middleware/JsonMiddleware.php`
- `controllers/Api/GenericEntityApiController.php (exposure checks)`
- `grocy.openapi.json (ExposedEntity* enums)`
- `migration-plan/decisions/ADR-003-api-compatibility.md`

## Tasks

- [ ] `apiRoute({ permission, auth, handler })` -> `{ GET, POST, PUT, DELETE, OPTIONS }` exports; resolves auth via the `AuthProvider` contract (implemented by P1-09), builds `RequestContext`, runs handler inside AsyncLocalStorage context.
- [ ] Response helpers identical to legacy: `apiResponse(data, {cache})` (JSON, `Cache-Control: max-age=2592000` when cached), `emptyResponse(204)`, `genericError(message, 400)` -> `{ "error_message": ... }`.
- [ ] Exception mapping like `ExceptionController`: API routes always return JSON `{ error_message, error_details? }`; `PermissionMissingError` -> 403, `HttpError` -> its code, unknown -> 500.
- [ ] CORS headers on every `/api` response (`Access-Control-Allow-Origin: *`, methods, headers) and `OPTIONS` -> 200 empty.
- [ ] JSON body parsing: require `Content-Type: application/json` where legacy does (`GetParsedAndFilteredRequestBody` -> 400 `Bad Content-Type`), sanitize every non-boolean/non-array value with an HTML sanitizer configured to match the legacy HTMLPurifier allow-list, then un-escape `&amp; &gt; &lt;` like legacy.
- [ ] Entity exposure registry from `grocy.openapi.json` enums (`ExposedEntity`, `NoListing`, `NoEdit`, `NoDelete`, `EditRequiresAdmin`).
- [ ] Fallback `app/api/[...notFound]/route.ts` -> JSON 404 like legacy.
- [ ] Helpers for binary/file responses (images, ics, downloads).

## Out of scope

- Auth resolution (P1-09)
- Individual endpoints (Phase 3)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Unit tests for error mapping, CORS, content-type check, sanitizer parity on a corpus of tricky HTML (script tags, styles, iframes, data URIs).
- [ ] One demo route (`/api/system/time` stub) exercises the full stack in an integration test.

## Notes & pitfalls

- Next.js answers unsupported methods with 405 automatically; legacy Slim also returns 405 - verify body shape in contract tests.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
