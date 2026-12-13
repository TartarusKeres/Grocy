// Owner WP: P4-05
/**
 * Pure helpers of the entity pickers: option matching (legacy `BootstrapComboboxDefaults.matcher`),
 * prefill lookups (legacy `option:contains(...)`) and the user display name.
 */

/** One choice of an entity picker. */
export interface PickerOption {
  readonly id: number;
  readonly label: string;
  /** Extra text the filter also searches (legacy `data-additional-searchdata`, e.g. a username). */
  readonly searchText?: string;
}

/** Legacy `String.prototype.accentNeutralise`. */
function accentNeutralise(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function fold(text: string): string {
  return accentNeutralise(text).toLowerCase();
}

/**
 * Whether `option` matches the typed `query`: accent- and case-insensitive substring of its label
 * or search text (legacy combobox matcher). An empty query matches everything.
 */
export function optionMatches(option: PickerOption, query: string): boolean {
  const q = fold(query);
  if (q === "") return true;
  return fold(option.label).includes(q) || fold(option.searchText ?? "").includes(q);
}

/** The options matching `query`, in their given order. */
export function filterOptions(
  options: readonly PickerOption[],
  query: string,
): readonly PickerOption[] {
  return options.filter((o) => optionMatches(o, query));
}

/**
 * The option a typed text resolves to on blur: the one whose label equals it ignoring case and
 * accents, else null (legacy bootstrap-combobox clears unmatched text).
 */
export function optionForText(options: readonly PickerOption[], text: string): PickerOption | null {
  const t = fold(text.trim());
  if (t === "") return null;
  return options.find((o) => fold(o.label) === t) ?? null;
}

/**
 * Legacy `prefillByName`: the first option whose label contains `name` (jQuery `:contains`, so
 * case-sensitive). `bySearchText` first tries the search text (legacy user picker's username).
 */
export function findPrefillOption(
  options: readonly PickerOption[],
  name: string,
  bySearchText = false,
): PickerOption | null {
  if (name === "") return null;
  if (bySearchText) {
    const hit = options.find((o) => (o.searchText ?? "").includes(name));
    if (hit) return hit;
  }
  return options.find((o) => o.label.includes(name)) ?? null;
}

/** Port of `GetUserDisplayName()` (helpers/extensions.php); PHP `empty()` treats null and `''` alike. */
export function userDisplayName(user: {
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
}): string {
  const first = user.first_name ?? "";
  const last = user.last_name ?? "";
  if (first === "" && last !== "") return last;
  if (last === "" && first !== "") return first;
  if (last !== "" && first !== "") return `${first} ${last}`;
  return user.username ?? "";
}

/** Entity rows with a name (locations, shopping locations, recipes) as picker options. */
export function namedOptions(
  rows: readonly { id: number; name?: string | null }[],
): PickerOption[] {
  return rows.map((r) => ({ id: r.id, label: r.name ?? "" }));
}

/** `users` rows as picker options: display name, searchable by username. */
export function userOptions(
  rows: readonly {
    id: number;
    username?: string | null;
    first_name?: string | null;
    last_name?: string | null;
    display_name?: string | null;
  }[],
): PickerOption[] {
  return rows.map((r) => ({
    id: r.id,
    label: r.display_name ?? userDisplayName(r),
    searchText: r.username ?? "",
  }));
}
