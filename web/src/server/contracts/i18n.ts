import "server-only";

/**
 * Translator contract (frozen after GATE-1, ADR-008). Implemented by P1-10
 * (`getTranslator(ctx)` in `@/server/i18n`), a port of `LocalizationService`.
 *
 * msgids are the legacy English texts from `localization/*.pot`; use them verbatim.
 */
export interface Translator {
  /** The locale the catalogue was loaded for, for example `de` or `pt_BR`. */
  readonly locale: string;
  /**
   * Port of `LocalizationService::__t`: translates `text` and substitutes sprintf-style
   * placeholders (`%s`, `%1$s`, `%d`). Legacy quirk: PHP passes only the first placeholder value to
   * `sprintf` unless that value is an array (then `vsprintf`); P1-10 documents how it is mirrored.
   */
  __t(text: string, ...placeholders: (string | number)[]): string;
  /**
   * Port of `LocalizationService::__n`: chooses the plural form for `count` with the locale's
   * `Plural-Forms` rule, then substitutes `count` into the result (`sprintf(…, $number)`). An empty
   * `plural` falls back to `singular`. With `isQu = true`, `singular` and `plural` are
   * quantity-unit names and the units' own `plural_forms` are used (`TranslatorQu`).
   */
  __n(count: number, singular: string, plural: string, isQu?: boolean): string;
}
