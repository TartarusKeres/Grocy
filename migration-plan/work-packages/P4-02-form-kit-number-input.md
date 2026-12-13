# P4-02 · Form kit & number input

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-13](P1-13-design-system-application-shell.md) |
| Unblocks | [P4-03](P4-03-date-time-pickers-with-grocy-shortcuts.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P4-05](P4-05-entity-pickers-location-shopping-location-recipe.md), [P4-06](P4-06-product-amount-picker-qu-aware.md), [P4-11](P4-11-page-templates-ux-patterns.md) |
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

- [x] Form wrapper with submit busy state, error toast with legacy error text, dirty-state guard, "save & return"/"save & add another" patterns, focus management for scanner-driven flows.
- [ ] NumberInput: min/max, step, decimal places from user settings (`stock_decimal_places_*`), +/- buttons, locale decimal separator, auto decimal separator for prices, optional unit suffix. _(not applicable: ADR-011)_
- [x] Field components: text, textarea, select, checkbox, switch, color, file.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (web/src/components/grocy/):
- `number-input/`: `NumberInput` (controlled `value: number|null` — `NaN` while text is not a number — `onChange`, `kind` "amount"|"price"|"generic", `decimals?`, `min`=0, `max?`, `unit?`, `autoDecimalSeparator?`, `groupClassName`, `ref`). Text input with role=spinbutton, up/down buttons (tabIndex -1) and ArrowUp/Down, comma accepted as decimal separator, prices formatted to fixed places on blur, auto decimal separator from `stock_auto_decimal_separator_prices`. Pure helpers in `number.ts`: `decimalsForKind`, `parseNumberText`, `formatNumberText`, `applyAutoDecimalSeparator`, `stepValue`, `validateNumber(value, {min,max,decimals,notEqual,required})` → legacy message|null, `numberValidationMessage`, `stepForDecimals`. `zNumber(rules)` zod schema. `useNumberSettings(kind)` → `{decimals, autoDecimalSeparator}`.
- `form/`: `useGrocyForm<T>({schema, defaultValues, ...useForm options})` (zod resolver, mode onTouched/reValidate onChange, plus field-level validators); `<GrocyForm form onSubmit={(values, {action}) => …} initialFocus="name" errorMessage? guardUnsavedChanges?>`; `<SubmitButton action="return|continue|add-another">`.
  - Busy: every control disabled through a `<fieldset disabled>` while `onSubmit` runs, form `aria-busy`.
  - `onSubmit` throws → `showGenericError(errorMessage, err)`: toast with legacy "Error while saving, probably this item already exists" + API `error_message` as description; form stays editable.
  - Enter submits through the first `SubmitButton` (its action). After a successful save `initialFocus` is focused again (add-another/scanner flows).
  - Fields (all take `name`, `label`, `hint?`, `id?` (defaults to name), `required?` (aria only), `disabled?`): `TextField`, `TextareaField`, `NumberField` (NumberInput + self-validating with legacy rules; `required` default true, `notEqual`), `SelectField` (`options [{value,label}]`, `emptyOption` → null; keeps number/string value type), `CheckboxField`/`SwitchField` (`numeric` stores 1/0; `isChecked` reads true/1/"1"), `ColorField` (#rrggbb, clear button), `FileField` (value `File|null`; upload with `uploadFile` from `@/client/api`).
  - Helpers: `showGenericError`, `errorDetails`, `SAVE_ERROR_MESSAGE`, `focusAndSelect`, `focusNextField(el)` (Enter-to-next for scanner flows), `useUnsavedChangesGuard(active)`.

**Decisions**: `p4-02-error-details-inline`, `p4-02-unsaved-changes-guard`, `p4-02-number-input-text`.

**Deviations**: technical details shown inline instead of behind a click; new unsaved-changes guard (back/forward not intercepted); NumberInput is type=text; ±1 results cleaned of float noise. Hints render as visible descriptions, not tooltips. No `form` component in the registry style: built on `ui/field` + react-hook-form directly.

**Tips**:
- Schema owns text/select rules; put number rules on `NumberField` (it registers its validator), not in the schema (or use `zNumber` when not using NumberField).
- Pages that navigate after save: call `router.push` in `onSubmit`; for "add another" call `form.reset(...)` in `onSubmit` — focus returns to `initialFocus`.
- Component tests with Radix Checkbox/Switch/Select need ResizeObserver/pointer-capture/scrollIntoView stubs in jsdom (see `form/grocy-form.test.tsx`).
- P4-04/P4-06: combine `focusNextField` with `onKeyDown` Enter for barcode → amount flows; `NumberField kind="amount" unit={quName}`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-de35 · Form kit (GrocyForm, useGrocyForm, SubmitButton actions, busy state, legacy error toast, unsaved-changes guard, focus helpers, 8 field components) and NumberInput (legacy numberpicker rules/messages, user-setting decimals, auto decimal separator, unit suffix) with unit and component tests
