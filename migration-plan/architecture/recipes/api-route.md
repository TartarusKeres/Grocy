# API route (`web/src/app/api/**/route.ts`)

1. Replace the stub with `export const { GET, POST, OPTIONS } = apiRoute({ GET: { permission, handler } })` (P1-08). Methods and permissions: the stub header or `mp ref api <path>`.
2. Handler = parse + validate (zod) → call the service → return. No business logic in the handler.
3. Errors: throw `GrocyError` subclasses; reuse the legacy message (`mp php <Controller>::<Method>`).
4. ADR-011: no API keys, no CORS logic, no golden files. Keep the legacy path and JSON shape where it costs nothing (the typed client follows `grocy.openapi.json`).
5. Test `route.int.test.ts` next to the route: happy path, validation error, missing permission (403), not found.
6. Routes of dropped features keep their stub; add `// Dropped by ADR-011`.

Worked example: _(appended by the first done API WP)_
