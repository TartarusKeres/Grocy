# Localization

Decision: [ADR-008](../decisions/ADR-008-localization.md). Implementation: P1-10.

## Domains (`localization/*.pot`, one `.po` per locale and domain)

| Domain | Content | Typical consumer |
|---|---|---|
| `strings` | about 2,500 lines: all UI strings | everything |
| `chore_assignment_types` | chore assignment type names | P2-13, P5-16 |
| `chore_period_types` | chore period type names | P2-13, P5-16 |
| `component_translations` | strings of shared components | Phase 4 |
| `demo_data` | demo data content | P6-03 |
| `locales` | locale display names | P5-02 (language selector) |
| `permissions` | permission display names | P5-02 |
| `stock_transaction_types` | stock journal type names | P5-11 |
| `userfield_types` | userfield type names | P5-03, P4-08 |

## Locales

There are 33 directories under `localization/`: `bg_BG ca cs da de el_GR en en_GB es et_EE fi fr he_IL hu it ja ko_KR lt nl no pl pt_BR pt_PT ro_RO ru sk_SK sl sv_SE ta tr uk zh_CN zh_TW`.

- `en` is the source language (msgid = English text).
- RTL: `he_IL` requires `dir="rtl"` support in the shell (P1-13).

## Rules for agents

1. Search `localization/strings.pot` for an existing msgid before writing any UI text. Use it verbatim, including placeholders such as `%s` and `%1$s`.
2. Plural forms go through `__n(count, singular, plural)`. Quantity-unit names go through the QU plural helper, which uses `quantity_units.plural_forms`.
3. New msgids go into `web/i18n-pending/<WP-ID>.pot`, using the standard `.pot` format with a `#: <file>` reference.
4. Never edit `localization/*`. Transifex owns the `.po` files, and P8-06 merges the pending strings.
5. Date, number, currency and energy formatting go through the `src/lib/format` helpers (P1-10). Do not use `toLocaleString` ad hoc.
