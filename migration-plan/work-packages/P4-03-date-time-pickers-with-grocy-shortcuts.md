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

- [ ] Date and datetime inputs with calendar popover; legacy keyboard behaviour: arrow keys +/- day/month, shorthand inputs (`x` = never overdue `2999-12-31`, `YYYYMMDD`, `MMDD`, `+1d/+1m/+1y` style if legacy supports), "never overdue" shortcut checkbox, relative date hint ("in 3 days"), earlier-than-next warning slot.
- [ ] Mobile numeric keypad mode (`FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD`).
- [ ] First day of week from config/locale.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Keyboard interaction tests replicate every shortcut found in the legacy JS.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
