# Auth-bypass modes use the first user's id, not a hard-coded id 1

- To: HUMAN
- From: P1-09 (agent-4db4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy defines GROCY_USER_ID = 1 in dev/demo/prerelease/embedded/DISABLE_AUTH modes (app.php, public/index.php) but takes username and picture from SessionService::GetDefaultUser() (lowest id). The request context needs one consistent user, so it uses the default (lowest-id) user for id, name, permissions and settings, as the RequestContext contract states. Identical whenever user 1 exists (the normal case). With no users at all the context has user null, authenticated true and no permissions.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
