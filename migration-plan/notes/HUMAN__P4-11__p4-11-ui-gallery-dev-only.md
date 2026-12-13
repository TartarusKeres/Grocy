# UI gallery is dev-only, opt-in in production

- To: HUMAN
- From: P4-11 (agent-5732)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
`/ui-gallery` lives in the `(dev)` route group outside the app shell, with AppProviders but in-memory user settings (it never writes the signed-in user's settings). It renders under `next dev`; production builds return 404 unless `GROCY_UI_GALLERY=1`. The e2e smoke test runs the gallery tests when not in CI or when that variable is set, and otherwise asserts the 404.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
