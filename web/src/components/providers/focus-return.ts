"use client";
// Owner WP: FIX-008
/**
 * Focus return for dialogs opened without a Radix trigger (the confirm service, EditPage dialog
 * mode). ui-guidelines: "focus is never lost after a toast or dialog" (WCAG 2.4.3, UX review A3).
 *
 * `captureFocusReturn()` remembers the element that opened the dialog: the focused element, or the
 * menu button when the dialog was opened from a dropdown menu item (the item disappears with the
 * menu). The returned `restore()` focuses it again when the dialog closes. If the opener is removed
 * afterwards (the row was deleted), focus moves to the same control in the row that took its
 * place (next row, else previous row), else to the page's primary action ("Add").
 */

/** Rows of DataTable (table rows and cards), grids and lists. */
const ROW_SELECTOR = 'tr, [role="row"], li';
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
/** Set by PageActionButton on a page's primary action. */
const PRIMARY_ACTION_SELECTOR = "[data-primary-action]";
/** How long a restored opener is watched for removal (a delete request plus re-render). */
const WATCH_MS = 10_000;

export type RestoreFocus = () => void;

function resolveOpener(active: Element | null): HTMLElement | null {
  if (!(active instanceof HTMLElement) || active === document.body) return null;
  const menu = active.closest<HTMLElement>('[role="menu"]');
  if (menu?.id) {
    const trigger = document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(menu.id)}"]`);
    if (trigger) return trigger;
  }
  return active;
}

function focusables(root: Element): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
}

function focusIfPossible(element: HTMLElement | null | undefined): boolean {
  if (!element?.isConnected) return false;
  element.focus();
  return document.activeElement === element;
}

function focusIsLost(): boolean {
  const active = document.activeElement;
  return active === null || active === document.body || !active.isConnected;
}

/** Call when a dialog opens (before focus moves into it). */
export function captureFocusReturn(): RestoreFocus {
  if (typeof document === "undefined") return () => {};
  const opener = resolveOpener(document.activeElement);
  if (!opener) return () => {};
  const row = opener.closest<HTMLElement>(ROW_SELECTOR);
  const rowList = row?.parentElement ?? null;
  const rowIndex = row && rowList ? Array.from(rowList.children).indexOf(row) : -1;
  const controlIndex = row ? focusables(row).indexOf(opener) : -1;

  function fallback(): void {
    if (rowList?.isConnected && rowIndex >= 0) {
      const rows = Array.from(rowList.children);
      for (const candidate of [rows[rowIndex], rows[rowIndex - 1]]) {
        if (!candidate) continue;
        const controls = focusables(candidate);
        if (focusIfPossible(controls[controlIndex] ?? controls[0])) return;
      }
    }
    focusIfPossible(document.querySelector<HTMLElement>(PRIMARY_ACTION_SELECTOR));
  }

  return () => {
    if (!focusIfPossible(opener)) {
      fallback();
      return;
    }
    const observer = new MutationObserver(() => {
      if (opener.isConnected) return;
      observer.disconnect();
      if (focusIsLost()) fallback();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), WATCH_MS);
  };
}
