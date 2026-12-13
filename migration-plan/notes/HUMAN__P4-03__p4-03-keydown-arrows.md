# Date picker: arrows on keydown, shorthands on value change

- To: HUMAN
- From: P4-03 (agent-6dc4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy runs everything in a keyup handler. The port handles arrow keys on keydown (preventDefault, so holding a key repeats and the caret does not jump) and the typed shorthands (x, +nd/m/y, MMDD, YYYYMMDD, YYYYMMe/+) on every value change. Results are identical per keystroke; paste and mobile keyboards (keyCode 229) work too.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
