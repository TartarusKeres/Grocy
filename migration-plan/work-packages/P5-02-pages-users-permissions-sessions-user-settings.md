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

- [ ] Users list, user form (picture upload), permission tree editor, sessions list (revoke), user settings page (locale, night mode, header clock, keep screen on, auto reload).
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/users/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/users.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /users` -> `(app)/users/page.tsx` (legacy view `users`)
- [ ] `GET /user/{userId}` -> `(app)/user/[userId]/page.tsx` (legacy view `userform`)
- [ ] `GET /user/{userId}/permissions` -> `(app)/user/[userId]/permissions/page.tsx` (legacy view `userpermissions`)
- [ ] `GET /user/{userId}/sessions` -> `(app)/user/[userId]/sessions/page.tsx` (legacy view `managesessions`)
- [ ] `GET /usersettings` -> `(app)/usersettings/page.tsx` (legacy view `usersettings`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
