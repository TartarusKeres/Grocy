# FIX-009 · Phone ergonomics: touch targets and collapsible filters

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | [FIX-008](FIX-008-accessibility-fixes-from-ux-review.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX for P4-11 (shared components and templates); findings U1–U3 of P8-05 (`reports/ux-review.md`) |

## Goal

Make the app comfortable on a phone held in one hand: every control meets the 40 px touch rule of ui-guidelines, and list/overview pages show data, not filters, on the first screen.

## Owns (exclusive write scope)

- `web/src/components/ui/input.tsx`
- `web/src/components/ui/select.tsx`
- `web/src/components/ui/checkbox.tsx`
- `web/src/components/ui/radio-group.tsx`
- `web/src/components/grocy/pickers/entity-combobox.tsx`
- `web/src/components/grocy/form/fields.tsx`
- `web/src/components/grocy/page-templates/filter-bar.tsx`
- `web/src/components/grocy/page-templates/page-templates.test.tsx`
- `web/tests/e2e/mobile-ergonomics.spec.ts`
- `web/src/components/ui/button.tsx` (adopted from P1-13, FIX-008: FIX-009 U1/U2: phone touch sizes (WP notes: adopt after FIX-008))
- `web/src/components/grocy/page-templates/overview-page.tsx` (adopted from P4-11, FIX-008: FIX-009 U1/U2: phone touch sizes (WP notes: adopt after FIX-008))
- `web/src/components/grocy/number-input/number-input.tsx` (adopted from P4-02, FIX-008: FIX-009 U1/U2: phone touch sizes (WP notes: adopt after FIX-008))
- `web/src/components/ui/input-group.tsx` (adopted from P1-13: FIX-009 U1/U2: phone touch sizes (WP notes: adopt after FIX-008))
- `web/src/components/grocy/rich-text/rich-text-editor.tsx` (adopted from P4-09: FIX-009 U1: 40 px phone touch targets on stock overview / purchase / product form)
- `web/src/features/stock-overview/components/stock-overview.tsx` (adopted from P5-07: FIX-009 U1: 40 px phone touch targets on stock overview / purchase / product form)
- `web/src/components/layout/top-bar.tsx` (adopted from P1-13: FIX-009 U1: 40 px phone touch targets on stock overview / purchase / product form)
- `web/src/components/grocy/product-picker/product-combobox.tsx` (adopted from P4-04, P4-10: FIX-009 U1: picker clear/open buttons 32 px on phones)
- `migration-plan/architecture/ui-guidelines.md` (adopted from P4-11: FIX-009: phone touch targets and filter pattern)

## Read first

- `migration-plan/reports/ux-review.md` (findings U1–U3)
- `migration-plan/architecture/ui-guidelines.md` (Responsive behaviour)
- `mp page /stockoverview` (legacy filter toggle on small screens)

## Tasks

- [x] U1: below `md`, inputs, selects, NumberInput and buttons at least 40 px tall, icon buttons 40×40; picker clear/open buttons with a ≥ 32 px hit area; checkbox/radio rows with the label clickable and ≥ 40 px row height. Desktop sizes unchanged.
- [x] U2: FilterBar below `md`: search stays visible, other filters fold behind a "Filter" button showing the number of active filters (legacy shows a filter toggle); StatusSummary chips in one horizontally scrollable row on phones.
- [x] U3: chips left-aligned, no wrapped count.
- [x] Update `ui-guidelines.md` "Responsive behaviour" if the filter pattern needs a line (adopt it).
- [x] e2e `mobile-ergonomics.spec.ts` at 390×844: no interactive element under 40 px tall on stock overview, purchase and product form (checkbox/radio inputs measured by their row); first stock overview row visible without scrolling.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [ ] `a11y.spec.ts` (P8-05/FIX-008) still passes; e2e specs of stock overview, purchase, consume and product form still pass.

## Notes & pitfalls

- Use responsive classes (`h-10 md:h-8`) so the desktop density stays as it is.
- `button.tsx`, `overview-page.tsx` and `number-input.tsx` belong to FIX-008: once FIX-008 is done, `mp adopt` them (that is why this WP depends on it).

## Handoff notes

**What exists**
- Phone touch targets (U1) below `md`, via `max-md:` classes so desktop sizes and callers' `h-*` overrides are unchanged: Button (default/sm/lg h-10, icon/icon-sm/icon-lg size-10; xs/icon-xs untouched), Input, SelectTrigger, InputGroup (so NumberInput) 40 px; Checkbox/RadioGroupItem 40×40 hit area (`::after`); CheckboxField/SwitchField rows `min-h-10`; EntityCombobox/ProductCombobox clear/open buttons and NumberInput steppers 32 px. Also adopted: top-bar logo link, rich-text toolbar (Toggle + "Text style" select), stock overview product-name buttons.
- FilterBar (U2): below `md` only the `SearchFilter` (`data-filter="search"`) and a "Filter" toggle (`data-slot="filter-toggle"`, `aria-expanded`, badge "N active") show; other children and "Clear filter" unfold from it. Active count = direct `SelectFilter` (value ≠ "") + `SwitchFilter` (checked) children, fragments included; `activeCount` prop overrides (exported `countActiveFilters`). A bar with only a search has no toggle. md+ unchanged.
- StatusSummary (U2/U3): one horizontally scrollable, left-aligned, non-wrapping chip row on phones; wraps as before from md.
- e2e `web/tests/e2e/mobile-ergonomics.spec.ts` (390×844, touch): no interactive element under 40 px on /stockoverview, /purchase, /product/new (checkbox/radio by row or hit area; buttons inside pickers/input groups ≥ 32 px; sr-only and aria-hidden native inputs skipped); first stock row in view; filter fold + count. Unit tests for FilterBar in page-templates.test.tsx.
- ui-guidelines.md "Responsive behaviour": touch-target and phone-filter lines.

**Checks**
- a11y.spec (2 runs), stock-overview, purchase, consume, product-form specs pass. shell.spec fails 5/9 with real login on, as before this WP (known: it calls no useLogin).

**Tips for dependants**
- Custom interactive elements on phone pages: add `max-md:min-h-10` (`max-md:size-10` for icon buttons). Reuse `smallTargets()` from mobile-ergonomics.spec to check another page.
- spendings-report passes DatePickers in its FilterBar: they are not counted; pass `activeCount` there if the badge should include dates.

## Work log

- 2026-12-14 · agent-6d64 · 40 px phone touch targets in shared controls, phone FilterBar fold with active count, one-row status chips, mobile-ergonomics e2e
