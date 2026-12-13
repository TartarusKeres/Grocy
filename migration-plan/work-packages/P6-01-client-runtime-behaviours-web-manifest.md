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

- [x] Auto reload on external DB change (poll `/api/system/db-changed-time`, user setting `auto_reload_on_db_change`, pause while forms are dirty).
- [x] Keep screen on (Wake Lock API; settings `keep_screen_on`, `keep_screen_on_when_fullscreen_card`).
- [x] UI sounds API (`uisounds/`), header clock (`show_clock_in_header`), fullscreen card toggling.
- [x] Inject `data/custom_css.html` and `data/custom_js.html` like legacy (server-read, rendered raw - admin-controlled).
- [ ] Client-side label printer webhook execution when `LABEL_PRINTER_RUN_SERVER` is false. _(not applicable: ADR-011)_
- [ ] `/manifest` route (PWA manifest identical in content). _(not applicable: ADR-011)_

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /manifest` -> `manifest/route.ts`

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Notes & pitfalls

- The shell (P1-13) exposes mount points; if one is missing, write a note to P1-13 / HUMAN instead of editing shell files.

## Handoff notes

**What exists** (web/src/components/runtime/)
- `runtime-behaviours.tsx` ("use client"): `RuntimeBehaviours` (mounted once in `(app)/layout.tsx`) = `DirtyFormTracker`, `AutoReload`, `KeepScreenOn`, `HeaderClock` (portal into P1-13's `[data-slot=header-clock]`, `l LT` below sm / `LLLL` from sm), `ManifestLink`.
- `auto-reload.ts`: pure `evaluatePoll`, `parseChangedTime`, constants (60 s poll, 50 s idle).
- `dirty-forms.ts`: `trackDirtyForms()`, `hasDirtyForm()`, `markFormClean(form)`, `DIRTY_CLASS` ("is-dirty", like legacy).
- `fullscreen-card.ts`: `setFullscreenCard(on, card?)`, `toggleFullscreenCard(card?)`, `isFullscreenCard()`, `useFullscreenCard()`, `subscribeFullscreenCard()`. Styles in `runtime.css`: `.fullscreen`, `.card-header-fullscreen`, `.hide-on-fullscreen-card`.
- `wake-lock.ts`: `wantsWakeLock()`, `ScreenWakeLock` (Screen Wake Lock API).
- `ui-sound.ts`: `uiSound.{askForPermission,success,error,barcodeScannerBeep}()`, `playUiSound(name)`.
- `manifest.ts`: `buildWebManifest(data)`, `manifestHref()`, `pageTitleOf()`. Route `app/manifest/route.ts` (session required).
- `custom-html.tsx` (server): `CustomCss`, `CustomJsHtml`, `readCustomHtml()`; `custom-js.tsx` runs the scripts once. Both mounted in the root layout.

**Adopted**: `app/layout.tsx`, `app/(app)/layout.tsx`, `app/manifest/route.test.ts`, `tests/e2e/runtime.spec.ts`.

**Decisions**: `p6-01-wake-lock-api`, `p6-01-runtime-mounts`. Label-printer client webhooks dropped (ADR-011), no code.

**Tests**: unit (manifest, auto-reload, wake-lock, custom-html), component `runtime-behaviours.test.tsx` (clock, dirty forms, fullscreen, auto reload with fake timers, custom JS), `route.test.ts`, e2e `runtime.spec.ts` (manifest link + /manifest JSON, clock toggle). Custom JS execution and custom CSS checked by hand in Chromium (jsdom does not run scripts).

**Tips for dependants**
- Recipes / meal plan (fullscreen recipe card): `toggleFullscreenCard(cardEl)` and put `hide-on-fullscreen-card` on edit buttons; clear it with `setFullscreenCard(false, cardEl)` when the dialog closes (legacy `hidden.bs.modal`). Auto reload pauses and keep-screen-on reacts automatically.
- Forms that save without navigating: call `markFormClean(form)` afterwards, or auto reload stays paused on that page.
- Scanner pages (P5): `uiSound.askForPermission()` inside the first user gesture, then `barcodeScannerBeep()` / `success()` / `error()`.
- e2e here needs a MongoDB replica set on 27017 (`mongod --replSet rs0`, `replSetInitiate`) and `GROCY_MODE=dev` until P5-01 builds the login page.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-8251 · Runtime behaviours (auto reload, keep screen on via Wake Lock API, header clock, UI sounds, fullscreen card, dirty forms), custom CSS/JS injection and /manifest
