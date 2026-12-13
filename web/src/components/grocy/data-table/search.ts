// Owner WP: P4-01
/**
 * Text helpers of the DataTable: port of the `accentNeutralise` / `stripHtml` search and order
 * types of `grocy_datatables.js` and of the DataTables "smart" global search.
 */
import type { DataTableValue } from "./types";

/** Port of `String.prototype.accentNeutralise` (extensions.js). */
export function accentNeutralise(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function isEmptyValue(value: DataTableValue): value is null | undefined | "" {
  return value === null || value === undefined || value === "";
}

export function valueToText(value: DataTableValue): string {
  if (isEmptyValue(value)) return "";
  return String(value);
}

/** Normalised haystack/needle form: accent-neutral, lower case. */
export function normaliseSearchText(text: string): string {
  return accentNeutralise(text).toLowerCase();
}

/**
 * Splits a search string like DataTables' smart search: whitespace-separated terms, `"quoted
 * phrases"` kept together. Every term must match somewhere in the row.
 */
export function parseSearchTerms(search: string): string[] {
  const terms: string[] = [];
  const pattern = /"([^"]*)"|(\S+)/g;
  for (const match of search.matchAll(pattern)) {
    const term = normaliseSearchText(match[1] ?? match[2] ?? "").trim();
    if (term) terms.push(term);
  }
  return terms;
}

/** True when every term occurs in the normalised haystack. */
export function matchesSearch(haystack: string, terms: readonly string[]): boolean {
  return terms.every((term) => haystack.includes(term));
}

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/**
 * Sort comparison: empty values first (like DataTables, where "" sorts before text), numbers
 * numerically, everything else as accent- and case-insensitive text with natural number order.
 */
export function compareValues(a: DataTableValue, b: DataTableValue): number {
  const aEmpty = isEmptyValue(a);
  const bEmpty = isEmptyValue(b);
  if (aEmpty || bEmpty) return aEmpty === bEmpty ? 0 : aEmpty ? -1 : 1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return collator.compare(accentNeutralise(String(a)), accentNeutralise(String(b)));
}
