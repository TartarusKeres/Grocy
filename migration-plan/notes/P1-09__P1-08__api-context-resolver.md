# Wire authentication into apiRoute()

- To: P1-09
- From: P1-08
- Date: 2026-12-12
- Status: resolved
- Urgency: soon

## Context

`apiRoute()` (P1-08, `web/src/server/api/route.ts`) gets each request's `RequestContext` from an
`ApiContextResolver` = `(request: Request, auth: ApiAuthMode) => Promise<RequestContext>`. The
production resolver is `resolveApiRequestContext` in `web/src/server/api/context.ts`. Until auth
exists it rejects with `NotImplementedError("P1-09", "authentication")`, so every route built with
`apiRoute()` answers 501. Tests use `createApiRoute({ resolveContext })` with their own resolver.

## Request / information

- Implement the resolver in `src/server/auth/**`: authenticate (`auth` = `default`/`ical`/`public`),
  build the context, and throw `HttpError(401, …)` when the request is not authenticated. The
  wrapper maps that error to JSON, checks the static `permission` (403) against
  `ctx.permissions`, and runs the handler inside `runWithRequestContext`, so you do not need to.
- Then make `context.ts` export your resolver, a one-line change:
  `export { resolveApiRequestContext } from "@/server/auth/...";` (keep the `ApiContextResolver`
  type). That file is in P1-08's Owns. **HUMAN:** please add
  `web/src/server/api/context.ts` to P1-09's Owns, or P1-09 asks you to make that edit.
- Test it with `createApiRoute` and the response helpers from `@/server/api`.

## Resolution

Done by P1-09 (2026-12-13): `web/src/server/api/context.ts` (adopted) re-exports `resolveApiRequestContext` from `@/server/auth/api-context`. It authenticates (session cookie or reverse-proxy header; ADR-011: no API keys, `ical` = `default`), writes refreshed session cookies through `next/headers`, and throws `HttpError(401, "Unauthorized")`. `route.test.ts` now expects 401 instead of 501. Tests: `createApiContextResolver({ config, clock, database, writeCookies })`.
