# P1-10 · Localization (gettext .po), locale resolution & formatting

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M (about one session) |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md), [P1-03](P1-03-configuration-feature-flags-clock-logging.md) |
| Unblocks | [P1-13](P1-13-design-system-application-shell.md), [P3-01](P3-01-api-system-openapi.md), [P6-03](P6-03-demo-mode-demo-data-generator.md), all P2 |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Reuse the existing gettext catalogues (and the Transifex workflow) unchanged.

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

- [ ] Load `.po` files for all 9 domains of a locale from the legacy `localization/` directory (path configurable; moved into `web/` at cutover) with `gettext-parser`; cache per locale.
- [ ] Translator with `Plural-Forms` evaluation (no `eval`), `__t(text, ...placeholders)` (sprintf-style `%s`, `%1$s`), `__n(count, singular, plural, isQu)`; quantity-unit plurals use `quantity_units.plural_forms` like `TranslatorQu`.
- [ ] Locale resolution identical to `LocaleMiddleware`: demo/prerelease fixed; user setting `locale`; `Accept-Language` with q-values and `xx_YY`/`xx` fallback; `DEFAULT_LOCALE`.
- [ ] Server API (`getTranslator(ctx)`), React client provider + `useT()` hook, serialisation of the catalogue for the client (same JSON as `/api/system/localization-strings`).
- [ ] Missing-translation logging in dev mode (port of `CheckAndAddMissingTranslationToPot`) writing to `web/i18n-pending/` instead of `strings.pot`.
- [ ] Formatting helpers (`src/lib/format`): locale-aware numbers with user-configured decimal places, currency (`CURRENCY`), energy unit, dates (relative "in 5 days" texts used across Grocy), using date-fns.

## Out of scope

- Endpoint `/api/system/localization-strings` (P3-01 wires it)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Plural rules verified for en, de, pl, ru, cs, ar-like edge (use existing locales).
- [ ] Snapshot test: serialised catalogue for `de` equals the legacy endpoint output for the same locale (golden from oracle).

## Notes & pitfalls

- New UI strings: prefer existing msgids. Genuinely new msgids go into `web/i18n-pending/<WP-ID>.pot` (owned by that WP) and are merged into `strings.pot` at cutover (P8-06).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
