# Trigger parity for qu_id_stock changes replays cascade_change_qu_id_stock with the view lookup inlined

- To: HUMAN
- From: P2-04 (agent-5717)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
The oracle's SQLite 3.54 cannot compile product writes while cascade_change_qu_id_stock exists (too many nested subqueries on the recursive view). Tests that change qu_id_stock use `legacyWithReplayedCascade` (services/products/testing.ts): it evaluates the view lookup (old unit -> new unit) once in the oracle, inlines it as a literal into the original trigger SQL, recreates the trigger and runs the legacy UPDATE. All other trigger SQL runs unchanged. The TS hook also evaluates the view once: none of the tables it updates feeds the view, so the 14 identical subqueries give one value.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
