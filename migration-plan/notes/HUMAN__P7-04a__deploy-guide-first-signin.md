# Deploy guide documents admin/admin first sign-in ahead of P2-21/P5-01

- To: HUMAN
- From: P7-04a (agent-98d2)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Today a fresh database has no users and /login is a P5-01 stub, so the default login cannot be verified. web/docs/deploy.md section 2 states the target (admin/admin seeded by P2-21, sign in on the P5-01 login page, change password) and tells users to use reverse-proxy auth or DISABLE_AUTH until then; both were verified on a fresh compose install. P2-21 and P5-01 got notes to update/verify that section.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
