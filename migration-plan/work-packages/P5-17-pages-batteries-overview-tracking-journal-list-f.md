# P5-17 · Pages: batteries (overview, tracking, journal, list, form, settings)

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** batteries are dropped. Do not claim. Its stubs keep the dropped marker.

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

- `web/src/app/(app)/batteries/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/batteriesjournal/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/batteriesoverview/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/batteriessettings/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/battery/[batteryId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/batterytracking/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/batteries/**`
- `web/tests/e2e/batteries.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-17
- `controllers/BatteriesController.php`
- `views/batter*.blade.php`
- `public/viewjs/batter*.js`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] All six battery pages.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/batteries/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/batteries.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /batteriesoverview` -> `(app)/batteriesoverview/page.tsx` (legacy view `batteriesoverview`)
- [ ] `GET /batterytracking` -> `(app)/batterytracking/page.tsx` (legacy view `batterytracking`)
- [ ] `GET /batteriesjournal` -> `(app)/batteriesjournal/page.tsx` (legacy view `batteriesjournal`)
- [ ] `GET /batteries` -> `(app)/batteries/page.tsx` (legacy view `batteries`)
- [ ] `GET /battery/{batteryId}` -> `(app)/battery/[batteryId]/page.tsx` (legacy view `batteryform`)
- [ ] `GET /batteriessettings` -> `(app)/batteriessettings/page.tsx` (legacy view `batteriessettings`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
