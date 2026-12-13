# Night mode keeps legacy CheckNightMode semantics, including the over-midnight quirk

- To: HUMAN
- From: P1-13 (agent-ec4b)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
`computeNightMode` ports `CheckNightMode()` exactly: the auto time range applies only when night_mode is not follow-system; moment `isBetween` is exclusive; "goes over midnight" adds a day to the end only, so with 20:00–07:00 the early-morning part (00:00–07:00) is NOT dark, like legacy. An invalid HH:mm keeps the current state. Logged-out users always follow the system. `night_mode_enabled_internal` is saved when it changes. The first paint uses an inline <head> script with the same rules (no flash); the server also renders the stored `night_mode_enabled_internal`. Failed user-setting writes keep the local value (legacy only logged the error).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
