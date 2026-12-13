# P4-07 · Product card

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-09](P4-09-charts-rich-text.md), [P3-04](P3-04-api-stock-reads-stock-entry.md) |
| Unblocks | [P2-18](P2-18-files-image-processing.md), [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](P5-08-page-purchase.md), [P5-09](P5-09-page-consume.md), [P5-10](P5-10-pages-transfer-inventory.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The product side card shown on stock booking pages and the stock overview.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No picture in the base version; P2-18 (release B1) adds it through a handover of this folder.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/cards/product-card/**`
- `web/src/lib/format/date.ts` (adopted from P1-10: export humanizeDuration (moment duration.humanize) for the product card's average shelf life)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-07
- `public/viewjs/components/productcard.js`
- `views/components/productcard.blade.php`

## Tasks

- [ ] Stock amount (incl. opened, aggregated sub-products), location, last/average price, last purchased/used, average shelf life, spoil rate, price history chart (per shopping location), picture, links to edit/journal.

## Out of scope

- Chore/battery/calendar cards (P4-12)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
