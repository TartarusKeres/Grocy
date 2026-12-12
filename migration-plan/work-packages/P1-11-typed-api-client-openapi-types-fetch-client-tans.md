# P1-11 · Typed API client (OpenAPI types, fetch client, TanStack Query setup)

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | S |
| Model | sonnet |
| Effort | low |
| Release | base |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md) |
| Unblocks | [P4-01](P4-01-datatable-component-replaces-datatables-net.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

All client-side writes go through the public `/api` with generated types.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/client/api/**`
- `web/scripts/gen-api-types.ts`
- `web/src/generated/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-11
- `grocy.openapi.json`
- `public/js/grocy.js (Grocy.Api.*)`
- `migration-plan/decisions/ADR-010-read-write-paths.md`

## Tasks

- [x] Generate types from `grocy.openapi.json` with `openapi-typescript` into `src/generated/openapi.d.ts` (script done; `predev`/`prebuild` hook deferred to HUMAN, see handoff).
- [x] `openapi-fetch` client with base path support, JSON error parsing into a typed `GrocyApiError` (`error_message`).
- [x] TanStack Query provider, query-key conventions (`["objects", entity, params]`, `["stock", ...]`), mutation helper that invalidates keys and shows a toast with the legacy error text.
- [x] File upload helper equivalent to `Grocy.Api.UploadFile` (base64 file name in path, binary body).

## Out of scope

- Hooks per domain (owned by the Phase 4/5 WPs that need them, inside their own folders)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Types regenerate deterministically; a sample typed call compiles and is covered by a unit test with a mocked fetch.

## Notes & pitfalls

- If the OpenAPI spec turns out to be wrong/incomplete for an endpoint, do **not** edit `grocy.openapi.json` silently; record a note to the owning Phase 3 WP / HUMAN (the spec is part of the public contract).

## Handoff notes

**Built** (`web/src/client/api/`, import from `@/client/api`):
- `api` / `createApiClient(fetch?, origin?)`: openapi-fetch client typed with generated `paths`, base `${NEXT_PUBLIC_GROCY_BASE_PATH}/api`. Any non-2xx throws `GrocyApiError` (`status`, `message` = legacy `error_message`, `body`).
- `uploadFile(file, group, fileName)`: port of `Grocy.Api.UploadFile`.
- `QueryProvider`, `makeQueryClient` (mutation errors toast via sonner), `queryKeys.objects/stock`, `useApiMutation(fn, invalidateKeys)`.
- `web/scripts/gen-api-types.ts` writes committed `src/generated/openapi.d.ts` (`pnpm exec tsx scripts/gen-api-types.ts`).

**Deviations / gaps**
- No `predev`/`prebuild` hook: `package.json` is not mine. Asked HUMAN (`notes/HUMAN__P1-11__openapi-gaps-and-predev-hook.md`).
- Spec has 5 undefined `ExposedEntity_*` schemas; generator fills them as `string` in memory.
- `QueryProvider` is not mounted in a layout yet (P1-13 owns layouts).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
- 2026-12-12 agent-ccfb: implemented client, upload, query setup, generator, unit tests; check/lint/format green. Done.
