# P5-18 · Pages: tasks, task form, categories, settings

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** tasks are dropped. Do not claim. Its stubs keep the dropped marker.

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

- `web/src/app/(app)/task/[taskId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/taskcategories/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/taskcategory/[categoryId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/tasks/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/taskssettings/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/tasks/**`
- `web/tests/e2e/tasks.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-18
- `controllers/TasksController.php`
- `views/task*.blade.php`
- `public/viewjs/task*.js`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] Tasks overview (show done, filters, complete/undo), task form, categories list/form, settings.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/tasks/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/tasks.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /tasks` -> `(app)/tasks/page.tsx` (legacy view `tasks`)
- [ ] `GET /task/{taskId}` -> `(app)/task/[taskId]/page.tsx` (legacy view `taskform`)
- [ ] `GET /taskcategories` -> `(app)/taskcategories/page.tsx` (legacy view `taskcategories`)
- [ ] `GET /taskcategory/{categoryId}` -> `(app)/taskcategory/[categoryId]/page.tsx` (legacy view `taskcategoryform`)
- [ ] `GET /taskssettings` -> `(app)/taskssettings/page.tsx` (legacy view `taskssettings`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
