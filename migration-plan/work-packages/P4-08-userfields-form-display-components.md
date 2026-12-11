# P4-08 · Userfields form & display components

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M (about one session) |
| Depends on | [P4-02](P4-02-form-kit-number-input.md), [P4-03](P4-03-date-time-pickers-with-grocy-shortcuts.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-11](P3-11-api-files.md) |
| Unblocks | [P5-03](P5-03-pages-userfields-user-entities-user-objects.md), [P5-06](P5-06-page-product-form.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Render/edit userfields of any type on any entity form and table.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/userfields/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-08
- `public/viewjs/components/userfieldsform.js`
- `views/components/userfields*.blade.php`

## Tasks

- [ ] Inputs for all 14 field types (incl. file/image upload, preset lists/checklists, link with title), required/default values, display cells for tables.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
