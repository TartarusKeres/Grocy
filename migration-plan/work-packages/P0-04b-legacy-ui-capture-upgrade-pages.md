# P0-04b · Legacy UI capture: upgrade pages

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | S |
| Model | haiku |
| Effort | medium |
| Release | B1 |
| Depends on | [P0-04a](P0-04a-legacy-ui-capture-base-pages.md) |
| Unblocks | [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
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
- [x] Append the upgrade routes to `oracle/ui-capture/README.md` (handover from P0-04a, PROTOCOL 5.5).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] A note exists for every upgrade-release route.

## Notes & pitfalls

## Handoff notes

- **Output:** 20 route notes in `oracle/ui-capture/upgrades/` (B2: 7 recipe and meal plan routes, B3: 6 chores routes, B4: 4 Grocycode images + stock entry label + barcode scanner testing, B5: manifest). Index: section "Upgrade routes" of `oracle/ui-capture/README.md`.
- **Screenshots:** `upgrades/screens/` recipes, recipe_1, `mealplan-start-2026-01-11` (fixture week), choresoverview. Taken with `upgrades/capture-fixed-clock.ts`, which pins the browser clock to the runner's instant; reproduce steps in `upgrades/README.md`.
- **Verification:** every page was loaded on the `demo` runner (fixed clock) and the notes were checked against the rendered page and against view, view JS and controller. Each note's Source line says what was checked.
- **Owner notes worth reading first:**
  - P5-14: Enter does nothing in the recipe form (dead `#save-recipe-button` handler); a new ingredient never takes the product's "not check stock fulfillment" default (`Grocy.Mode` bug). Decide parity or fix.
  - P5-15: "Week costs" use a Monday-based week (`%Y-%W` of `start`) while the calendar shows Sunday to Saturday, so the figure belongs to a different week after navigation. Entry delete has no confirm. Enter does nothing in the section form.
  - P5-16: `?chore=` is not read by `/choretracking`; tracking from the overview posts at once with no dialog; journal undo button stays enabled (bug).
  - P2-19b: Grocycode routes do no existence check (unknown ids return 200 PNG); stock entry codes are `grcy:p:<product>:<stock_id>`. All UI routes need a session.
  - P6-01: manifest `data` is base64 of `<page title>#<URL>`, not a version.
- **Keyboard:** no app-wide shortcuts; Escape closes the last dialog; date and number picker shorthands. Written once in the base README ("Keyboard (all pages)"); this corrects the P0-04a "no global bindings" handoff line.
- **Base coverage re-check (P0-04a request):** every base-release route is indexed except `/api`, `/manageapikeys`, `/manageapikeys/new`, which ADR-011 drops.
- **Gaps / for HUMAN:** `reference/ui-routes.md` still names P2-19 (split) as owner of the Grocycode routes; P2-19b owns them. `base/screens/` show wrong relative times (real browser clock); noted in the base README, not recaptured (P0-04a's files).
- **Runner here:** start `dockerd` first; local PHP 8.3 is too old for local mode. UI routes need a logged-in session (API key only under `/api`). Reset the runner before capturing: saving forms changes the data.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-12 · agent-f9f6 (haiku/medium): captured 16 upgrade-route notes and 4 screenshots from the demo runner; index in `upgrades/README.md`. Next: `mp done` (base README link needs HUMAN).
- 2026-12-12 · agent-f9f6 (opus/xhigh, one-time correction pass approved by HUMAN; WP sized haiku/medium): plan fix gave P0-04b the base README (handover); removed the duplicate HUMAN note commit; re-checked all 16 notes against code and the runner and rewrote them; added 4 Grocycode route notes; retook screenshots with a fixed browser clock; appended the index and keyboard section to the base README. Next: `mp done`.
