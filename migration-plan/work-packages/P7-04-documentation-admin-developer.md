# P7-04 · Documentation (admin & developer)

> **Split by [ADR-011](../decisions/ADR-011-scope-reduction.md)** into [P7-04a](P7-04a-deployment-guide-base.md) and [P7-04b](P7-04b-documentation-admin-developer.md). This file is the shared background; claim a sub-WP.

| | |
|---|---|
| Phase | [7 – Data migration & operations](../phases/phase-7-data-migration-ops.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | — |
| Depends on | [P7-03](P7-03-docker-compose-backups-upgrades.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Users can install, migrate, configure and extend the new app.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/docs/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P7-04
- `README.md`
- `docs/*.md`
- `all WP handoff notes`

## Tasks

- [ ] Install (Docker, bare Node), migrate from PHP (step by step incl. rollback), configuration reference (generated from P1-03 types), auth modes, barcode plugins (JS plugin authoring guide), label printing, API compatibility notes and accepted differences, developer architecture guide.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
