// Owner WP: FIX-009 (moved here by ADD-001 so other specs can share it)
import type { Page } from "@playwright/test";

export interface SmallTarget {
  readonly what: string;
  readonly height: number;
  readonly min: number;
}

/**
 * Visible interactive elements of the main content smaller than the touch rule (ui-guidelines:
 * 40 px). Checkbox, radio and switch inputs are measured by their row (the clickable label
 * around them); the clear/open/step buttons inside a field only need a 32 px hit area.
 */
export async function smallTargets(page: Page): Promise<SmallTarget[]> {
  return page.evaluate(() => {
    const selector = [
      "a[href]",
      "button",
      "input:not([type=hidden])",
      "select",
      "textarea",
      "[role=button]",
      "[role=checkbox]",
      "[role=radio]",
      "[role=switch]",
      "[role=combobox]",
      "[role=tab]",
    ].join(",");
    const result: { what: string; height: number; min: number }[] = [];
    for (const el of document.querySelectorAll<HTMLElement>(selector)) {
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none") continue;
      if (el.closest("[aria-hidden=true], [hidden], [inert]") && el.tabIndex !== -1) continue;
      let box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      // Visually hidden helpers (sr-only skip links, native inputs behind Radix controls).
      if (box.width <= 1 || box.height <= 1 || el.matches(".sr-only")) continue;
      let min = 40;
      const role = el.getAttribute("role") ?? el.getAttribute("type") ?? "";
      if (el.tagName === "INPUT" && el.getAttribute("aria-hidden") === "true") continue;
      if (["checkbox", "radio", "switch"].includes(role)) {
        // The row around the control, else the control's own hit area (its ::after overlay).
        const row = el.closest<HTMLElement>("[data-slot=field], label, [data-slot=toggle-row]");
        const after = getComputedStyle(el, "::after");
        const hitArea =
          after.position === "absolute"
            ? box.height - (parseFloat(after.top) || 0) - (parseFloat(after.bottom) || 0)
            : 0;
        const rowHeight = row?.getBoundingClientRect().height ?? 0;
        box = new DOMRect(box.x, box.y, box.width, Math.max(box.height, hitArea, rowHeight));
      } else if (
        el.closest(
          "[data-slot=entity-combobox], [data-slot=product-combobox], [data-slot=input-group]",
        ) &&
        el.tagName === "BUTTON"
      ) {
        min = 32;
      }
      if (box.height + 0.5 < min) {
        const name = el.getAttribute("aria-label") ?? el.textContent?.trim().slice(0, 40) ?? "";
        result.push({
          what: `${el.tagName.toLowerCase()}[${role}] "${name}" #${el.id}`,
          height: Math.round(box.height * 10) / 10,
          min,
        });
      }
    }
    return result;
  });
}

