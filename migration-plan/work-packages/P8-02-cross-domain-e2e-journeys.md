# P8-02 · Cross-domain E2E journeys

> **Split by [ADR-011](../decisions/ADR-011-scope-reduction.md)** into [P8-02a](P8-02a-e2e-journeys-base.md) and [P8-02b](P8-02b-e2e-journeys-upgrades.md). This file is the shared background; claim a sub-WP.

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | — |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

End-to-end confidence across pages.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/tests/e2e/journeys/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P8-02

## Tasks

- [ ] Journeys: purchase -> consume -> below min stock -> shopping list -> purchase from list; recipe with nested recipe -> meal plan -> consume; chore with product consumption; userfields on products; API key creation and use; night mode/user settings persistence; mobile viewport scanner-first purchase.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
