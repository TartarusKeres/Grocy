# ADR-006: Side-by-side repository layout and cutover

- Status: Accepted
- Date: 2026-12-11
- Author: human (planning session; the user chose side-by-side)
- Affects WPs: all; P8-06 in particular

## Decision

- The new app lives in `web/`. The oracle tooling lives in `oracle/`. The plan lives in `migration-plan/`.
- The PHP application stays untouched at the repository root until P8-06, as read-only ground truth and as the oracle runtime.
- During the migration, the new app reads some shared legacy assets in place, through configurable paths:
  - `localization/` (`.po` files), via `GROCY_LOCALIZATION_PATH`;
  - `grocy.openapi.json` (spec);
  - `changelog/` (About page);
  - `public/img` and `public/uisounds`: P1-13 copies these into `web/public/`.
- **Cutover (P8-06), after GATE-2:**
  1. Move the shared assets into `web/`.
  2. Delete the PHP code and its tooling.
  3. Archive and delete `oracle/`.
  4. The human decides whether `web/` is hoisted to the repository root.

See [architecture/directory-layout.md](../architecture/directory-layout.md) for the full tree and the ownership map.
