# External lookup route: every error is a 400, add only for add=true

- To: HUMAN
- From: P3-06 (agent-911c)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy StockApiController::ExternalBarcodeLookup wraps the whole lookup in catch (\Exception) and answers GenericErrorResponse (400). The route therefore maps every thrown Error (BarcodeLookupError, hook ConstraintError, plain Errors from user .mjs plugins, fetch network errors) to 400 {error_message}; only HttpErrors keep their status. Unexpected errors are not logged as 500, matching legacy.
`add`: legacy checks `add === 'true' || add === 1`; PSR-7 query values are always strings, so `add=1` never adds. The route adds only for `add=true` (the P2-17 handoff tip mentioning add=1 is superseded).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
