# P4-12 · Chore card

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | B3 |
| Depends on | [P1-13](P1-13-design-system-application-shell.md), [P3-09](P3-09-api-chores.md) |
| Unblocks | [P5-16](P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Side cards for chore/battery tracking pages and the inline mini calendar.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Chore card only. Battery card and calendar card are dropped (their folders keep the dropped marker).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/cards/chore-card/**`
- `web/src/components/grocy/cards/battery-card/**`
- `web/src/components/grocy/cards/calendar-card/**`
- `web/src/lib/format/date.ts` (adopted from P1-10: export moment humanize (duration without suffix) for the chore card's average frequency)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-12
- `public/viewjs/components/chorecard.js`
- `batterycard.js`
- `calendarcard.js`
- `views/components/chorecard.blade.php`
- `batterycard.blade.php`
- `calendarcard.blade.php`

## Tasks

- [ ] Chore card (last tracked, next estimated, tracked count, last done by, average frequency), battery card (last charged, next estimated, charge cycles), inline month calendar card (used on the shopping list page).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
