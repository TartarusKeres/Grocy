# P0-04a · Legacy UI capture: base-version pages (text notes, few screenshots)

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | M |
| Model | haiku |
| Effort | medium |
| Release | base |
| Depends on | [P0-01](P0-01-legacy-runner-php-app-deterministic-clock.md), [P0-02](P0-02-fixture-datasets-snapshots.md) |
| Unblocks | [FIX-001](FIX-001-verify-base-ui-capture-notes.md), [P0-04b](P0-04b-legacy-ui-capture-upgrade-pages.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P0-04 (ADR-011) |

## Goal

Give base-version UI agents a behavioural reference of the legacy pages they rebuild, cheaply: text notes first, screenshots only where layout matters.

## Owns (exclusive write scope)

- `oracle/ui-capture/base/**`
- `oracle/ui-capture/README.md`
- `oracle/ui-capture/capture.ts`

## Read first

- `mp brief P0-04a` (includes PROTOCOL rules, dependency handoffs and notes)
- [P0-04](P0-04-legacy-ui-capture-screenshots-behaviour-notes.md) (parent, shared background)

## Tasks

- [x] Text note per legacy route for routes whose owner WP has Release `base` (`mp ref ui-routes` + `mp status --release base`), at `oracle/ui-capture/base/<route-slug>.md`: visible sections, actions/buttons, keyboard shortcuts, query parameters (`GetUriParam`), dialogs, user settings read. At most ~60 lines each.
- [x] Desktop screenshots (1440px, PNG, ≤150 KB each) only for: stock overview, purchase, consume, transfer, inventory, shopping list, product form, products list. No mobile screenshots.
- [x] Reusable Playwright capture script `oracle/ui-capture/capture.ts` (route list as input) for P0-04b.
- [x] `oracle/ui-capture/README.md` index.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] A note exists for every base-version route; screenshots exist for the 8 listed pages.

## Notes & pitfalls

## Handoff notes

- Output: `oracle/ui-capture/base/` has 39 route notes + `README.md` index; `base/screens/` has the 8 PNGs (all ≤150 KB); `capture.ts` is the reusable script (`--experimental-strip-types`, uses the sandbox chromium).
- Notes are a static read of Blade + view JS. Lines saying "to be checked in the runner" are unverified (e.g. user delete confirmation, permission grouping, session row actions).
- Keyboard shortcuts: the legacy pages have no global shortcut bindings I could find; only Enter in a form input submits (`keydown` handler on each form). Notes say so; the P0-04b pass should confirm this in the runner.
- Screenshots are from the `demo` fixture (`reset.sh demo 8111`), logged in as `Demo User` / `admin`. `_fresh` has no products, so it is not useful as a reference. Three PNGs were reduced to a 128-colour palette to meet the size limit.
- Route coverage: taken from `mp ref ui-routes` filtered by base-release owner WPs; ADR-011 dropped routes excluded. P0-04b should check this list against `mp status --release base` again.
- Runner: needs `dockerd` started in the sandbox; `reset.sh` builds the image on first run (~15 min).
- Dependants (P5-*): start with `oracle/ui-capture/base/<route>.md`, then open the screenshot if one exists.

## Work log

- 2026-12-12 · agent-c2e0 (haiku/medium): claimed P0-04a; wrote 39 route notes, README index and capture.ts (commit 89acc9e); started dockerd and built the runner; captured 8 screenshots from the demo fixture (c648c1e). Next: P0-04b (upgrade pages) can use this script and notes.

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
