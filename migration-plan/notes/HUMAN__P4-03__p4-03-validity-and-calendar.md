# Date picker: invalid optional text is invalid; calendar picks keep time

- To: HUMAN
- From: P4-03 (agent-6dc4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy left the previous custom validity when a non-required picker held non-date text; the port treats non-empty non-date text as invalid always, empty as valid unless required. Picking a day in datetime format keeps the current time (or now's time when empty); a time input sits in the popover. First day of week: CALENDAR_FIRST_DAY_OF_WEEK (0-6), empty = Sunday (moment en); week numbers: CALENDAR_SHOW_WEEK_OF_YEAR. Both exposed on ShellData.calendar (adopted shell-data.ts).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
