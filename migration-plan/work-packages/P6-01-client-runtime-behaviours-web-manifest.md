# P6-01 · Client runtime behaviours & web manifest

| | |
|---|---|
| Phase | [6 – Cross-cutting features](../phases/phase-6-cross-cutting.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | B5 |
| Depends on | [P1-13](P1-13-design-system-application-shell.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md) |
| Unblocks | [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The small global behaviours users rely on.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Client-side label-printer webhook execution is dropped.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/runtime/**`
- `web/src/app/manifest/route.ts`
- `web/src/app/(app)/layout.tsx` (adopted from P1-09, P1-13: mount P6-01 runtime behaviours (shell has no mount point))
- `web/src/app/layout.tsx` (adopted from P1-01, P1-13: inject data/custom_css.html and custom_js.html on every page like legacy layout)
- `web/src/app/manifest/route.test.ts` (adopted from nobody: test next to owned file)
- `web/tests/e2e/runtime.spec.ts` (adopted from nobody: P6-01 smoke test (precedent P1-13, P4-11))

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P6-01
- `public/js/grocy_dbchangedhandling.js`
- `public/js/grocy_wakelockhandling.js`
- `public/js/grocy_uisound.js`
- `public/js/grocy_clock.js`
- `public/js/grocy.js (fullscreen card, RunWebhook)`
- `views/layout/default.blade.php (custom_css.html / custom_js.html)`
- `controllers/SystemController.php (Manifest)`

## Tasks

- [ ] Auto reload on external DB change (poll `/api/system/db-changed-time`, user setting `auto_reload_on_db_change`, pause while forms are dirty).
- [ ] Keep screen on (Wake Lock API; settings `keep_screen_on`, `keep_screen_on_when_fullscreen_card`).
- [ ] UI sounds API (`uisounds/`), header clock (`show_clock_in_header`), fullscreen card toggling.
- [ ] Inject `data/custom_css.html` and `data/custom_js.html` like legacy (server-read, rendered raw - admin-controlled).
- [ ] Client-side label printer webhook execution when `LABEL_PRINTER_RUN_SERVER` is false.
- [ ] `/manifest` route (PWA manifest identical in content).

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /manifest` -> `manifest/route.ts`

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Notes & pitfalls

- The shell (P1-13) exposes mount points; if one is missing, write a note to P1-13 / HUMAN instead of editing shell files.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
