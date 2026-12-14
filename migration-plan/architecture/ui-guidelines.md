# UI guidelines

Read this before building any UI. It exists so that each page agent does not have to make UX decisions. P4-11 refines it with concrete component examples. Proposals for substantive changes go through an ADR.

Principles, in priority order:

1. **Fast for the frequent tasks.** Scanning, purchasing and consuming must be at least as fast as legacy, by keyboard and USB scanner.
2. **Consistent.** The same task looks and behaves the same everywhere.
3. **Calm.** Few colours, clear hierarchy, no decoration.
4. **Mobile-ready.** Phones are used in the kitchen and the store.

## Layout

- **App shell (P1-13).** A collapsible left sidebar on desktop (≥ 1024 px) and a drawer on smaller screens.
  - Top bar: page title on the left; global actions, user menu and the optional clock on the right.
  - The sidebar groups follow legacy order:
    - **Stock:** stock overview, shopping list, recipes, meal plan
    - **Household:** chores, tasks, batteries, equipment, calendar
    - **Track and record:** purchase, consume, transfer, inventory, chore tracking, battery tracking
    - **Manage master data:** products, locations, …
    - **User entities** flagged `show_in_sidebar_menu`
- **Content width.** Full width for tables. Forms are capped at about 720 px, with an optional side card on wide screens (BookingPage).
- **Spacing.** Tailwind scale. 16 px page padding on mobile, 24 px on desktop. Cards use the shadcn `Card` component.

## Page templates (P4-11). Every page uses exactly one.

| Template | Used for | Structure |
|---|---|---|
| **ListPage** | master data lists (products, locations, chores list, users, …) | Title + primary "Add" button. Filter bar (search, selects, "show disabled" switch). DataTable with row action menu (edit, delete, extra actions). Empty state with call to action. |
| **EditPage** | every `…form` legacy view | Title "Create X" / "Edit X". Sections (shadcn `Card` or plain headings). Sticky footer on mobile with Save (primary) and Cancel. Also renders inside a Dialog when opened from another page (`mode="dialog"`). |
| **OverviewPage** | stock overview, chores, batteries and tasks overviews | Status summary as clickable filter chips (count + label: due soon, overdue, expired, below min). Filter bar. Table on desktop, cards on mobile. Quick-action buttons per row. |
| **BookingPage** | purchase, consume, transfer, inventory, chore/battery tracking | Single-column form whose **first field is the picker and holds focus**. Side card (product/chore/battery card) on ≥ lg, collapsible below the form on mobile. After submit: success toast with **Undo**, form resets, focus returns to the picker. |
| **JournalPage** | stock journal, chores/batteries journal | Filters (date range, entity, type, user). Paged table. Undo action per row (with confirmation). Undone rows shown struck through and muted. |
| **SettingsPage** | `*settings` pages, user settings | Grouped settings with labels and help text. **Auto-save** on change (debounced), with a small "Saved" indicator. No Save button. |
| **DetailPage** (sub-variant of OverviewPage) | recipes, equipment | List on the left with selectable rows; detail panel on the right (≥ lg) or a separate route on mobile. Matches legacy "side by side". |

## Using the templates (P4-11)

Import from `@/components/grocy/page-templates`. The dev gallery `/ui-gallery` (served by `next dev`; production only with `GROCY_UI_GALLERY=1`) shows every template and shared component working with sample data; its source in `web/src/app/(dev)/ui-gallery/` is the reference implementation.

| Template | Building blocks |
|---|---|
| ListPage | `<ListPage title primaryAction={{ label: "Add", href }} filters={<FilterBar onClear>…</FilterBar>}>` + `DataTable` with `emptyState={<EmptyState title action />}` and row actions "Edit this item" / "Delete this item" |
| EditPage | `<EditPage title>` (or `mode="dialog" open onOpenChange`) → `GrocyForm` → `EditSection`s → `<EditFooter cancelHref><SubmitButton>Save</SubmitButton></EditFooter>` |
| OverviewPage | `<OverviewPage summary={<StatusSummary items value onChange />} filters>` + DataTable with inline row actions as quick actions |
| BookingPage | `<BookingPage sideCard sideCardTitle>` + `GrocyForm initialFocus="<picker>"`; in `onSubmit`: book, `showBookingToast({ message, onUndo })`, `form.reset(defaults)` |
| JournalPage | `<JournalPage filters pager?>` + DataTable with `rowClassName={(r) => r.undone ? UNDONE_ROW_CLASS : undefined}` and an Undo row action calling `useJournalUndo()({ run, onDone })` |
| SettingsPage | `<SettingsPage title>` → `SettingsGroup` → `SettingSwitch` / `SettingNumber` / `SettingSelect` / `SettingText` (`settingKey` = legacy key) |
| DetailPage | `<DetailPage list detail onBack emptyDetail>`; keep the selection in the URL |

Rules learnt while building them:

