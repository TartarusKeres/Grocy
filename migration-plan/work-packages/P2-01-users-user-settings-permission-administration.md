# P2-01 · Users, user settings & permission administration (+ API, merged P3-03)

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | sonnet |
| Effort | medium |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| Unblocks | [P2-13](P2-13-chores.md), [P5-02](P5-02-pages-users-permissions-sessions-user-settings.md), [P8-04a](P8-04a-security-smoke-review-base.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

User CRUD, per-user settings with defaults, and permission assignment.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No `locale` user setting UI or logic.
- Merged scope: P3-03 (users & user-settings API). Its Owns are listed below and its tasks apply, with integration tests against Next.js instead of PHP golden files.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/users/**`
- `web/src/server/readmodels/users_dto.ts`

Merged from [P3-03](P3-03-api-users-user-settings.md) (ADR-011):

- `web/src/app/api/user/route.ts`
- `web/src/app/api/user/settings/[settingKey]/route.ts`
- `web/src/app/api/user/settings/route.ts`
- `web/src/app/api/users/[userId]/permissions/route.ts`
- `web/src/app/api/users/[userId]/route.ts`
- `web/src/app/api/users/route.ts`

## Read first

- [P3-03](P3-03-api-users-user-settings.md) Goal and Tasks (merged scope)
- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-01
- `services/UsersService.php`
- `controllers/Api/UsersApiController.php`
- `controllers/UsersController.php`
- `helpers/extensions.php (GetUserDisplayName)`

## Tasks

- [ ] Port `CreateUser` (applies `DEFAULT_PERMISSIONS`), `EditUser`, `DeleteUser` (legacy side effects), `GetUsersAsDto`.
- [ ] User settings: get (falls back to defaults from P1-03), get all (defaults merged), set, delete; value typing identical to legacy (strings in DB).
- [ ] Permission administration: list, add, set (replace) for a user.
- [ ] `getUserDisplayName(user)`.

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [ ] `users_dto` (17 SQL lines) -> parity test on `empty`, `demo`, `edge`

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Parity with legacy behaviour for settings defaults (fixtures `empty`/`demo`).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
