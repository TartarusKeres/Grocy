# ADR-008: Keep gettext catalogues

- Status: Accepted
- Date: 2026-12-11
- Author: human (planning session)
- Affects WPs: P1-10, all UI WPs, P8-06

## Decision

- The `.po`/`.pot` files under `localization/` stay the source of truth: 33 locales and 9 domains (`strings`, `chore_assignment_types`, `chore_period_types`, `component_translations`, `demo_data`, `locales`, `permissions`, `stock_transaction_types`, `userfield_types`). Transifex (`.tx/`) keeps working unchanged.
- Runtime: `gettext-parser` loads the catalogues. A small translator evaluates `Plural-Forms` safely, without `eval`. The server API (`__t`, `__n`) and a client hook (`useT`) share the same catalogue JSON, which is also served by `/api/system/localization-strings`.
- Do **not** convert to i18next or ICU JSON. That would break the Transifex workflow and 33 existing translations.
- Agents never edit `localization/*`. New msgids go into `web/i18n-pending/<WP-ID>.pot` and are merged at cutover (P8-06). Prefer existing msgids: the UI should reuse legacy wording wherever possible, which keeps the existing translations valid.
