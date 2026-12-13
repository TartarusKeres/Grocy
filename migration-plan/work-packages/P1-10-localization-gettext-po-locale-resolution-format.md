# P1-10 · English strings & formatting

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md), [P1-03](P1-03-configuration-feature-flags-clock-logging.md) |
| Unblocks | [P1-13](P1-13-design-system-application-shell.md), [P2-01](P2-01-users-user-settings-permission-administration.md), [P2-03](P2-03-quantity-units-conversion-engine.md), [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-06](P2-06-stock-history-prices-journals-caches.md), [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-08](P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P2-09](P2-09-shopping-lists.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md), [P2-11](P2-11-recipes-operations.md), [P2-12](P2-12-meal-plan.md), [P2-13](P2-13-chores.md), [P2-17](P2-17-external-barcode-lookup-plugins.md), [P2-18](P2-18-files-image-processing.md), [P2-19](P2-19-grocycode-barcode-images.md), [P2-19a](P2-19a-grocycode-parse-format.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Reuse the existing gettext catalogues (and the Transifex workflow) unchanged.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- English only. No `.po` loading, no locale resolution, no Plural-Forms, no missing-translation logging, no `/api/system/localization-strings` catalogue.
- If the frozen contracts define `t()` / `__t()` / `__n()`, implement them as English pass-throughs (sprintf placeholders; `__n` picks singular/plural; QU plurals use `name_plural`). Otherwise UI code uses plain string literals.
- Formatting helpers stay, with a fixed `en` locale: decimal places from user settings, `CURRENCY`, energy unit, relative dates.
- `web/i18n-pending/README.md` only needs a one-line note that the folder is unused (ADR-011).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/i18n/**`
- `web/src/i18n/**`
- `web/src/lib/format/**`
- `web/i18n-pending/README.md`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-10
- `services/LocalizationService.php`
- `middleware/LocaleMiddleware.php`
- `localization/*.pot`
- `localization/en/*.po`
- `public/js/grocy.js (Translator usage, __t/__n)`
- `migration-plan/decisions/ADR-008-localization.md`
- `migration-plan/reference/localization.md`

## Tasks

- [ ] Load `.po` files for all 9 domains of a locale from the legacy `localization/` directory (path configurable; moved into `web/` at cutover) with `gettext-parser`; cache per locale. _(not applicable: ADR-011)_
- [ ] Translator with `Plural-Forms` evaluation (no `eval`), `__t(text, ...placeholders)` (sprintf-style `%s`, `%1$s`), `__n(count, singular, plural, isQu)`; quantity-unit plurals use `quantity_units.plural_forms` like `TranslatorQu`. _(not applicable: ADR-011)_
- [ ] Locale resolution identical to `LocaleMiddleware`: demo/prerelease fixed; user setting `locale`; `Accept-Language` with q-values and `xx_YY`/`xx` fallback; `DEFAULT_LOCALE`. _(not applicable: ADR-011)_
- [x] Server API (`getTranslator(ctx)`), React client provider + `useT()` hook, serialisation of the catalogue for the client (same JSON as `/api/system/localization-strings`).
- [ ] Missing-translation logging in dev mode (port of `CheckAndAddMissingTranslationToPot`) writing to `web/i18n-pending/` instead of `strings.pot`. _(not applicable: ADR-011)_
- [ ] Formatting helpers (`src/lib/format`): locale-aware numbers with user-configured decimal places, currency (`CURRENCY`), energy unit, dates (relative "in 5 days" texts used across Grocy), using date-fns. _(not applicable: ADR-011)_

## Out of scope

- Endpoint `/api/system/localization-strings` (P3-01 wires it)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [ ] Plural rules verified for en, de, pl, ru, cs, ar-like edge (use existing locales). _(not applicable: ADR-011)_
- [ ] Snapshot test: serialised catalogue for `de` equals the legacy endpoint output for the same locale (golden from oracle). _(not applicable: ADR-011)_

## Notes & pitfalls

- New UI strings: prefer existing msgids. Genuinely new msgids go into `web/i18n-pending/<WP-ID>.pot` (owned by that WP) and are merged into `strings.pot` at cutover (P8-06).

## Handoff notes

**What exists** (English only, ADR-011; no `.po` loading, locale resolution or catalogue endpoint):

- `src/i18n/` (isomorphic): `__t`, `__n` (client semantics, port of grocy.js), `useT()` (returns the shared translator, no provider needed), `sprintf` (`%s`, `%d`, `%f`, `%.Nf`, `%1$s`, `%%`), `phpNumberToString`, `selectPluralForm`, `createEnglishTranslator`, `clientTranslator`, `serverTranslator`, `LOCALE = "en"`.
- `src/server/i18n/`: `getTranslator(ctx?)` (contract `Translator`, port of `LocalizationService`), `getFormatOptions(ctx)` → `FormatOptions` from `CURRENCY`, `ENERGY_UNIT` and user settings `stock_decimal_places_amounts|prices_display|prices_input`.
- `src/lib/format/` (isomorphic): `formatQuantityAmount`, `formatCurrency`, `formatGenericNumber`, `formatEnergy` (display, ports of `RefreshLocaleNumberDisplay`), `formatQuantityAmountInput`, `formatCurrencyInput`, `formatGenericNumberInput` (inputs, no grouping), `createFormatter(options)`, `DEFAULT_FORMAT_OPTIONS`, `toNumberOrNull`; dates: `parseLocalDateTime`, `formatDate`, `formatDateTime`, `formatPrintTimestamp` (moment `l LT`), `formatRelativeTime(date, now)` (moment `fromNow`), `formatTimeago(ts, now, { dateOnly })` (port of `RefreshContextualTimeago`: Never / Unknown / Today / relative), `NEVER_DATE`, `UNKNOWN_DATE`.
- `web/i18n-pending/README.md`: one line, folder unused.

**Decisions**: `p1-10-english-translator` (all placeholders used, missing args render empty; server vs client count rendering in `__n`; `isQu` ignores `plural_forms`; no provider; fromNow on millisecond diff).

**Deviations**: non-numeric values passed to number formatters are returned unchanged (legacy showed `NaN`); an invalid `CURRENCY` code renders `1.00 XYZ` instead of throwing.

**Tips for dependants**:
- UI strings: plain literals with legacy wording; use `__t`/`__n` only for placeholders/plurals. QU names: `__n(amount, qu.name, qu.name_plural, true)`.
- Date helpers are pure: pass `now` (server: `clock.now()`; client: a `Date` from the page loader or `new Date()` in client code).
- Pages: build `FormatOptions` in the server loader with `getFormatOptions(ctx)`, pass the plain object to client components and call `createFormatter(options)` there.
- `/api/system/localization-strings` (P3-01) is dropped by ADR-011; nothing to serialise.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-b72d · English pass-through __t/__n (server + client), useT, en number/currency/energy/date formatting helpers with tests
