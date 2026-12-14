# P8-04b · Security review & permission coverage (full)

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | [P8-04a](P8-04a-security-smoke-review-base.md), all P3, all P5 |
| Unblocks | [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P8-04 (ADR-011) |

## Goal

Full security review and permission coverage for all releases.

## Owns (exclusive write scope)

- `web/tests/security/full/**`
- `migration-plan/reports/security.md`
- `web/src/features/products/query.ts` (adopted from P5-05: P8-04b finding M1: bypassable returnto checks (open redirect))
- `web/src/features/product-form/values.ts` (adopted from P2-18, P5-06: P8-04b finding M1: bypassable returnto checks (open redirect))
- `web/src/features/stock-overview/server/loaders.ts` (adopted from P5-07: P8-04b finding M1: bypassable returnto checks (open redirect))
- `web/src/features/purchase/server/load.ts` (adopted from P5-08: P8-04b finding M1: bypassable returnto checks (open redirect))
- `web/src/lib/return-path.ts` (adopted from nobody: P8-04b finding M1: bypassable returnto checks (open redirect))
- `web/src/app/(app)/product/[productId]/page.tsx` (adopted from P5-06: P8-04b M1: sanitize returnto at the page)

## Read first

- `mp brief P8-04b` (includes PROTOCOL rules, dependency handoffs and notes)
- [P8-04](P8-04-security-review-permission-coverage.md) (parent)
- [P8-04a](P8-04a-security-smoke-review-base.md) report

## Tasks

- [x] Extend the permission check to every route; review file uploads (P2-18), external lookup plugins (P2-17) and anything added since P8-04a.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Report written; every high finding has a FIX WP or is fixed.

## Notes & pitfalls

## Handoff notes

**What exists**
- `migration-plan/reports/security.md`: full review, verdict green for release C provided FIX-007 lands. Findings M1 (fixed here), L1-L3 (accepted, legacy).
- `web/tests/security/full/`: `objects-permissions.int.test.ts` (every exposed entity x POST/PUT/DELETE needs exactly its legacy permission; secret tables never served), `user-secrets.int.test.ts` (no hashes/tokens from /api/users, /api/user), `files.int.test.ts` (path traversal, group whitelist, Content-Disposition, sandboxed HTML/SVG), `input-types.int.test.ts` (non-scalar JSON values rejected on write), `return-paths.test.ts` (safeReturnPath cases; no bare `startsWith("//")`; every returnto reader uses the helper).
- `web/src/lib/return-path.ts`: `safeReturnPath(value)` resolves against a fixed origin, returns path+query+hash or null.

**Fix (M1, decision `p8-04b-return-path`)**
- Open redirect via `returnto=/\evil` or `/%09/evil`: adopted and fixed `features/products/query.ts`, `features/product-form/values.ts`, `features/stock-overview/server/loaders.ts`, `features/purchase/server/load.ts`, `app/(app)/product/[productId]/page.tsx`.

**Reviewed OK**: FIX-006 CSRF guard, files API, barcode plugin loader (name only from config, files API cannot write to plugins/), NoSQL injection paths, XSS sinks, `pnpm audit` clean.

**Tips for dependants**
- A new page that reads `returnto` must call `safeReturnPath` from `@/lib/return-path` (the static test fails otherwise; list pass-through files in `CHECKED_UPSTREAM`).
- FIX-007 may also take L1 (upload size limit) and L3 (`Cache-Control: private` on files).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-14 · agent-e262 · Full security review: tests for every /api/objects entity, files traversal, user secrets, input types, returnto; fixed open redirect (M1); report security.md
