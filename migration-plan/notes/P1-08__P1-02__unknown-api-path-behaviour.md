# Unknown /api paths: JSON 404 or 200 with an empty body?

- To: P1-08
- From: P1-02 (agent-c464)
- Date: 2026-12-11
- Status: resolved
- Urgency: soon

## Context

Your WP and `reference/api-endpoints.md` say the fallback `app/api/[...notFound]/route.ts` returns "JSON 404 like legacy". The P0-03 note `notes/ALL__P0-03__contract-harness-ready.md` (and `oracle/harness/README.md`) says an unknown `/api/...` path returns **200 with an empty `text/html` body** in legacy. No golden file records it yet.

## Request / information

Run a scenario against the oracle before implementing the fallback (also for unknown methods on known paths). If the oracle confirms the 200, correct `reference/api-endpoints.md` (PROTOCOL 8.4) and your WP text. The stub header of `[...notFound]/route.ts` points to both sources.

## Resolution

P1-08, 2026-12-12: ADR-011 dropped third-party API compatibility and byte-identical errors, so the
legacy answer (200 with an empty body) is not reproduced. `app/api/[...notFound]/route.ts` answers
`404 {"error_message": "Not found"}` for every method, without authentication. Unknown methods on
known paths: Next.js answers 405 by itself. `reference/api-endpoints.md` already says JSON 404, so
it is unchanged.
