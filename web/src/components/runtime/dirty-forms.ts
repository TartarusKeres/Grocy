// Owner WP: P6-01
/**
 * Dirty-form tracking (legacy `public/js/grocy.js`): any `keyup`, `paste`, `change` or `click` on an
 * input, select or textarea adds the class `is-dirty` to it and to its form. Auto reload pauses while
 * a dirty form exists.
 */

export const DIRTY_CLASS = "is-dirty";
const EVENTS = ["keyup", "paste", "change", "click"] as const;
const FIELD_SELECTOR = "input, select, textarea";

function markDirty(event: Event): void {
  const target = event.target;
  if (!(target instanceof Element) || !target.matches(FIELD_SELECTOR)) return;
  target.classList.add(DIRTY_CLASS);
  target.closest("form")?.classList.add(DIRTY_CLASS);
}

/** Installs the document listeners; returns the cleanup. */
export function trackDirtyForms(doc: Document = document): () => void {
  for (const type of EVENTS) doc.addEventListener(type, markDirty, true);
  return () => {
    for (const type of EVENTS) doc.removeEventListener(type, markDirty, true);
  };
}

/** Legacy `$("form.is-dirty").length > 0`. */
export function hasDirtyForm(doc: Document = document): boolean {
  return doc.querySelector(`form.${DIRTY_CLASS}`) !== null;
}

/** Clears the dirty state of a form and its fields (e.g. after a successful save without reload). */
export function markFormClean(form: HTMLFormElement): void {
  form.classList.remove(DIRTY_CLASS);
  for (const field of form.querySelectorAll(`.${DIRTY_CLASS}`)) field.classList.remove(DIRTY_CLASS);
}
