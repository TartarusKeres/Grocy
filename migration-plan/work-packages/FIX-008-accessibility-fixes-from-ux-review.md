# FIX-008 · Accessibility fixes from the UX review

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | — |
| Unblocks | [FIX-009](FIX-009-phone-ergonomics-touch-targets-filters.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX for P4-11 (shared components), P5-07, P5-08, P5-09, P5-13, P5-15, P5-16, P5-01; findings A1–A8 of P8-05 (`reports/ux-review.md`) |

## Goal

Remove every serious axe finding and the lost-focus problem found by P8-05, then make the axe regression spec fail on serious findings so they stay gone.

## Owns (exclusive write scope)

- `web/src/components/ui/button.tsx`
- `web/src/app/globals.css`
- `web/src/components/providers/confirm-dialog.tsx`
- `web/src/components/grocy/page-templates/edit-page.tsx`
- `web/src/components/grocy/page-templates/overview-page.tsx`
- `web/src/components/grocy/page-templates/detail-page.tsx`
- `web/src/components/grocy/page-templates/booking-page.tsx`
- `web/src/components/grocy/cards/chore-card/chore-card.tsx`
- `web/src/components/grocy/number-input/number-input.tsx`
- `web/src/components/grocy/charts/chart-frame.tsx`
- `web/src/components/ui/dropdown-menu.tsx`
- `web/src/features/recipes/components/status-icon.tsx`
- `web/src/features/recipes/components/recipe-panel.tsx`
- `web/src/features/purchase/components/purchase-page.tsx`
- `web/src/features/consume/components/consume-form.tsx`
- `web/src/features/system/about.tsx`
- `web/src/features/system/changelog.tsx`
- `web/src/features/meal-plan/components/meal-plan-page.tsx`
- `web/src/features/stock-overview/components/location-content-sheet.tsx`
- `web/src/features/master-data/components/qu-conversions-resolved.tsx`
- `web/src/app/(app)/stockentry/[entryId]/label/page.tsx`
- `web/tests/e2e/a11y.spec.ts`
- `web/src/components/providers/focus-return.ts` (adopted from P1-13: FIX-008 accessibility: focus return (A3) / hidden header text (A7) and their tests)
- `web/src/components/providers/confirm-dialog.test.tsx` (adopted from P1-13: FIX-008 accessibility: focus return (A3) / hidden header text (A7) and their tests)
- `web/src/components/grocy/page-templates/page-header.tsx` (adopted from P4-11: FIX-008 accessibility: focus return (A3) / hidden header text (A7) and their tests)
- `web/src/components/grocy/data-table/data-table.tsx` (adopted from P4-01, P4-11: FIX-008 accessibility: focus return (A3) / hidden header text (A7) and their tests)
- `web/src/components/grocy/data-table/types.ts` (adopted from P4-01: FIX-008 accessibility: focus return (A3) / hidden header text (A7) and their tests)
- `web/src/components/grocy/page-templates/edit-page.test.tsx` (adopted from P4-11: FIX-008 A3 focus-return test next to owned edit-page.tsx)
- `web/tests/e2e/meal-plan.spec.ts` (adopted from P5-15: FIX-008 A2: meal plan cells no longer carry an aria-label name)
- `web/tests/e2e/journeys/upgrades/upgrade-journeys.spec.ts` (adopted from P8-02, P8-02b: FIX-008 A2: meal plan cells no longer carry an aria-label name)

## Read first

- `migration-plan/reports/ux-review.md` (findings A1–A8, page table)
- `migration-plan/architecture/ui-guidelines.md` (Accessibility, Status colours, Interaction rules)

## Tasks

- [x] A1 contrast: darker amber for warning *text* (new token, light and dark); `destructive` button variant ≥ 4.5:1 in both themes; scan mode button on tokens (`outline` off, `success` on); underline About footer links; meal plan "today" column summary text and disabled NumberInput unit readable.
- [x] A2: drop `aria-label` from StatusSummary chips; meal plan cells without an `aria-label` that hides their content (visually hidden section/day text or `aria-describedby`).
- [x] A3: confirm service and EditPage dialog mode return focus to the opener on close (Escape, Cancel, Save); after a delete, focus the next row's action or the Add button. Component tests for both.
- [x] A4: meal plan day dropdown trigger ≥ 24 px (same size as the "+" button).
- [x] A5: location content sheet scroll container `tabIndex={0}`, `role="region"`, `aria-label`.
- [ ] A6: h1 for DetailPage detail on mobile; no empty heading in the chore card before a chore is chosen; changelog markdown headings shifted one level; visually hidden h1 on the label print page. _(not applicable: ADR-011)_
- [x] A7: visually hidden header text for empty `th`/columnheader cells (meal plan corner, QU conversions resolved actions, chart data table).
- [x] A8: check `aria-hidden-focus` with menus open; fix (`modal={false}`) or record the acceptance with `mp decide`.
- [ ] Set `FAIL_IMPACTS` in `web/tests/e2e/a11y.spec.ts` to critical + serious; run it (both runs) green. _(not applicable: ADR-011)_

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] `a11y.spec.ts` passes with serious findings failing; the e2e specs of the touched pages still pass.
- [x] Focus returns to the opener after every dialog/confirm (checked by a test).

