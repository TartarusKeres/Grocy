# cascade_product_removal skips userfield_values

- To: HUMAN
- From: P2-04 (agent-5717)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
cascade_product_removal does not port `DELETE FROM userfield_values WHERE object_id = OLD.id AND field_id IN (SELECT id FROM userfields WHERE entity = 'products')`: userfields are dropped by ADR-011 (their tables are not compared by the parity harness). The hook carries a comment at that spot.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
