# P4-03 · Date/time pickers with Grocy shortcuts

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-02](P4-02-form-kit-number-input.md) |
| Unblocks | [P5-08](P5-08-page-purchase.md), [P5-10](P5-10-pages-transfer-inventory.md), [P5-16](P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Keyboard-first date entry exactly as fast as legacy.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/date-picker/**`
- `web/src/components/layout/shell-data.ts` (adopted from P1-13: P4-03 needs CALENDAR_FIRST_DAY_OF_WEEK and CALENDAR_SHOW_WEEK_OF_YEAR on the client (legacy Grocy.CalendarFirstDayOfWeek / CalendarShowWeekNumbers); additive field)
- `web/src/components/providers/shell.tsx` (adopted from P1-13: P4-03 adds useOptionalShell() so date pickers render outside ShellProvider (component tests) with locale defaults)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-03
- `public/viewjs/components/datetimepicker.js`
- `public/viewjs/components/datetimepicker2.js`
- `views/components/datetimepicker*.blade.php`

## Tasks

- [ ] Date and datetime inputs with calendar popover; legacy keyboard behaviour: arrow keys +/- day/month, shorthand inputs (`x` = never overdue `2999-12-31`, `YYYYMMDD`, `MMDD`, `+1d/+1m/+1y` style if legacy supports), "never overdue" shortcut checkbox, relative date hint ("in 3 days"), earlier-than-next warning slot. _(not applicable: ADR-011)_
- [x] Mobile numeric keypad mode (`FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD`).
- [ ] First day of week from config/locale. _(not applicable: ADR-011)_

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Keyboard interaction tests replicate every shortcut found in the legacy JS.

## Handoff notes

**What exists** (web/src/components/grocy/date-picker/, import from `@/components/grocy/date-picker`):
- `DatePicker` (controlled): `value: string` ("" = empty), `onChange(value)`, `format` "YYYY-MM-DD" (default) | "YYYY-MM-DD HH:mm:ss", `limitEndToNow`, `onFocusNext?(input)` (legacy nextInputSelector; default `focusNextField`), `shortcut? {value,label}` ("Never overdue" checkbox, tabIndex -1, input read-only while checked), `earlierThan? {limit,text}`, `numberPad` (inputmode=numeric), `now?: () => Date`, plus input props/ref. Calendar popover (button tabIndex -1): Today (hidden with limitEndToNow), Close, later days disabled, time input for datetime.
- `DateField` (GrocyForm): BaseFieldProps + the picker props + `limitStartToNow`, `invalidFeedback` (legacy text, shown on invalid); `required` default true; label shows `DateTimeago`.
- `DateTimeago({value})`: "Today" / "in 2 days" / nothing for 2999-12-31.
- Pure (`date-shortcuts.ts`): `applyTypedShorthand`, `applyArrowKey`, `isValidPickerValue`, `isEarlierThan`, `parseStrict`, `parseLoose`, `formatValue`, `initialPickerValue({format, now, initWithNow, initialValue})`, `NEVER_DATETIME`.
- `useCalendarSettings()`, `useBestBeforeNumberPad()` (FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD); both work outside ShellProvider.
- Adopted: `ShellData.calendar {firstDayOfWeek, showWeekNumbers}` (shell-data.ts), `useOptionalShell()` (shell.tsx).

**Shortcuts** (legacy datetimepicker.js): x → 2999-12-31; +/-n d|m|y; MMDD (next year if past); YYYYMMDD; YYYYMMe / YYYYMM+ → month end; all move focus on. Arrows: empty → today + focus on; Up/Down ∓1 day, Left/Right ∓1 week; Shift: months / years.

**Decisions**: `p4-03-keydown-arrows`, `p4-03-shorthand-edge-cases`, `p4-03-validity-and-calendar`.

**Tips**:
- Purchase/inventory due date: `<DateField name="best_before_date" label="Due date" invalidFeedback="A due date is required" shortcut={{value:"2999-12-31",label:"Never overdue"}} earlierThan={{limit: formatDate(new Date()), text:"The given date is earlier than today, are you sure?"}} numberPad={useBestBeforeNumberPad()} />`.
- `initWithNow`/`initialValue`: compute defaults with `initialPickerValue` in the client (avoid server/client time mismatch).
- Legacy `SetValue`/`Clear` = set the form value; `ChangeFormat` = change the `format` prop.
- Component tests: no jest-dom; stub ResizeObserver/scrollIntoView (see date-picker.test.tsx); DateField needs ConfirmProvider (GrocyForm).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-6dc4 · Date/time pickers: DatePicker, DateField, DateTimeago with every legacy keyboard shorthand, calendar popover (first day of week/week numbers from config), never-overdue shortcut, earlier-than info, number pad flag; 50 tests
- 2026-12-13 · agent-6dc4 · Date/time pickers: DatePicker, DateField, DateTimeago with every legacy keyboard shorthand, calendar popover (first day of week/week numbers from config), never-overdue shortcut, earlier-than info, number pad flag; 50 tests
