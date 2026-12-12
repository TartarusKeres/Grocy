# P3-13 · API: calendar (iCal)

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** calendar and iCal are dropped. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | S |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| Unblocks | [P8-03](P8-03-performance-large-datasets.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

iCal feed and sharing link.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/calendar/**`
- `oracle/golden/calendar/**`
- `web/src/app/api/calendar/ical/route.ts`
- `web/src/app/api/calendar/ical/sharing-link/route.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-13
- `controllers/Api/CalendarApiController.php`

## Tasks

- [ ] `/api/calendar/ical` (session, API key or `secret` special-purpose key, content type `text/calendar`), `/api/calendar/ical/sharing-link`.

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/calendar/ical` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/calendar/ical/sharing-link` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Parsed ICS events equal the golden ones.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
