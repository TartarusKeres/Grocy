# P4-01 · DataTable component (replaces DataTables.net)

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | L |
| Model | opus |
| Effort | medium |
| Release | base |
| Depends on | [P1-13](P1-13-design-system-application-shell.md), [P1-11](P1-11-typed-api-client-openapi-types-fetch-client-tans.md) |
| Unblocks | [P4-11](P4-11-page-templates-ux-patterns.md), [P5-02](P5-02-pages-users-permissions-sessions-user-settings.md), [P5-04](P5-04-pages-locations-shopping-locations-product-group.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

One table component for all ~40 legacy tables.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No userfield columns.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/data-table/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-01
- `public/js/grocy_datatables.js`
- `views/*.blade.php (table markup, e.g. stockoverview, products)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] TanStack Table based: global search, column sorting (incl. hidden sort keys), column visibility & reordering, row grouping (rowGroup) with selectable group column, row actions menu, responsive/mobile card mode, sticky header, empty/loading states, optional virtualization.
- [ ] Per-user persisted state in user settings (`datatables_state_<tableId>`, `datatables_rowGroup_<tableId>`; define the new JSON format, ignore legacy-format values gracefully).
- [ ] Userfield columns support (dynamic columns per entity).
- [ ] Table options dialog (columns, grouping, reset).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Component tests; gallery entry; performance with 2 000 rows acceptable.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
