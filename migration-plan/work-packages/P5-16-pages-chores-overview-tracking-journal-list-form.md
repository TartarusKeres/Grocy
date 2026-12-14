# P5-16 · Pages: chores (overview, tracking, journal, list, form, settings)

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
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

- [x] Overview with due filters and quick track/skip/reschedule (swap buttons setting), tracking page, journal with undo, chores list (merge), chore form (all period types with config UIs, assignments, product consumption), settings.
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/chores/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/chores.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /choresoverview` -> `(app)/choresoverview/page.tsx` (legacy view `choresoverview`)
- [x] `GET /choretracking` -> `(app)/choretracking/page.tsx` (legacy view `choretracking`)
- [x] `GET /choresjournal` -> `(app)/choresjournal/page.tsx` (legacy view `choresjournal`)
- [x] `GET /chores` -> `(app)/chores/page.tsx` (legacy view `chores`)
- [x] `GET /chore/{choreId}` -> `(app)/chore/[choreId]/page.tsx` (legacy view `choreform`)
- [x] `GET /choressettings` -> `(app)/choressettings/page.tsx` (legacy view `choressettings`)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists** (`web/src/features/chores/`, pages in `web/src/app/(app)/{choresoverview,choretracking,choresjournal,chores,chore/[choreId],choressettings}/page.tsx`):
- `server/loaders.ts`: `loadChoresOverview(ctx, searchParams)` (rows of chores_current with due type, date cells, assignee names, counts, `?user=`), `loadChoreTracking`, `loadChoresJournal(ctx, sp)` (`months` default 12, `chore`, `embedded`), `loadChoresList(ctx, includeDisabled)`, `loadChoreForm(ctx, id | "new")` (null for unknown ids; `tracked` locks the start date).
- `api.ts` (typed client): `trackChore`, `undoChoreExecution`, `calculateNextAssignments`, `mergeChores`, `saveChore`, `deleteChore`.
- `logic.ts`: period/assignment type labels and order, schedule/assignment explanation texts, `weekdaysOf`/`weekdaysConfig`, `normalisePeriod`, `choreDueType`, `matchesStatus`, `overviewTrackedTime`.
- Components: `ChoresOverview` (status chips, Status/Assignment filters, track/skip/track-now with swap setting, reschedule dialog, chore card dialog), `ChoreTracking` (BookingPage + `ChorePicker` with grocycode `grcy:c:<id>` + camera button, OK/Skip, toast with Undo, ChoreCard side card), `ChoresJournal`, `ChoresList` (+ `MergeChoresDialog`), `ChoreForm` (all period types, weekdays, assignees, product consumption, Grocycode image + Download), `ChoresSettings`.
- Tests: `logic.test.ts` (5), `server/loaders.int.test.ts` (5, edge), e2e `web/tests/e2e/chores.spec.ts` (6, one per page; passes with GROCY_DISABLE_AUTH=1).

**Decision**: `p5-16-chores-pages` (server reload after tracking instead of in-place row updates, journal as a link not an embedded dialog, assignees as a checkbox list, journal shows inactive chore names, list Clear filter only clears search).

**Dropped (ADR-011)**: userfields, "Print … on label printer".

**Tips for dependants**
- `ChorePicker`/`choreIdForGrocycode` in `components/chore-picker.tsx` resolve chore grocycodes for other scanners.
- Overview counts and row tones are server-side; the page reloads after every track (router.refresh).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-14 · agent-d97e · Chores pages: overview, tracking, journal, list (merge), form, settings; loaders, logic tests, e2e
