# P5-02 · Pages: users, permissions, sessions, user settings

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P2-01](P2-01-users-user-settings-permission-administration.md), [P4-01](P4-01-datatable-component-replaces-datatables-net.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04a](P8-04a-security-smoke-review-base.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No API key management and no locale setting.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/user/[userId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/user/[userId]/permissions/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/user/[userId]/sessions/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/users/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/usersettings/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/users/**`
- `web/tests/e2e/users.spec.ts`
- `web/src/server/api/route.ts` (adopted from P1-08: Fix: non-dynamic routes get context.params undefined in Next 16.5 (POST /api/users 500))
- `web/src/server/api/route.test.ts` (adopted from P1-08, P1-09: regression test for undefined params)
- `web/tests/helpers/cli/seed-rows.ts` (adopted from P1-12: tests and e2e seeding helper for P5-02)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-02
- `controllers/UsersController.php`
- `views/users.blade.php`
- `views/userform.blade.php`
- `views/userpermissions.blade.php`
- `views/managesessions.blade.php`
- `views/usersettings.blade.php`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] Users list, user form (picture upload), permission tree editor, sessions list (revoke), user settings page (locale, night mode, header clock, keep screen on, auto reload). _(not applicable: ADR-011)_
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/users/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/users.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /users` -> `(app)/users/page.tsx` (legacy view `users`)
- [x] `GET /user/{userId}` -> `(app)/user/[userId]/page.tsx` (legacy view `userform`)
- [x] `GET /user/{userId}/permissions` -> `(app)/user/[userId]/permissions/page.tsx` (legacy view `userpermissions`)
- [x] `GET /user/{userId}/sessions` -> `(app)/user/[userId]/sessions/page.tsx` (legacy view `managesessions`)
- [x] `GET /usersettings` -> `(app)/usersettings/page.tsx` (legacy view `usersettings`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists** (`web/src/features/users/`, pages in `web/src/app/(app)/users`, `user/[userId]`, `.../permissions`, `.../sessions`, `usersettings`):
- `loaders.ts` (server-only): `loadUsersList`, `loadUserForm(idParam)` (`new` = create), `loadUserPermissions`, `loadUserSessions`. Each ports the controller's `User::CheckPermission` (own user: USERS_EDIT_SELF, else USERS_EDIT; lists: USERS_READ) and 404s unknown ids.
- `users-list.tsx` (ListPage + DataTable `users-table`, row actions permissions/sessions/edit/delete; delete disabled for yourself).
- `user-form.tsx` (`UserForm`, `userFormSchema(mode)`, `passwordBase64`): EditPage + GrocyForm; "Change password" (edit only) enables the password fields; `?changepw=true` ticks it and focuses Password; Enter saves; redirects to /users.
- `permission-tree.ts` (pure, tested): `buildPermissionTree`, `togglePermission` (check_hierachy), `disabledPermissions`, `permissionsToSave`, `PERMISSION_LABELS`. `permissions-editor.tsx`: tree of checkboxes, self-ADMIN untick confirm, Save → PUT /api/users/{id}/permissions, toast "Permissions saved".
- `sessions-list.tsx`: DataTable `sessions-table` (Token type, Token hash + "This session" badge, Created/Expires/Last access with relative time, Client), sorted by last access desc, delete via DELETE /api/objects/sessions/{id}.
- `user-settings-form.tsx`: SettingsPage "User settings" with the display settings (auto reload, clock, keep screen on, night mode + time range).
- Tests: `permission-tree.test.ts`, `user-form.test.ts`, e2e `web/tests/e2e/users.spec.ts` (5 tests).

**Decision**: `p5-02-user-admin-pages` (untick unticks children per legacy JS, dropped permissions hidden but kept, picture slot only and kept on save, error toasts, 404s, usersettings without Language).

**Fix outside Owns**: adopted `web/src/server/api/route.ts`: in Next 16.5 `context.params` resolves to undefined on non-dynamic routes, so every POST/PUT to routes like `/api/users` answered 500 in the running app (unit tests passed a params object). Regression test added in `route.test.ts`. Pages before this fix could not create anything through such routes.

**Tips for dependants**:
- E2E: no login page yet (P5-01). Run `GROCY_DISABLE_AUTH=1 mp e2e <spec>`; the current user is user 1. A MongoDB replica set must run on 127.0.0.1:27017 (`mongod --replSet rs0`, then `replSetInitiate`); `mp setup` only installs the binary.
- `useFixture` trips the react-hooks lint rule in specs: call `resetFixture(fx)` inside `test.beforeAll` instead.
- `web/tests/helpers/cli/seed-rows.ts <table> '<json rows>'` replaces one table's rows in the running app's DB (for rows no fixture has, e.g. sessions).
- Search value `all` clears the filter: `listSearchValue` in `features/users/search.ts`.
- Server-side relative times: `formatTimeago(ts, ctx.clock.now())` in the loader, pass the strings down.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-2201 · Users list, user form, permission tree, sessions list and user settings pages with unit + e2e tests; fixed undefined params on non-dynamic API routes
