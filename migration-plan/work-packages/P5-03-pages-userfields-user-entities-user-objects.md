# P5-03 · Pages: userfields, user entities, user objects

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** userfields, user entities and user objects are dropped. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md) |
| Unblocks | [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/userentities/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/userentity/[userentityId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/userfield/[userfieldId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/userfields/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/userobject/[userentityName]/[userobjectId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/userobjects/[userentityName]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/userfields/**`
- `web/tests/e2e/userfields.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-03
- `controllers/GenericEntityController.php`
- `views/userfields.blade.php`
- `views/userfieldform.blade.php`
- `views/userentities.blade.php`
- `views/userentityform.blade.php`
- `views/userobjects.blade.php`
- `views/userobjectform.blade.php`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] Userfield list/form (all types, config per type), user entity list/form (sidebar flag, icon class), user objects list/form for any user entity.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/userfields/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/userfields.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /userfields` -> `(app)/userfields/page.tsx` (legacy view `userfields`)
- [ ] `GET /userfield/{userfieldId}` -> `(app)/userfield/[userfieldId]/page.tsx` (legacy view `userfieldform`)
- [ ] `GET /userentities` -> `(app)/userentities/page.tsx` (legacy view `userentities`)
- [ ] `GET /userentity/{userentityId}` -> `(app)/userentity/[userentityId]/page.tsx` (legacy view `userentityform`)
- [ ] `GET /userobjects/{userentityName}` -> `(app)/userobjects/[userentityName]/page.tsx` (legacy view `userobjects`)
- [ ] `GET /userobject/{userentityName}/{userobjectId}` -> `(app)/userobject/[userentityName]/[userobjectId]/page.tsx` (legacy view `userobjectform`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
