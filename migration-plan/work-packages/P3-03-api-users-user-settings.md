# P3-03 · API: users & user settings

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | M (about one session) |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](P0-03-contract-test-harness-record-verify.md), [P2-01](P2-01-users-user-settings-permission-administration.md) |
| Unblocks | [P5-02](P5-02-pages-users-permissions-sessions-user-settings.md), [P8-01](P8-01-full-api-compatibility-verification.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04](P8-04-security-review-permission-coverage.md) |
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
