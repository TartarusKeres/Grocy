// Owner WP: FIX-009
// Phone ergonomics (UX review U1–U3, migration-plan/reports/ux-review.md) at 390×844.
//   mp e2e tests/e2e/mobile-ergonomics.spec.ts
import { expect, test, type Page } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

test.describe.configure({ mode: "serial" });
useFixture(test, "edge");
useLogin(test);
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

interface SmallTarget {
  readonly what: string;
  readonly height: number;
  readonly min: number;
}

/**
 * Visible interactive elements of the main content smaller than the touch rule (ui-guidelines:
 * 40 px). Checkbox, radio and switch inputs are measured by their row (the clickable label
 * around them); the clear/open/step buttons inside a field only need a 32 px hit area.
 */
async function smallTargets(page: Page): Promise<SmallTarget[]> {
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

for (const path of ["stockoverview", "purchase", "product/new"]) {
  test(`${path}: every control meets the 40 px touch rule on a phone`, async ({ page }) => {
    await page.goto(`./${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await smallTargets(page)).toEqual([]);
  });
}

test("stockoverview: the first row shows on the first screen, filters fold", async ({ page }) => {
  await page.goto("./stockoverview");
  const filters = page.getByRole("group", { name: "Filters" });
  await expect(filters.getByLabel("Search")).toBeVisible();
  await expect(filters.getByLabel("Location")).toBeHidden();

  // The status chips form one row; the first stock row starts above the fold.
  const chips = page.getByRole("group", { name: "Status filter" }).getByRole("button");
  const tops = await chips.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
  const firstRow = page.getByRole("button", { name: /^Consume / }).first();
  await expect(firstRow).toBeInViewport();

  // "Filter" unfolds the filters and counts the active ones.
  const toggle = filters.getByRole("button", { name: /^Filter/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await filters.getByLabel("Location").click();
  await page.getByRole("option", { name: "Fridge" }).click();
  await expect(toggle).toHaveAccessibleName("Filter 1 active");
  await toggle.click();
  await expect(filters.getByLabel("Location")).toBeHidden();
  await expect(filters.getByRole("button", { name: "Clear filter" })).toBeHidden();
});
