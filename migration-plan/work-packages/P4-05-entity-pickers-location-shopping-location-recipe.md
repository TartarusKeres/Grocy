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

- [x] Four pickers with clear/required/prefill behaviour and inline "create new" where legacy offers it.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (`web/src/components/grocy/pickers/`, import from `@/components/grocy/pickers`):
- `LocationPicker` (field `location_id`, label "Location", required by default, "You have to select a location"), `ShoppingLocationPicker` (`shopping_location_id`, label "Store", optional, "You have to select a store"), `RecipePicker` (`recipe_id`, required, barcode icon, grocycode `grcy:r:<id>` selects on blur), `UserPicker` (`user_id`, `label` required prop, optional, shows display name, searchable by username).
- All are `GrocyForm` fields with value `number | null`. Props: rows (`locations` / `shoppingLocations` / `recipes` as `{id, name}[]`, `users` as users rows with optional `display_name`), `name?`, `label?`, `required?`, `hint?`, `disabled?`, `onKeyDown?`, prefill `prefillById`, `prefillByName` (users: `prefillByUsername`), `nextInputSelector` (focused after a prefill hit).
- Building blocks: `EntityCombobox` (standalone controlled combobox: `value`, `onChange`, `options: PickerOption[]`, `resolveText?`), `EntityPickerField` (generic form-bound picker for any `{id,label,searchText?}` options), helpers `filterOptions`, `optionForText`, `findPrefillOption`, `namedOptions`, `userOptions`, `userDisplayName` (client port of GetUserDisplayName).

**Behaviour**: type to filter (accent/case-insensitive substring), ArrowUp/Down, Enter/Tab/click picks, Escape restores, clear button. Unmatched text is cleared on blur; Enter with the list closed goes to `onKeyDown` (use `focusNextField`). Required validation via the form's field validators.

**Decisions**: `p4-05-entity-pickers` (no inline create: legacy has none for these four; options as props; exact-label resolution on blur; camera scanner target left to P4-10; optional `required` on UserPicker).

**Tips for dependants**
- Load rows in the server page (or `/api/objects/locations` etc.) and pass them in; filter inactive rows yourself where legacy does (e.g. `active=1` locations).
- P4-04 can reuse `EntityCombobox` / `match.ts` for the product picker or build on its pattern.
- P4-10: hook the camera scanner by setting the recipe input text and blurring, or call the form's `setValue("recipe_id", id)`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-4248 · Entity pickers (location, store, recipe, user) with shared EntityCombobox, prefill, grocycode and required validation
