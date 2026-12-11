# P3-13 · API: calendar (iCal)

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | S (< half a session) |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](P0-03-contract-test-harness-record-verify.md), [P2-16](P2-16-calendar-events-ical.md) |
| Unblocks | [P5-20](P5-20-page-calendar.md), [P8-01](P8-01-full-api-compatibility-verification.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04](P8-04-security-review-permission-coverage.md) |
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
