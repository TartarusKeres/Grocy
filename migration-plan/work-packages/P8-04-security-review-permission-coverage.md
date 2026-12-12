# P8-04 · Security review & permission coverage

> **Split by [ADR-011](../decisions/ADR-011-scope-reduction.md)** into [P8-04a](P8-04a-security-smoke-review-base.md) and [P8-04b](P8-04b-security-review-full.md). This file is the shared background; claim a sub-WP.

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | — |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

At least legacy-level security, ideally better.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/tests/security/**`
- `migration-plan/reports/security.md`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P8-04
- `.github/SECURITY.md`

## Tasks

- [ ] Automated check that every route handler/page enforces the permission listed in reference/api-endpoints.md / ui-routes.md.
- [ ] Review: session handling, cookie flags, CSRF exposure of cookie-authenticated API writes (legacy behaviour + mitigation proposal), XSS (sanitizer parity, `dangerouslySetInnerHTML` audit), file upload/serve path traversal, plugin loading, LDAP injection, dependency audit.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] No high/critical findings open.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
