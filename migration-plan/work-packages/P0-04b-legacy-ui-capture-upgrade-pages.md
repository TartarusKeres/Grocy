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

- [x] Run the P0-04a capture script for routes whose owner WP has Release `B1`–`B5`; text notes only, plus desktop screenshots for recipes overview, recipe form, meal plan, chores overview.
- [ ] Append the upgrade routes to `oracle/ui-capture/README.md` (handover from P0-04a, PROTOCOL 5.5). **Partly:** the index is in `oracle/ui-capture/upgrades/README.md`; the base README is not in Owns, so its link needs HUMAN.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [x] A note exists for every upgrade-release route.

## Notes & pitfalls

## Handoff notes

- Output: `oracle/ui-capture/upgrades/` holds 16 route notes (B2: 7, B3: 6, B4: 2, B5: 1) and `README.md` index. Screenshots: `upgrades/screens/` (recipes, recipe_1, mealplan, choresoverview; 128-colour where over 150 KB).
- Routes covered: `/recipes`, `/recipe/{id}`, `/recipe/{id}/pos/{pos}`, `/recipessettings`, `/mealplan`, `/mealplansections`, `/mealplansection/{id}`, `/choresoverview`, `/choretracking`, `/choresjournal`, `/chores`, `/chore/{id}`, `/choressettings`, `/stockentry/{id}/label`, `/barcodescannertesting`, `/manifest`.
- Not in these releases: P2-18, P2-19, P2-17 have no own page here.
- Deviation from the Owns list: the base index `oracle/ui-capture/README.md` is NOT edited (P0-04a is done and frozen). Its handover text asked for an append; instead the index is in `upgrades/README.md`. **Needs HUMAN or P0-04a owner to add one link** to `upgrades/README.md` from the base README.
- Static reads, not runner-verified, except the four screenshots. The notes mark "Print on label printer" and "Configure userfields" buttons as dropped by ADR-011.
- Runner: `dockerd` must be started in the sandbox first (`dockerd &`); local PHP here is 8.3 and cannot run the local mode (needs 8.5). `reset.sh demo 8111` took ~2.5 min.
- Dependants (P5-13..P5-16, P2-19b, P4-10, P6-01): start with the note for your route, then the screenshot if one exists.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-12 · agent-f9f6 (haiku/medium): captured 16 upgrade-route notes and 4 screenshots from the demo runner; index in `upgrades/README.md`. Next: `mp done` (base README link needs HUMAN).
