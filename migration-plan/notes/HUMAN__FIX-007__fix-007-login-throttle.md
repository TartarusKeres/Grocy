# Failed logins are throttled in memory per username and client address

- To: HUMAN
- From: FIX-007 (agent-efee)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Legacy has no throttling (security-base.md M1). `web/src/server/auth/login-throttle.ts`: every attempt counts as a failure up front (parallel guesses cannot race the argon2 check), success resets. Username key (lower-cased, trimmed): 5 free failures; client-address key: 20 free (households behind NAT, or all clients behind an unlisted proxy). Then each attempt waits 1 s * 2^(n-free), capped at 15 min, after the last one; attempts inside the window are refused WITHOUT checking the password and are not counted. Keys are forgotten after 24 h without failure; at most 10 000 keys (oldest dropped). Monotonic time (performance.now), not the app clock, so GROCY_FAKE_NOW cannot freeze it. Per process, reset on restart.
A throttled attempt returns the generic "Invalid credentials" result (login page unchanged; P5-01's form is not touched), so the right password is also refused while throttled. Trade-off accepted: anyone can delay logins of a known username by up to 15 min per attempt (no permanent lockout).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
