# copyProduct runs in one transaction

- To: HUMAN
- From: P2-04 (agent-5717)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy CopyProduct ran its INSERT, DELETE and INSERT as separate statements without a transaction. copyProduct wraps them in withTransaction (conventions: multi-document writes run in a transaction), so a failure no longer leaves a half-copied product. Results on success are identical.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
