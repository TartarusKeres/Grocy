# Cache factor text rendered like the oracle's SQLite

- To: HUMAN
- From: P2-03 (agent-3fc6)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
cache__quantity_unit_conversions_resolved.factor is a TEXT column, so legacy stores the REAL factor as text. Hooks write it with sqliteRealToText (services/quantity-units/sqlite-real.ts), a port of current SQLite's "%!.17g" rendering (18 digits, re-rounded to 17 unless a shorter form round-trips, always a decimal point: 1000.0, 5.0e-05), because that is what the trigger-parity oracle (better-sqlite3, SQLite 3.54) produces. Legacy's SQLite 3.46 used 15 digits, so rows seeded from fixtures keep 15-digit text (e.g. 0.00416666666666667) while rows our hooks write carry the more precise value. Readers must parse the factor with Number() and never compare it as text.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
