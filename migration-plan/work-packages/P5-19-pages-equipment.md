# P5-19 · Pages: equipment

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | S (< half a session) |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-11](P3-11-api-files.md), [P4-09](P4-09-charts-rich-text.md) |
| Unblocks | [P8-02](P8-02-cross-domain-e2e-journeys.md), [P8-04](P8-04-security-review-permission-coverage.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/equipment/[equipmentId]/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/equipment/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/equipment/**`
- `web/tests/e2e/equipment.spec.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-19
- `controllers/EquipmentController.php`
- `views/equipment.blade.php`
- `views/equipmentform.blade.php`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] Equipment list with side detail (instruction manual PDF viewer, description), equipment form with manual upload.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/equipment/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/equipment.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /equipment` -> `(app)/equipment/page.tsx` (legacy view `equipment`)
- [ ] `GET /equipment/{equipmentId}` -> `(app)/equipment/[equipmentId]/page.tsx` (legacy view `equipmentform`)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
