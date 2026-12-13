# Date picker: shorthands only produce valid dates

- To: HUMAN
- From: P4-03 (agent-6dc4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy $.isNumeric accepted "1.23"/"1e10" for MMDD and moment produced "Invalid date" for impossible MMDD (e.g. 0231) or "+d". The port matches digits only and leaves the typed text unchanged when the shorthand would yield an invalid date. Kept legacy quirk: MMDD for today moves to next year (midnight today is before now).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
