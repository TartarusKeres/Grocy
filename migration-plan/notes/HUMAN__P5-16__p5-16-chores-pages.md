# Chores pages: server reload instead of in-place row updates, checkbox assignees

- To: HUMAN
- From: P5-16 (agent-d97e)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Choices in the P5-16 chores pages where the port differs from legacy or legacy was unclear:

- Overview tracking (track next / track now / skip) posts like legacy, shows the legacy toast, then reloads the rows from the server (router.refresh) instead of patching the row in place; status counts are computed by the server loader with the same thresholds as ChoresController::Overview (due-soon count includes due today, like RefreshStatistics).
- "Chore journal" in the overview row menu links to /choresjournal?chore=<id> instead of the embedded iframe dialog (same as P4-12's card).
- The chore form's "Assign to" multi-select (bootstrap-select) is a checkbox list of users; required unless the assignment type is "No assignment", with the legacy message.
- Weekday checkboxes, period_days and period_interval are normalised on save like choreform.js (period_days 1 except monthly/hourly, interval 1 for manually/adaptive, period_config only for weekly).
- The start date lock (chore tracked at least once) is decided by the server loader instead of the client's objects/chores_log call.
- Journal: names of inactive chores are shown (legacy looked them up in the active list only and would fail); the undo button is disabled after undo (legacy bug kept it enabled); no confirmation, like legacy.
- Chores list: "Clear filter" only clears the search (legacy also unticked "Show disabled" without reloading, which left the list inconsistent).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