- **Filters** are plain controlled inputs: filter `data` in the page (`useMemo`), pass only the text search to `DataTable search`. Labels: "Search", "Show disabled", "Clear filter", "All" (legacy wording).
- **Stable props.** Memoise `data` and keep `columns`/`defaultSort` module-level or memoised: the DataTable derives its layout from them.
- **Unique field ids.** GrocyForm fields default `id` to the field name. A form shown in a dialog over another page (EditPage `mode="dialog"`) must pass explicit `id`s (`id="product-dialog-name"`), or labels point at the page's field.
- **Status tones**: `STATUS_ROW_CLASS[tone]` for row tints, `STATUS_DOT_CLASS[tone]` for dots, always next to a text label (`StatusSummary` chips read "3 due soon").
- **Toasts**: `showBookingToast` (success + "Undo", then "Booking successfully undone"; a failed undo shows the API `error_message`). Save errors: `showGenericError` (P4-02).
- **Settings** save like legacy `.user-setting-control`: switches/selects at once, text and numbers debounced (600 ms) and on blur, invalid numbers never; the header shows "Saving…" / "Saved".

## Interaction rules

- **Primary action.** One per view, using the `default` button variant. Secondary actions use `outline` or `ghost`. Destructive actions use `destructive` and always ask for confirmation through the confirm service, naming the object ("Delete product 'Milk'?").
- **Feedback.**
  - Success: sonner toast, bottom-right on desktop and top on mobile, about 4 s, with Undo where the API supports it.
  - Errors: a toast with the legacy `error_message` plus inline field errors.
  - Never use `alert()`.
- **Loading.** Skeletons for tables and cards. Buttons show a spinner and are disabled while submitting. Never block the whole page.
- **Forms.**
  - Label above the input; help text below in muted colour.
  - Required fields are marked with an asterisk. Validate on blur and on submit.
  - Number inputs use the shared NumberInput (decimal places from user settings). Dates use the shared date picker with legacy shortcuts.
- **Keyboard and scanner.**
  - Enter in the picker selects the item and moves focus to the next field.
  - Enter on the last field submits.
  - Escape closes dialogs.
  - Scan mode (purchase and consume): a scan auto-submits with defaults.
  - Focus is never lost after a toast or dialog.
- **Dialogs vs pages.** Creating an entity from inside another workflow (for example "Create product" from the product picker) uses the EditPage form in a Dialog and returns the new id to the caller. Direct navigation uses the full page.
- **Undo** follows legacy: booking-level undo in toasts and in journals.

## Status colours (semantic tokens)

Use the same colours for the same meaning on every page. Always pair a colour with a text or icon label.

| Meaning | Token | Legacy equivalent |
|---|---|---|
| Overdue / expired / error | `destructive` | `table-danger` / red |
| Due soon | `warning` (amber) | `table-warning` |
| Below min stock / info | `info` (blue) | `table-info` |
| OK / done | `success` (green) | `table-success` |
| Disabled / undone / opened hint | `muted` | greyed / struck through |

The calendar event colours come from the user settings (`calendar_color_*`).

## Responsive behaviour

- **Tables.** On screens below `md`, the DataTable switches to a card list, with the primary columns as card title and subtitle and the actions in a menu. Column choice is per table via the `mobilePriority` column meta.
- **Touch targets.** At least 40 px below `md`. The shared controls (Button, Input, Select, InputGroup/NumberInput, Checkbox/Radio hit areas) do it with `max-md:` classes, so desktop density and caller size overrides stay; custom controls add `max-md:min-h-10` (or `max-md:size-10` for icon buttons). Clear/open/step buttons inside a field: 32 px hit area. Checkbox/radio rows: the label is clickable and the row 40 px high. `tests/e2e/mobile-ergonomics.spec.ts` checks stock overview, purchase and product form at 390×844.
- **Filters on phones.** Below `md` the FilterBar shows only the search plus a "Filter" button with the number of active filters (legacy filter toggle); the other filters and "Clear filter" unfold from it. Counted automatically from direct `SelectFilter`/`SwitchFilter` children, else pass `activeCount`. StatusSummary chips form one horizontally scrollable row.
- **Mobile numeric input.** Number inputs use `inputMode="decimal"`. Due-date fields use a numeric keypad when `FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD` is on.

## Content and wording

- Reuse the legacy msgids (`localization/strings.pot`). They are already translated into 33 languages.
- Use sentence case for titles and buttons ("Add product"), following the legacy strings.
- Show amounts with their quantity unit, pluralised through `__n`. Show prices with the currency through the format helpers.

## Accessibility (checked in P8-05)

- Every input has a label. Icon-only buttons have `aria-label`. Meet WCAG AA contrast in both themes.
- Focus is visible. Dialogs trap focus. Tables have proper headers.
- Every page passes an axe-core scan with no critical violations.

## Night mode

The `on`/`off`/`follow-system` options and the automatic time range are implemented by P1-13 with `next-themes`-style class switching and no flash on load. All colours come from tokens; never hard-code light-only colours.
