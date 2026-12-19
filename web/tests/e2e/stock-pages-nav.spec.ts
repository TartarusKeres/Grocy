// Owner WP: ADD-002
// The stock pages are in the sidebar and one tap from each other, keeping the product filter.
//   mp e2e tests/e2e/stock-pages-nav.spec.ts   (GROCY_DISABLE_AUTH=1 skips the login)
import { expect, test } from "@playwright/test";

// Aliased: these are Playwright helpers, not React hooks (react-hooks/rules-of-hooks).
import { useFixture as resetToFixture, useLogin as loginAs } from "../helpers/playwright";

resetToFixture(test, "edge");
if (!process.env.GROCY_DISABLE_AUTH) loginAs(test);
test.describe.configure({ mode: "serial" });

test("sidebar and switcher move between the stock pages with the product", async ({ page }) => {
  await page.goto("./stockoverview");
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Stock entries" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Stock entries" })).toBeVisible();

  await page.getByLabel("Product").click();
  await page.getByRole("option", { name: "Spaghetti" }).click();
  const nav = page.getByRole("navigation", { name: "Stock pages" });
  await expect(nav.getByRole("link", { name: "Stock entries" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await nav.getByRole("link", { name: "Stock journal" }).click();
  await expect(page).toHaveURL(/\/stockjournal\?product=6$/);
  await expect(page.getByRole("heading", { level: 1, name: "Stock journal" })).toBeVisible();

  await nav.getByRole("link", { name: "Journal summary" }).click();
  await expect(page).toHaveURL(/\/stockjournal\/summary\?product_id=6$/);

  await nav.getByRole("link", { name: "Stock entries" }).click();
  await expect(page).toHaveURL(/\/stockentries\?product=6$/);

  await nav.getByRole("link", { name: "Stock overview" }).click();
  await expect(page).toHaveURL(/\/stockoverview$/);
});

test("a stock overview row opens that product's journal and entries", async ({ page }) => {
  await page.goto("./stockoverview");
  const beer = page.getByRole("table", { name: "Stock overview" }).getByRole("row", {
    name: /Beer/,
  });
  await beer.getByRole("link", { name: "Stock entries of Beer" }).click();
  await expect(page).toHaveURL(/\/stockentries\?product=\d+$/);
  const entries = page.getByRole("table", { name: "Stock entries" });
  await expect(entries.getByRole("row").filter({ hasText: "Beer" }).first()).toBeVisible();

  await entries
    .getByRole("row")
    .filter({ hasText: "Beer" })
    .first()
    .getByRole("link", { name: "Stock journal of Beer" })
    .click();
  await expect(page).toHaveURL(/\/stockjournal\?product=\d+$/);
});
