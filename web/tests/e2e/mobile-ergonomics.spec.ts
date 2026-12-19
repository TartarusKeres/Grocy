// Owner WP: FIX-009
// Phone ergonomics (UX review U1–U3, migration-plan/reports/ux-review.md) at 390×844.
//   mp e2e tests/e2e/mobile-ergonomics.spec.ts
import { expect, test } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";
import { smallTargets } from "../helpers/touch-targets";

test.describe.configure({ mode: "serial" });
useFixture(test, "edge");
useLogin(test);
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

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
