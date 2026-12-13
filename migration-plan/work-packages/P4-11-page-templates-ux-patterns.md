# P4-11 · Page templates & UX patterns

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-01](P4-01-datatable-component-replaces-datatables-net.md), [P4-02](P4-02-form-kit-number-input.md) |
| Unblocks | [P2-19b](P2-19b-grocycode-barcode-images-label-page.md), [P4-10](P4-10-camera-barcode-scanner.md), [P5-01](P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md), [P5-02](P5-02-pages-users-permissions-sessions-user-settings.md), [P5-04](P5-04-pages-locations-shopping-locations-product-group.md), [P5-05](P5-05-pages-products-list-product-barcode-form.md), [P5-06](P5-06-page-product-form.md), [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](P5-08-page-purchase.md), [P5-09](P5-09-page-consume.md), [P5-10](P5-10-pages-transfer-inventory.md), [P5-11](P5-11-pages-stock-journal-journal-summary-spendings-re.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md), [P5-13](P5-13-page-recipes-overview.md), [P5-14](P5-14-pages-recipe-form-ingredient-form-recipe-setting.md), [P5-15](P5-15-pages-meal-plan-sections.md), [P5-16](P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Make every page consistent without each agent making UX decisions.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/page-templates/**`
- `web/src/app/(dev)/ui-gallery/**`
- `migration-plan/architecture/ui-guidelines.md (may refine)`
- `web/tests/e2e/ui-gallery.spec.ts` (adopted from nobody: Playwright smoke test of the P4-11 UI gallery (DoD: one smoke test per page); unowned, like P1-13's shell.spec.ts)
- `web/src/components/grocy/data-table/data-table.tsx` (adopted from P4-01: Fix render loop: defaultSort defaulted to a new [] each render, so tables without defaultSort re-rendered synchronously forever once the virtualizer fired (froze the page on first mousedown). Stable NO_SORT constant.)
- `migration-plan/architecture/ui-guidelines.md` (adopted from nobody: Listed in P4-11 Owns as 'ui-guidelines.md (may refine)'; the trailing note stops the Owns glob from matching)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-11
- `migration-plan/architecture/ui-guidelines.md`
- `oracle/ui-capture/README.md`

## Tasks

- [x] Templates: ListPage (title, primary action, filters, DataTable), EditPage (form, works as page and as dialog), OverviewPage (status summary chips/filters + table/cards), BookingPage (form + side card, scanner-first focus order), JournalPage (filters + paging + undo), SettingsPage (grouped user settings with auto-save).
- [x] Dev-only UI gallery page showing every shared component and template.
- [x] Refine ui-guidelines.md with concrete examples.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Gallery renders all templates with sample data.

## Handoff notes

**What exists** (`web/src/components/grocy/page-templates/`, import from `@/components/grocy/page-templates`):
- `PageHeader`, `PageActionButton` (`PageAction` = `{label, icon?, href? | onSelect?, disabled?}`), `EmptyState`.
- `FilterBar` (`onClear` → "Clear filter"), `SearchFilter`, `SelectFilter` (`""` = "All"), `SwitchFilter` ("Show disabled").
- `ListPage` (title, `primaryAction`, `actions`, `filters`, children = DataTable). Server-compatible.
- `EditPage` (page: max 720 px; `mode="dialog" open onOpenChange` renders in a Dialog), `EditSection` (Card / plain in dialog), `EditFooter` (Save first, Cancel via `cancelHref`/`onCancel`/closes dialog; sticky on mobile), `useEditPageMode()`.
- `OverviewPage` + `StatusSummary` (chips `{id,label,count,tone,hideWhenZero?}`, single select, `aria-pressed`).
- `BookingPage` (`sideCard` aside on ≥ lg, collapsible below), `showBookingToast({message, onUndo?, afterUndo?})`.
- `JournalPage` (`filters`, `pager`), `JournalPager`, `useJournalUndo()({run, onDone, confirm?})`.
- `SettingsPage`, `SettingsGroup`, `SettingSwitch|Number|Select|Text` (`settingKey`), `useAutoSaveSetting(key, debounceMs)`, `SavedIndicator`.
- `DetailPage` (list + detail side by side on ≥ lg, one at a time with "Back" below).
- `STATUS_ROW_CLASS`, `STATUS_DOT_CLASS`, `UNDONE_ROW_CLASS`, `StatusTone`.
- Dev gallery `web/src/app/(dev)/ui-gallery/` (`/ui-gallery`): every template with sample data plus DataTable (P4-01 entry), form kit, NumberInput, DatePicker, rich text, charts, buttons/tones/toasts/confirm/skeleton. In-memory user settings.
- Tests: `page-templates.test.tsx` (15), `ui-gallery/enabled.test.ts`, e2e `web/tests/e2e/ui-gallery.spec.ts` (adopted from nobody): renders all templates, dialog, chips, booking Undo + refocus, settings Saved, axe.
- `ui-guidelines.md`: new section "Using the templates (P4-11)".

**Decisions**: `p4-11-journal-undo-confirm`, `p4-11-ui-gallery-dev-only`, `p4-11-settings-autosave`, `p4-11-data-table-stable-default-sort`.

**Deviations**: journal undo confirms (legacy did not); settings show a "Saved" indicator; gallery 404 in production unless `GROCY_UI_GALLERY=1`.

**Fix outside Owns**: adopted `data-table/data-table.tsx` from P4-01: `defaultSort` defaulted to a fresh `[]` per render → infinite sync render loop (page froze on first mousedown) for any DataTable without `defaultSort`.

**Tips**:
- Memoise `data`; keep `columns` and `defaultSort` module-level or memoised.
- Forms in an EditPage dialog over another page need explicit field `id`s (GrocyForm ids default to the field name).
- Booking pages: `GrocyForm initialFocus="<picker>"`, then in `onSubmit` call `showBookingToast` and `form.reset(...)`: focus returns to the picker.
- Undo of a booking/journal row: pass the API call as `onUndo`/`run`; errors show the API `error_message`.
- Settings pages need no Save button; use legacy setting keys and legacy labels.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-5732 · Page templates (List/Edit/Overview/Booking/Journal/Settings/Detail), dev UI gallery with all shared components, ui-guidelines examples; fixed DataTable defaultSort render loop
- 2026-12-13 · agent-5732 · Page templates (List/Edit/Overview/Booking/Journal/Settings/Detail), dev UI gallery with all shared components, ui-guidelines examples; fixed DataTable defaultSort render loop
