# Admin docs describe the finished app, with pointers where a part is not built yet

- To: HUMAN
- From: P7-04b (agent-38fc)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
The admin docs (web/docs/admin/) describe the behaviour of the finished base version (login form with admin/admin, barcode lookup endpoint, stock pages), because docs written against today's stubs would be outdated within days. Where a described part is still a stub, the page names the work package that delivers it (P5-01 login page, P3-06 external lookup endpoint) and points to a mode that works now. Dropped features (ADR-011) are not documented; legacy settings of them are only mentioned as "accepted and ignored". `GROCYCODE_TYPE` (label printing only) is left out of the settings reference. Developer docs summarise CLAUDE.md/PROTOCOL.md and link to them as the binding rules instead of copying them.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
