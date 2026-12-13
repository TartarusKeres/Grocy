# Login posts through a Server Action without password_base64

- To: HUMAN
- From: P5-01 (agent-4ef8)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy login.js base64-encodes the password into a hidden `password_base64` field before a normal form post, only to survive form encoding. The new login form posts `username`, `password` and `remember_me=on` through a Server Action (`loginAction`, `web/src/features/system/login-action.ts`), which calls P1-09 `processLogin` and redirects to `/` or `/login?invalid=true` exactly like `LoginController::ProcessLogin`. No base64 step: the Server Action body is multipart and carries any password unchanged. The page does not redirect when already logged in and never returns to the originally requested page (legacy parity). The "Invalid credentials" line is rendered server side from `?invalid=true` with role=alert. The login page renders in every auth mode like legacy (no hiding).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
