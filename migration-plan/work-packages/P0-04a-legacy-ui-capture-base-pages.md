# P0-04a · Legacy UI capture: base-version pages (text notes, few screenshots)

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | M |
| Model | haiku |
| Effort | medium |
| Release | base |
| Depends on | [P0-01](P0-01-legacy-runner-php-app-deterministic-clock.md), [P0-02](P0-02-fixture-datasets-snapshots.md) |
| Unblocks | [P0-04b](P0-04b-legacy-ui-capture-upgrade-pages.md) |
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

- [ ] Text note per legacy route for routes whose owner WP has Release `base` (`mp ref ui-routes` + `mp status --release base`), at `oracle/ui-capture/base/<route-slug>.md`: visible sections, actions/buttons, keyboard shortcuts, query parameters (`GetUriParam`), dialogs, user settings read. At most ~60 lines each.
- [ ] Desktop screenshots (1440px, PNG, ≤150 KB each) only for: stock overview, purchase, consume, transfer, inventory, shopping list, product form, products list. No mobile screenshots.
- [ ] Reusable Playwright capture script `oracle/ui-capture/capture.ts` (route list as input) for P0-04b.
- [ ] `oracle/ui-capture/README.md` index.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] A note exists for every base-version route; screenshots exist for the 8 listed pages.

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
