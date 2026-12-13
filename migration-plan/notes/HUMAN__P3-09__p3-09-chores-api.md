# Chores API: 403 for missing permissions, 400 for non-integer path ids

- To: HUMAN
- From: P3-09 (agent-f6cd)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy `TrackChoreExecution` and `UndoChoreExecution` call `User::CheckPermission` inside their try block, so a missing CHORE_TRACK_EXECUTION / CHORE_UNDO_EXECUTION answers 400 `Permission missing: X` (PermissionMissingException is caught by `catch (\Exception)`). The Next.js routes declare the permission statically, so they answer 403 with the same message, like every other ported route. The UI only checks for a non-2xx status.
Non-integer path ids (`/chores/abc`, `/chores/abc/execute`) answer 400 with the service's not-found message (`Chore does not exist`) instead of legacy's 500 TypeError, following `p3-04-stock-read-api`. `/executions/abc/undo` already answered 400 in legacy.
A `done_by` that is not an integer id answers 400 `User does not exist` (legacy reaches the same message through the service). A non-integer numeric `chore_id` on calculate-next-assignments answers 400 `Chore does not exist`.
The legacy redundant second CheckPermission for `done_by != current user` (same permission) is dropped: no effect.
Verified on the oracle (edge): details, filtered current list, execute (defaults, date-only cut, skipped, invalid date ignored), undo, calculate-next-assignments, merge and their error messages match.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
