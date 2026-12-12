# P0-04b · Legacy UI capture: upgrade pages

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | S |
| Model | haiku |
| Effort | medium |
| Release | B1 |
| Depends on | [P0-04a](P0-04a-legacy-ui-capture-base-pages.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P0-04 (ADR-011) |

## Goal

Same as P0-04a for the routes of the upgrade releases (B1–B5).

## Owns (exclusive write scope)

- `oracle/ui-capture/upgrades/**`
- `oracle/ui-capture/README.md` (handover from P0-04a, PROTOCOL 5.5)

## Read first

- `mp brief P0-04b` (includes PROTOCOL rules, dependency handoffs and notes)
- [P0-04a](P0-04a-legacy-ui-capture-base-pages.md) handoff notes

## Tasks

- [ ] Run the P0-04a capture script for routes whose owner WP has Release `B1`–`B5`; text notes only, plus desktop screenshots for recipes overview, recipe form, meal plan, chores overview.
- [ ] Append the upgrade routes to `oracle/ui-capture/README.md` (handover from P0-04a, PROTOCOL 5.5).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] A note exists for every upgrade-release route.

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
