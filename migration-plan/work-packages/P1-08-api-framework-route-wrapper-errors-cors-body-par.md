# P1-08 · API framework (route wrapper, errors, body parsing, sanitisation, entity exposure)

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M |
| Model | sonnet |
| Effort | medium |
| Release | base |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md), [P1-03](P1-03-configuration-feature-flags-clock-logging.md), [P1-07](P1-07-generic-query-engine-legacy-query-order-limit-of.md) |
| Unblocks | [FIX-002](FIX-002-api-sanitiser-parity-gaps.md), [P2-01](P2-01-users-user-settings-permission-administration.md), [P2-09](P2-09-shopping-lists.md), [P2-18](P2-18-files-image-processing.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P3-06](P3-06-api-printing-external-barcode-lookup.md), [P3-08](P3-08-api-recipes.md), [P3-09](P3-09-api-chores.md) |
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

- [x] `apiRoute({ permission, auth, handler })` -> `{ GET, POST, PUT, DELETE, OPTIONS }` exports; resolves auth via the `AuthProvider` contract (implemented by P1-09), builds `RequestContext`, runs handler inside AsyncLocalStorage context.
- [x] Response helpers identical to legacy: `apiResponse(data, {cache})` (JSON, `Cache-Control: max-age=2592000` when cached), `emptyResponse(204)`, `genericError(message, 400)` -> `{ "error_message": ... }`.
- [x] Exception mapping like `ExceptionController`: API routes always return JSON `{ error_message, error_details? }`; `PermissionMissingError` -> 403, `HttpError` -> its code, unknown -> 500.
- [x] CORS headers on every `/api` response (`Access-Control-Allow-Origin: *`, methods, headers) and `OPTIONS` -> 200 empty. _(ADR-011: no CORS headers; `OPTIONS` -> 200 empty only.)_
- [x] JSON body parsing: require `Content-Type: application/json` where legacy does (`GetParsedAndFilteredRequestBody` -> 400 `Bad Content-Type`), sanitize every non-boolean/non-array value with an HTML sanitizer configured to match the legacy HTMLPurifier allow-list, then un-escape `&amp; &gt; &lt;` like legacy.
- [x] Entity exposure registry from `grocy.openapi.json` enums (`ExposedEntity`, `NoListing`, `NoEdit`, `NoDelete`, `EditRequiresAdmin`).
- [x] Fallback `app/api/[...notFound]/route.ts` -> JSON 404 like legacy.
- [x] Helpers for binary/file responses (images, ics, downloads).

## Out of scope

- Auth resolution (P1-09)
- Individual endpoints (Phase 3)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Unit tests for error mapping, CORS, content-type check, sanitizer parity on a corpus of tricky HTML (script tags, styles, iframes, data URIs).
- [x] One demo route (`/api/system/time` stub) exercises the full stack in an integration test. _(A demo `/api/system/time` route defined in `route.test.ts`, since the real file is P2-21's; no DB needed, so a unit test.)_

## Notes & pitfalls

- Next.js answers unsupported methods with 405 automatically; legacy Slim also returns 405 - verify body shape in contract tests.

## Handoff notes

**What exists** (`web/src/server/api/`, import from `@/server/api`):

- `apiRoute({ GET: { permission?, auth?, handler }, … })` (`route.ts`): resolves the context, checks the static permission (403 `Permission missing: X`), runs the handler in `runWithRequestContext`, maps errors. `OPTIONS` is always exported (200, empty). Params: Next.js params as strings, catch-all arrays joined with `/`. `body()` is memoised per request.
- `createApiRoute({ resolveContext })` builds the same factory with your own `ApiContextResolver`. Use it in tests.
- `context.ts`: `resolveApiRequestContext` is a **stub that rejects with 501 (P1-09)**, so every real route answers 501 until P1-09 wires auth in (notes/P1-09__P1-08__api-context-resolver.md, which asks HUMAN for the ownership).
- Responses (`responses.ts`): `apiResponse(data, { cache?, status? })`, `emptyResponse(204)`, `genericError(msg, 400)`, `fileResponse(body, { contentType, fileName?, disposition?, cache? })`, `CACHE_CONTROL_CACHED`.
- `errorResponse(error, { details? })` (`errors.ts`): `HttpError` -> its status, anything else -> 500 (logged; 501 is not). `error_details.stack_trace` only in `dev` mode (deviation: legacy always sent it).
- `parseRequestBody` (`body.ts`) and `filterRequestBody`/`filterBodyValue`/`purifyHtml`/`filterStyle` (`sanitize.ts`): the port of `GetParsedAndFilteredRequestBody`. `null` -> `""`; numbers stay numbers (deviation; non-integers rounded to 14 significant digits like PHP); strings purified with `sanitize-html` set up to behave like HTMLPurifier (allow-list, CSS property filter with colour names -> hex, data URIs only for PNG/JPEG/GIF, generated `alt`, unique ids), then `&amp; &gt; &lt;` un-escaped.
- `sanitize-corpus/`: 67 inputs with the **real HTMLPurifier 4.19 output** (`purify.php`, README to regenerate). 66 match; the one known difference is listed in `sanitize.test.ts`.
- `exposure.ts`: `EXPOSED_ENTITIES`, `NO_LISTING/NO_EDIT/NO_DELETE/EDIT_REQUIRES_ADMIN_ENTITIES`, `isExposedEntity`, `canListEntity`, `canEditEntity`, `canDeleteEntity`, `editRequiresAdmin`. The test checks them against `grocy.openapi.json` minus the ADR-011 drops (batteries + `battery_charge_cycles`, tasks, task categories, equipment, userfields/entities/objects, api_keys).
- `app/api/[...notFound]/route.ts`: `404 {"error_message":"Not found"}` for GET/POST/PUT/DELETE/PATCH/OPTIONS, no auth.

**Deviations**: no CORS (ADR-011). `Content-Type` is compared by media type, so `application/json; charset=utf-8` is accepted. A body that is not a JSON object -> 400 (`Invalid JSON in request body`, `The request body must be a JSON object`). Unsupported methods on a known route: Next.js answers 405 with an empty body.

**Tips**: handlers that catch domain errors like legacy controllers (`catch (\Exception $ex) -> GenericErrorResponse`) should catch `GrocyError` themselves and return `genericError(e.message)`; uncaught errors become 500. Per-entity permissions on `/objects` are checked inside the handler. Notes: P1-09 (resolver), P1-04 (body value types).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-12 agent-c31f: implemented and tested the framework (sanitiser checked against real HTMLPurifier output). Done by an opus/medium session that the human allowed to claim this sonnet/medium WP; the claim says sonnet/medium because `mp claim` needs an exact match. Next: P1-09 wires the context resolver.
