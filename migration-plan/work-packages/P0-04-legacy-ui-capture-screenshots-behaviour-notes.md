# P0-04 · Legacy UI capture (screenshots & behaviour notes)

> **Split by [ADR-011](../decisions/ADR-011-scope-reduction.md)** into [P0-04a](P0-04a-legacy-ui-capture-base-pages.md) and [P0-04b](P0-04b-legacy-ui-capture-upgrade-pages.md). This file is the shared background; claim a sub-WP.

| | |
|---|---|
| Phase | [0 – Legacy oracle](../phases/phase-0-legacy-oracle.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | — |
| Depends on | [P0-01](P0-01-legacy-runner-php-app-deterministic-clock.md), [P0-02](P0-02-fixture-datasets-snapshots.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Give UI agents a visual and behavioural reference of every legacy page without them having to run PHP.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/ui-capture/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P0-04
- `migration-plan/reference/ui-routes.md`
- `views/**`
- `public/viewjs/**`

## Tasks

- [ ] Playwright script that logs into the legacy runner (`demo` fixture) and captures a desktop (1440px) and mobile (390px) screenshot for every UI route in reference/ui-routes.md (use a representative id for routes with parameters).
- [ ] Per route, a short markdown note `oracle/ui-capture/<route-slug>.md`: visible sections, actions/buttons, keyboard shortcuts, query parameters the page understands (grep the view JS for `GetUriParam`), dialogs it opens, and user settings it reads.
- [ ] Index file `oracle/ui-capture/README.md` linking all routes.

## Out of scope

- Any redesign decisions (those are Phase 4/5).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Screenshot pair + note exists for all 84 routes (non-HTML routes like images may be noted only).

## Notes & pitfalls

- Frontend packages for the legacy UI come from `yarn install` (see `package.json`), the runner must serve `public/packages`.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
