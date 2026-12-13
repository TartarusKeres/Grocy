// Owner WP: P1-10
/**
 * Isomorphic English strings (ADR-011): no catalogues, no locale resolution. UI code mostly uses
 * plain string literals (legacy wording); `__t` / `__n` exist for placeholders and plurals.
 */
import type { Translator } from "@/server/contracts";

import { clientTranslator } from "./translator";

export { sprintf, phpNumberToString, type SprintfArg } from "./sprintf";
export {
  LOCALE,
  selectPluralForm,
  createEnglishTranslator,
  clientTranslator,
  serverTranslator,
  type EnglishTranslatorOptions,
} from "./translator";

/** Client-side `__t` (port of `grocy.js`). */
export const __t: Translator["__t"] = clientTranslator.__t;
/** Client-side `__n` (port of `grocy.js`); pass `isQu = true` with a unit's `name`/`name_plural`. */
export const __n: Translator["__n"] = clientTranslator.__n;

/**
 * The translator for components. English only, so there is no provider: the hook just returns
 * the shared client translator and is safe in both server and client components.
 */
export function useT(): Translator {
  return clientTranslator;
}
