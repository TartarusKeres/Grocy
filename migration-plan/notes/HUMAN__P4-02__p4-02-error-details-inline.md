# Save errors show the API error_message inline in the toast

- To: HUMAN
- From: P4-02 (agent-de35)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy ShowGenericError shows the message plus "Click to show technical details", which opens a bootbox with error_message. The kit's showGenericError shows the legacy message as the toast title and the error_message as its description (20 s, legacy toastr timeOut). One click less, no extra dialog host needed, screen readers get the detail. UI-only difference.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
