# P4-05 · Entity pickers (location, shopping location, recipe, user)

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-02](P4-02-form-kit-number-input.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| Unblocks | [P5-06](P5-06-page-product-form.md), [P5-15](P5-15-pages-meal-plan-sections.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Small consistent comboboxes.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/pickers/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-05
- `public/viewjs/components/locationpicker.js`
- `shoppinglocationpicker.js`
- `recipepicker.js`
- `userpicker.js`
- `views/components/*picker.blade.php`

## Tasks

- [ ] Four pickers with clear/required/prefill behaviour and inline "create new" where legacy offers it.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
