// Owner WP: ADD-002
// Back and Cancel on second-level screens, and filters that no longer add history entries.
//   mp e2e tests/e2e/back-navigation.spec.ts   (GROCY_DISABLE_AUTH=1 skips the login)
import { expect, test } from "@playwright/test";

// Aliased: these are Playwright helpers, not React hooks (react-hooks/rules-of-hooks).
import { useFixture as resetToFixture, useLogin as loginAs } from "../helpers/playwright";

resetToFixture(test, "edge");
if (!process.env.GROCY_DISABLE_AUTH) loginAs(test);
test.describe.configure({ mode: "serial" });

test("a journal filter change does not add a history entry", async ({ page }) => {
  await page.goto("./stockoverview");
  const beer = page.getByRole("table", { name: "Stock overview" }).getByRole("row", {
    name: /Beer/,
  });
  await beer.getByRole("link", { name: "Stock journal of Beer" }).click();
  await expect(page).toHaveURL(/\/stockjournal\?product=\d+/);
  await page.getByLabel("Date range").click();
  await page.getByRole("option", { name: "All" }).click();
  await expect(page).toHaveURL(/months=9999/);
  await page.goBack();
  await expect(page).toHaveURL(/\/stockoverview$/);
});

test("Cancel on a chore returns to the chores overview it came from", async ({ page }) => {
  await page.goto("./choresoverview");
  const row = page.locator("tbody tr").filter({ hasText: "Water plants" });
  await row.getByRole("button", { name: /Actions for/ }).click();
  await page.getByRole("menuitem", { name: "Edit chore" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Edit chore" })).toBeVisible();
  await expect(page.getByLabel("Name")).toBeFocused();
  await expect(page.getByRole("link", { name: "Back" })).toHaveAttribute("href", /\/chores$/);
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/choresoverview$/);
});

test("Back on a directly opened stock entry goes to the stock entries", async ({ page }) => {
  await page.goto("./stockentries");
  const edit = page
    .getByRole("table", { name: "Stock entries" })
    .getByRole("link", { name: "Edit stock entry" })
    .first();
  const href = (await edit.getAttribute("href"))!.replace(/\?.*$/, "");
  await page.goto(`.${href}`);
  await expect(page.getByRole("heading", { level: 1, name: "Edit stock entry" })).toBeVisible();
  await page.getByRole("link", { name: "Back" }).click();
  await expect(page).toHaveURL(/\/stockentries$/);
});

test("the product form has Cancel, and sidebar pages show no Back", async ({ page }) => {
  await page.goto("./product/6");
  await expect(page.getByRole("heading", { level: 1, name: "Edit product" })).toBeVisible();
  // Wait for hydration (the form focuses Name), see P5-14.
  await expect(page.getByLabel("Name")).toBeFocused();
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole("heading", { level: 1, name: "Products" })).toBeVisible();
  await page.goto("./stockoverview");
  await expect(page.getByRole("heading", { level: 1, name: "Stock overview" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back" })).toHaveCount(0);
});
