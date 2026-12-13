# Forms warn before leaving with unsaved changes (new behaviour)

- To: HUMAN
- From: P4-02 (agent-de35)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy forms have no dirty-state guard; the WP task asks for one. GrocyForm (guardUnsavedChanges, default true) uses beforeunload and a confirm dialog for same-origin in-app links ("You have unsaved changes. Do you really want to leave this page?", Leave/Stay). Off after a successful save until reset. Browser back/forward is not intercepted (no App Router API). Links can opt out with data-skip-unsaved-guard.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
