# P5-02: user admin pages, deliberate differences from legacy

- To: HUMAN
- From: P5-02 (agent-2201)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Permissions page: unticking a parent unticks and enables its children. This follows userpermissions.js check_hierachy (`.prop('checked', checked)`); the FIX-001 capture note saying children stay ticked contradicts the code.
- Permissions of dropped features (Batteries, Tasks, Equipment, Calendar and children) are hidden (ADR-011) but their stored state is kept on Save (still sent when ticked and not covered by a ticked parent).
- Permission labels: English text from the capture note; the dropped ones use plain names (never shown).
- User form: the picture section is a named slot only (files API is release B1, P2-18). Saving keeps the current picture_file_name (legacy cleared it on every save without a new file).
- User form: "A password is required" for an empty enabled password (legacy only marked the field red); "Passwords do not match" kept.
- Delete errors (users, sessions) and user save errors show the generic error toast (legacy only logged to the console).
- /user/{id} pages for an unknown or non-numeric id render 404 (legacy: PHP error).
- /usersettings: Language dropped (ADR-011); the page holds the per-user display settings of the top bar menu (auto reload, clock, keep screen on, night mode) as auto-saved settings; no OK button.
- Session times are formatted on the server with formatTimeago (fixture clock); "never" for an empty last access like legacy.
- Fix outside Owns: adopted web/src/server/api/route.ts: Next 16.5 resolves context.params to undefined on non-dynamic routes, so every POST/PUT to e.g. /api/users answered 500. Regression test in route.test.ts.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
