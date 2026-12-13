// Owner WP: P1-10
import type { Translator } from "@/server/contracts";

import { phpNumberToString, sprintf, type SprintfArg } from "./sprintf";

/** The only UI locale (ADR-011). */
export const LOCALE = "en";

/**
 * English plural rule (`Plural-Forms: nplurals=2; plural=(n != 1);`), evaluated like gettext on
 * `abs(floatval($number))`. An empty `plural` falls back to `singular` (legacy `__n`).
 */
export function selectPluralForm(count: number | string, singular: string, plural: string): string {
  const n = Math.abs(typeof count === "number" ? count : Number.parseFloat(count));
  return n === 1 ? singular : plural || singular;
}

export interface EnglishTranslatorOptions {
  /** How `__n` renders the count into the chosen form. */
  formatCount: (count: number) => string;
}

/**
 * English pass-through translator (ADR-011): msgids are returned unchanged, placeholders are
 * substituted. All placeholder values are used (legacy PHP passed only the first one to `sprintf`,
 * and every server call site passes at most one, so the results are the same).
 */
export function createEnglishTranslator(options: EnglishTranslatorOptions): Translator {
  return {
    locale: LOCALE,
    __t(text: string, ...placeholders: SprintfArg[]): string {
      return placeholders.length === 0 ? text : sprintf(text, ...placeholders);
    },
    __n(count: number, singular: string, plural: string): string {
      // isQu: the caller passes the unit's `name` / `name_plural`; English uses the same rule.
      return sprintf(selectPluralForm(count, singular, plural), options.formatCount(count));
    },
  };
}

/** Port of the server-side `LocalizationService` behaviour: the count is printed like PHP `sprintf`. */
export const serverTranslator: Translator = createEnglishTranslator({
  formatCount: phpNumberToString,
});

/** Port of the client-side `__n` in `grocy.js`: the count is `Math.abs(number).toLocaleString()`. */
export const clientTranslator: Translator = createEnglishTranslator({
  formatCount: (count) => Math.abs(count).toLocaleString(LOCALE),
});
