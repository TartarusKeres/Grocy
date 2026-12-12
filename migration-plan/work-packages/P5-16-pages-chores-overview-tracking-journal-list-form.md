# P5-16 · Pages: chores (overview, tracking, journal, list, form, settings)

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | sonnet |
| Effort | high |
| Release | B3 |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-09](P3-09-api-chores.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P4-03](P4-03-date-time-pickers-with-grocy-shortcuts.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-12](P4-12-chore-battery-calendar-cards.md) |
| Unblocks | [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Ignore userfields, battery and calendar references.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/chore/[choreId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/chores/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/choresjournal/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/choresoverview/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/choressettings/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/choretracking/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/chores/**`
- `web/tests/e2e/chores.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-16
- `controllers/ChoresController.php`
- `views/chores*.blade.php`
- `views/choreform.blade.php`
- `views/choretracking.blade.php`
- `public/viewjs/chores*.js`
- `public/viewjs/choreform.js`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] Overview with due filters and quick track/skip/reschedule (swap buttons setting), tracking page, journal with undo, chores list (merge), chore form (all period types with config UIs, assignments, product consumption), settings.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/chores/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/chores.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /choresoverview` -> `(app)/choresoverview/page.tsx` (legacy view `choresoverview`)
- [ ] `GET /choretracking` -> `(app)/choretracking/page.tsx` (legacy view `choretracking`)
- [ ] `GET /choresjournal` -> `(app)/choresjournal/page.tsx` (legacy view `choresjournal`)
- [ ] `GET /chores` -> `(app)/chores/page.tsx` (legacy view `chores`)
- [ ] `GET /chore/{choreId}` -> `(app)/chore/[choreId]/page.tsx` (legacy view `choreform`)
- [ ] `GET /choressettings` -> `(app)/choressettings/page.tsx` (legacy view `choressettings`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
