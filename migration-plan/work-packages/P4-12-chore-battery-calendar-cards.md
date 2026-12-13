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
- `web/src/lib/format/date.test.ts` (adopted from P1-10: test next to adopted date.ts (formatDuration))

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-12
- `public/viewjs/components/chorecard.js`
- `batterycard.js`
- `calendarcard.js`
- `views/components/chorecard.blade.php`
- `batterycard.blade.php`
- `calendarcard.blade.php`

## Tasks

- [ ] Chore card (last tracked, next estimated, tracked count, last done by, average frequency), battery card (last charged, next estimated, charge cycles), inline month calendar card (used on the shopping list page). _(not applicable: ADR-011)_

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (`web/src/components/grocy/cards/chore-card/`, client components):
- `ChoreCard({ choreId, now?, className? })`: port of chorecard.blade.php/js. Header "Chore overview" with "Chore journal" (→ `/choresjournal?chore=<id>`) and edit (→ `/chore/<id>`) buttons, disabled while `choreId` is null or loading. Body: name, description (nl2br, sanitised via RichTextContent), Tracked count, Average execution frequency (humanized), Last tracked (+ "Today"/"x days ago"; date cut for track_date_only), Last done by (hidden when CHORES_ASSIGNMENTS is off).
- `ChoreCardDialog({ choreId, onClose, now? })`: the legacy `asModal` variant (open while choreId is not null, Close button). Use it for the chores overview's `.chorecard-trigger` links.
- `useChoreDetails(choreId)` + `choreDetailsQueryKey(choreId)` (`["chores", id, "details"]`): invalidate after track/undo so the card refreshes (legacy called `ChoreCard.Refresh` after tracking).
- `fetchChoreDetails`, `ChoreDetails` (typed with the real `tracked_count` key; OpenAPI says `track_count`), pure `choreCardView(details, now)` and `nl2br`.
- `formatDuration(ms)` added to `@/lib/format` (moment `duration().humanize()`).
- `battery-card/`, `calendar-card/`: dropped markers only (ADR-011).

**Decision** `p4-12-chore-card`: legacy fields only (no "next estimated" despite the task text); journal is a plain link, not an embedded dialog.

**Tips**: the card reads the feature flag via `useOptionalShell` (defaults on outside the shell). Wrap tests in `QueryProvider` + `TooltipProvider`; stable test ids `chore-card-name|tracked-count|average-frequency|last-tracked|last-done-by`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-59db · Chore card (ChoreCard + ChoreCardDialog, useChoreDetails, formatDuration); battery/calendar cards dropped by ADR-011
- 2026-12-13 · agent-59db · Chore card (ChoreCard + ChoreCardDialog, useChoreDetails, formatDuration); battery/calendar cards dropped by ADR-011
