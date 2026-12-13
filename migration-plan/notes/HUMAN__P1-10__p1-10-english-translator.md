# English pass-through translator: all placeholders, no provider

- To: HUMAN
- From: P1-10 (agent-b72d)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
P1-10 (ADR-011 English only). `__t` substitutes every placeholder value (sprintf/vsprintf semantics, positional `%1$s` supported). Legacy PHP `__t` passed only the first value to `sprintf`; every server call site passes at most one, so output is unchanged, and the client `grocy.js` `__t` already used all values. A missing argument renders as "" (`%s`) or 0 (`%d`/`%f`) instead of throwing. `__n` keeps the two legacy count renderings: server (`getTranslator`) prints the signed count like PHP (precision 14), client (`@/i18n` `__n`/`useT`) prints `Math.abs(count).toLocaleString("en")` like grocy.js. `isQu` uses the caller's `name`/`name_plural` with the English rule (n != 1); `quantity_units.plural_forms` is ignored (only relevant for non-English locales). There is no React provider: `useT()` returns the shared client translator. Relative dates port moment's `fromNow` thresholds on the plain millisecond difference (moment uses calendar-month differences, so month/year boundaries may differ by one in rare cases).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
