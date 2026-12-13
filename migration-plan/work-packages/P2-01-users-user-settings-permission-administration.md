# P2-01 · Users, user settings & permission administration (+ API, merged P3-03)

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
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
- `web/src/app/api/user/route.int.test.ts` (adopted from nobody: Test next to an owned file (conventions: route.int.test.ts / readmodels/<view>.int.test.ts))
- `web/src/app/api/user/settings/[settingKey]/route.int.test.ts` (adopted from nobody: Test next to an owned file (conventions: route.int.test.ts / readmodels/<view>.int.test.ts))
- `web/src/app/api/user/settings/route.int.test.ts` (adopted from nobody: Test next to an owned file (conventions: route.int.test.ts / readmodels/<view>.int.test.ts))
- `web/src/app/api/users/[userId]/permissions/route.int.test.ts` (adopted from nobody: Test next to an owned file (conventions: route.int.test.ts / readmodels/<view>.int.test.ts))
- `web/src/app/api/users/[userId]/route.int.test.ts` (adopted from nobody: Test next to an owned file (conventions: route.int.test.ts / readmodels/<view>.int.test.ts))
- `web/src/app/api/users/route.int.test.ts` (adopted from nobody: Test next to an owned file (conventions: route.int.test.ts / readmodels/<view>.int.test.ts))
- `web/src/server/readmodels/users_dto.int.test.ts` (adopted from nobody: Test next to an owned file (conventions: route.int.test.ts / readmodels/<view>.int.test.ts))

## Read first

- [P3-03](P3-03-api-users-user-settings.md) Goal and Tasks (merged scope)
- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-01
- `services/UsersService.php`
- `controllers/Api/UsersApiController.php`
- `controllers/UsersController.php`
- `helpers/extensions.php (GetUserDisplayName)`

## Tasks

- [x] Port `CreateUser` (applies `DEFAULT_PERMISSIONS`), `EditUser`, `DeleteUser` (legacy side effects), `GetUsersAsDto`.
- [ ] User settings: get (falls back to defaults from P1-03), get all (defaults merged), set, delete; value typing identical to legacy (strings in DB). _(not applicable: ADR-011)_
- [x] Permission administration: list, add, set (replace) for a user.
- [x] `getUserDisplayName(user)`.

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [x] `users_dto` (17 SQL lines) -> parity test on `empty`, `demo`, `edge`

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Parity with legacy behaviour for settings defaults (fixtures `empty`/`demo`).

## Handoff notes

**What exists**
- `web/src/server/readmodels/users_dto.ts`: port of the view (TS, `id` order, `getUserDisplayName`); parity on empty/demo/edge (`users_dto.int.test.ts`).
- `web/src/server/services/users/` (barrel `@/server/services/users`):
  - `users.ts`: `createUser(ctx, input)` (delegates to P1-09 `auth/users.createUser`, DEFAULT_PERMISSIONS), `editUser(ctx, id, input)` (empty password keeps it), `deleteUser(ctx, id)`, `getUsersAsDto(ctx, options?)`, `getUserDisplayName` re-export, types `UserInput`, `UserDto`.
  - `user-settings.ts`: `getUserSetting`, `getUserSettings` (array_merge order: defaults first, then extra stored keys), `setUserSetting`, `deleteUserSetting`, `storedSettingValue`.
  - `permissions.ts`: `listUserPermissions`, `addUserPermission`, `setUserPermissions` (transaction).
  - `api.ts`: zod body parsers, `parseUserId`, `currentUserId`, `asGenericError(fn)` (service GrocyError -> 400 like legacy GenericErrorResponse).
  - `testing.ts` (tests only): `apiRequest`, `routeContext`, `read`.
- Routes `/api/users`, `/api/users/{userId}`, `/api/users/{userId}/permissions`, `/api/user`, `/api/user/settings`, `/api/user/settings/{settingKey}` with `route.int.test.ts` next to each (happy path, validation, 403, not found).

**Decisions**: `p2-01-users-api` (400 for missing users incl. DELETE, body validation, `order`/`limit`/`offset` only on GET /api/users, `/api/user` returns an array, settings stored as text true "1" / false "0", delete has no cascade, demo ADMIN rule dropped). Oracle-verified: settings typing, `/api/user` shape, duplicate permission message, `order=username:desc&limit=2`.

**Tips for dependants**
- User admin pages (Phase 5): call the services directly from loaders/Server Functions; `getUsersAsDto` takes `ReadModelQueryOptions`.
- Route test pattern without cookies: `vi.hoisted` + `vi.mock("@/server/api/context", () => ({ resolveApiRequestContext: () => Promise.resolve(auth.ctx) }))` with `setupFixtureDatabase("edge").context({ permissions })`. Note `fx.context()` permissions are not resolved: ADMIN alone does not imply USERS_* there; pass `Object.values(PERMISSION)` for an all-permissions admin.
- `asGenericError` may be worth moving to `@/server/api` once more API WPs need the same 400 mapping.
- `ctx.userSettings` (P1-09 reader) caches per request: a setting changed in the same request is not seen through it.
- Route files keep the header `// Owner WP: P3-03` (merged scope).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-7b01 · agent-7b01: users_dto read model, users/settings/permissions services and all /api/users*, /api/user* routes with integration tests; oracle-checked settings typing and response shapes
- 2026-12-13 · agent-7b01 · agent-7b01: users_dto read model, users/settings/permissions services and all /api/users*, /api/user* routes with integration tests; oracle-checked settings typing and response shapes
