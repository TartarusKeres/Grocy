# App shell reads user, permissions and settings from the request context, with a default-user fallback until P1-09

- To: HUMAN
- From: P1-13 (agent-ec4b)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
`loadShellData()` (web/src/components/layout/shell-data.ts) uses `tryGetRequestContext()`. Without a context (P1-09 has not yet wrapped page rendering in `runWithRequestContext`) it uses user 1 `admin`, every permission and `DEFAULT_USER_SETTINGS`, matching the auth-bypass behaviour of `SessionService::GetDefaultUser()`. Once P1-09 provides a page context, nothing in the shell changes. Settings are read key by key through `ctx.userSettings.get()` for every key of `DEFAULT_USER_SETTINGS`.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
