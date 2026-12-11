# P2-01 · Users, user settings & permission administration

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M (about one session) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | [P2-13](P2-13-chores.md), [P3-03](P3-03-api-users-user-settings.md), [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P6-03](P6-03-demo-mode-demo-data-generator.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

User CRUD, per-user settings with defaults, and permission assignment.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/users/**`
- `web/src/server/readmodels/users_dto.ts`

## Read first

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