## Notes & pitfalls

- Run e2e as in P8-05: dev server + external replica-set mongod, `useLogin` on the `edge` fixture; run specs singly.
- Colours come from tokens only (ui-guidelines "Night mode"); check both themes.

## Handoff notes

**What exists**
- Serious axe findings from the UX review (A1–A7) are fixed; `web/tests/e2e/a11y.spec.ts` now fails on `critical` and `serious` (both runs green, ~5.6 min).
- Focus return: `captureFocusReturn()` in `web/src/components/providers/focus-return.ts`. Call it when a dialog opens; the returned `restore()` refocuses the opener (the menu button when a menu item opened it). If the opener disappears later (deleted row) focus moves to the same control in the next/previous row, else to the page primary action (`[data-primary-action]`, set by `PageActionButton`). Wired into the confirm service (`onCloseAutoFocus`) and EditPage dialog mode (`onOpenAutoFocus`/`onCloseAutoFocus`). Tests: `confirm-dialog.test.tsx`, `page-templates/edit-page.test.tsx`.
- Tokens: `--warning-text` / `text-warning-text` (amber for text, both themes); `warning` stays for dots and fills. Button variants: `destructive` is now solid (`bg-destructive text-destructive-foreground`), new `success` variant. Scan mode buttons (purchase, consume) use `outline` (off) / `success` (on).
- DataTable column option `headerHidden` (visually hidden header text, also on mobile cards); used for the QU conversions resolved sentence column ("Conversion").
- StatusSummary chips: no `aria-label`, the visible "3 due soon" is the name. Meal plan cells: no `aria-label`, `aria-describedby` points at the section and day headers; corner header has hidden "Section"; day dropdown trigger 28 px; today's summary `text-foreground/80`.
- Location content sheet: table wrapped in a focusable `role="region"`. DetailPage: sr-only h1 below lg while a detail is open. Chore card: h2 name, only when a chore is chosen. Changelog: release summary is an h2, markdown h1/h2 render as h3. Label page: sr-only h1. NumberInput: disabled fields no longer dim the unit label. About footer links underlined.

**Decisions**
- `fix-008-modal-menus-aria-hidden`: keep modal dropdown menus, accept axe `aria-hidden-focus` while a menu is open (A8).

**Deviations**
- Changelog: instead of shifting every markdown heading down a level, the release header became an h2 and markdown h1/h2 map to h3 (h3 stays): the outline is h1 → h2 → h3 with no skip.

**Tips for dependants**
- Meal plan e2e: cells have no accessible name now; locate them by `[data-section-id] [role="gridcell"][data-date]` (meal-plan.spec, upgrade-journeys.spec updated).
- New dialogs opened programmatically (no Radix Trigger): use `captureFocusReturn()` the same way.
- Colour for warning text: `text-warning-text`, never `text-warning`.

## Work log

- 2026-12-14 · agent-00b6 · Fixed serious axe findings A1–A7 (contrast tokens, solid destructive button, chip/cell names, focus return after dialogs/confirms, meal plan target size, scrollable region, headings, hidden header text), accepted A8 by decision, a11y.spec fails on serious
