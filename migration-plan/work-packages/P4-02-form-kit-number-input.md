# P4-02 · Form kit & number input

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M (about one session) |
| Depends on | [P1-13](P1-13-design-system-application-shell.md) |
| Unblocks | [P4-03](P4-03-date-time-pickers-with-grocy-shortcuts.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-05](P4-05-entity-pickers-location-shopping-location-recipe.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [P4-08](P4-08-userfields-form-display-components.md), [P4-11](P4-11-page-templates-ux-patterns.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Consistent forms with react-hook-form + zod + shadcn Form.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/form/**`
- `web/src/components/grocy/number-input/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-02
- `public/viewjs/components/numberpicker.js`
- `views/components/numberpicker.blade.php`
- `public/js/grocy.js (FrontendHelpers.ValidateForm, BeginUiBusy, ShowGenericError)`

## Tasks

- [ ] Form wrapper with submit busy state, error toast with legacy error text, dirty-state guard, "save & return"/"save & add another" patterns, focus management for scanner-driven flows.
- [ ] NumberInput: min/max, step, decimal places from user settings (`stock_decimal_places_*`), +/- buttons, locale decimal separator, auto decimal separator for prices, optional unit suffix.
- [ ] Field components: text, textarea, select, checkbox, switch, color, file.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
