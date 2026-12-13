// Owner WP: P4-02
"use client";

const FOCUSABLE =
  "input:not([type=hidden]):not([disabled]):not([readonly]), select:not([disabled]), textarea:not([disabled]):not([readonly]), button[role=combobox]:not([disabled]), [role=checkbox]:not([disabled]), [role=switch]:not([disabled])";

/** Focuses and selects a form control (legacy `$('#x').focus().select()`). */
export function focusAndSelect(element: HTMLElement | null | undefined): void {
  if (!element) return;
  element.focus();
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    try {
      element.select();
    } catch {
      // types like color/file have no selection
    }
  }
}

/**
 * Moves focus to the next enabled control of the same form, for scanner flows where Enter in
 * one field continues with the next one. Returns false when there is none.
 */
export function focusNextField(current: HTMLElement): boolean {
  const scope = current.closest("form") ?? document.body;
  const controls = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.tabIndex >= 0,
  );
  const next = controls[controls.indexOf(current) + 1];
  if (!next) return false;
  focusAndSelect(next);
  return true;
}
