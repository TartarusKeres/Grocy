# P3-03 · API: users & user settings (merged into P2-01)

> **Merged into [P2-01](P2-01-users-user-settings-permission-administration.md) by [ADR-011](../decisions/ADR-011-scope-reduction.md).** P2-01 owns and delivers this scope; contract scenarios and golden files are replaced by integration tests. Do not claim.

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| Unblocks | [P8-03](P8-03-performance-large-datasets.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

User administration API.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/users/**`
- `oracle/golden/users/**`
- `web/src/app/api/user/route.ts`
- `web/src/app/api/user/settings/[settingKey]/route.ts`
- `web/src/app/api/user/settings/route.ts`
- `web/src/app/api/users/[userId]/permissions/route.ts`
- `web/src/app/api/users/[userId]/route.ts`
- `web/src/app/api/users/route.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-03
- `controllers/Api/UsersApiController.php`

## Tasks

- [ ] All `/api/users*` and `/api/user*` operations incl. self-edit rules (`USERS_EDIT_SELF`).

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/users` (USERS_READ) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/users` (USERS_CREATE) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `PUT /api/users/{userId}` (USERS_EDIT, USERS_EDIT_SELF) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `DELETE /api/users/{userId}` (USERS_EDIT) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/users/{userId}/permissions` (ADMIN) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/users/{userId}/permissions` (ADMIN) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `PUT /api/users/{userId}/permissions` (ADMIN) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/user` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/user/settings` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/user/settings/{settingKey}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `PUT /api/user/settings/{settingKey}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `DELETE /api/user/settings/{settingKey}` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
