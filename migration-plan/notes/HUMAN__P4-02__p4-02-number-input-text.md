# NumberInput is a text spinbutton; buttons step by 1 without float noise

- To: HUMAN
- From: P4-02 (agent-de35)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy numberpicker is <input type=number> with up/down buttons adding/subtracting 1 regardless of decimals. The port uses type=text + inputMode decimal + role=spinbutton so prices can show fixed decimals and a comma is accepted as decimal separator. Buttons and ArrowUp/Down keep legacy +/-1 ((v||0)+1, (v||1)-1) but results are cleaned of binary float noise (2.3-1 = 1.3, legacy showed 1.2999999999999998). Decimal-place validation is absolute (legacy browser step check was relative to min; identical for every legacy min). Values are not clamped; validation uses the legacy messages verbatim (including "This must between").

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
