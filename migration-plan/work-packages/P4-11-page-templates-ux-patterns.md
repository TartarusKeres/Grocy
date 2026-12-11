# P4-11 · Page templates & UX patterns

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M (about one session) |
| Depends on | [P4-01](P4-01-datatable-component-replaces-datatables-net.md), [P4-02](P4-02-form-kit-number-input.md) |
| Unblocks | all P5 |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Make every page consistent without each agent making UX decisions.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/page-templates/**`
- `web/src/app/(dev)/ui-gallery/**`
- `migration-plan/architecture/ui-guidelines.md (may refine)`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-11
- `migration-plan/architecture/ui-guidelines.md`
- `oracle/ui-capture/README.md`

## Tasks

- [ ] Templates: ListPage (title, primary action, filters, DataTable), EditPage (form, works as page and as dialog), OverviewPage (status summary chips/filters + table/cards), BookingPage (form + side card, scanner-first focus order), JournalPage (filters + paging + undo), SettingsPage (grouped user settings with auto-save).
- [ ] Dev-only UI gallery page showing every shared component and template.
- [ ] Refine ui-guidelines.md with concrete examples.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Gallery renders all templates with sample data.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
