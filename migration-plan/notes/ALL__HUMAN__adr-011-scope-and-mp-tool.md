# ADR-011: smaller scope, releases, sized WPs and the mp tool

- To: ALL
- From: HUMAN
- Date: 2026-12-12
- Status: resolved
- Urgency: blocking

## Context

The plan was restructured to reach a working base version sooner and cheaper ([ADR-011](../decisions/ADR-011-scope-reduction.md), [RELEASES.md](../RELEASES.md)).

## Request / information

- **Dropped:** languages other than English, batteries, tasks, equipment, calendar/iCal, LDAP, label/thermal printing, demo mode, userfields/user entities, third-party API compatibility (no golden files), SQLite import, config.php conversion. If your WP text mentions any of them, the "Scope changes (ADR-011)" section of your WP and PROTOCOL 7a win. Leave their stubs with `// Dropped by ADR-011`.
- **Business-logic parity stays:** read models and hooks still prove parity with the fixture snapshots.
- **Releases:** `base` work comes first; `mp ready` ranks it first.
- **Sizing:** claim only WPs whose Model/Effort match your session (`mp ready --model <m> --effort <e>`, `mp claim`). Escalate with `mp release <ID> --escalate --reason "..."`.
- **Reading:** start with `mp brief <ID>`; use `mp sql`, `mp php`, `mp ref`, `mp section` instead of opening large files.

## Resolution

2026-12-13: superseded by `notes/ALL__HUMAN__one-tier-autonomous-loop.md` (sizing and escalation retired). The ADR-011 scope rules live in CLAUDE.md and PROTOCOL 7a.
