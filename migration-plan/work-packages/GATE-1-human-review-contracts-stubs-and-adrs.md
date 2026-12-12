# GATE-1 · Human review: contracts, stubs and ADRs

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | S |
| Model | human |
| Effort | — |
| Release | base |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md) |
| Unblocks | [P2-01](P2-01-users-user-settings-permission-administration.md), [P2-03](P2-03-quantity-units-conversion-engine.md), [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-06](P2-06-stock-history-prices-journals-caches.md), [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-08](P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P2-09](P2-09-shopping-lists.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md), [P2-11](P2-11-recipes-operations.md), [P2-12](P2-12-meal-plan.md), [P2-13](P2-13-chores.md), [P2-17](P2-17-external-barcode-lookup-plugins.md), [P2-18](P2-18-files-image-processing.md), [P2-19](P2-19-grocycode-barcode-images.md), [P2-19a](P2-19a-grocycode-parse-format.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

> **Human gate.** Agents never claim this row; the human orchestrator sets it to `done`.

## Goal

The human orchestrator reviews the frozen contracts and the stub skeleton before Phase 2 fans out to many agents.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- (none)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to GATE-1
- `web/src/server/contracts/**`
- `migration-plan/decisions/*`

## Tasks

- [ ] Review contracts and directory layout.
- [ ] Accept or amend ADRs (status Proposed -> Accepted).
- [ ] Set STATUS row to done (or file FIX WPs).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] STATUS row set to `done` by the human.

## Notes & pitfalls

- Agents never claim GATE rows.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
