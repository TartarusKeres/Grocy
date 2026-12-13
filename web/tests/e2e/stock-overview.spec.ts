// Owner WP: P5-07
// Smoke tests of the stock overview, stock entries, stock entry form, location content sheet and
// stock settings pages.
//   mp e2e tests/e2e/stock-overview.spec.ts   (GROCY_DISABLE_AUTH=1 skips the login)
import { expect, test } from "@playwright/test";

// Aliased: these are Playwright helpers, not React hooks (react-hooks/rules-of-hooks).
import { useFixture as resetToFixture, useLogin as loginAs } from "../helpers/playwright";

resetToFixture(test, "edge");
if (!process.env.GROCY_DISABLE_AUTH) loginAs(test);
test.describe.configure({ mode: "serial" });

test("stock overview consumes one unit and undoes it", async ({ page }) => {
  await page.goto("./stockoverview");
  await expect(page.getByRole("heading", { level: 1, name: "Stock overview" })).toBeVisible();
  await expect(page.getByTestId("stock-overview-summary")).toContainText("total value");
  const table = page.getByRole("table", { name: "Stock overview" });
  const beer = table.getByRole("row").filter({ hasText: "Beer" });
  await expect(beer).toContainText("24 Bottles");

  await beer.getByRole("button", { name: "Consume 1 Bottle of Beer" }).click();
  await expect(page.getByText("Removed 1 Bottle of Beer from stock")).toBeVisible();
  await expect(beer).toContainText("23 Bottles");

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Booking successfully undone")).toBeVisible();
  await expect(beer).toContainText("24 Bottles");
});

test("stock overview status chip filters the table", async ({ page }) => {
  await page.goto("./stockoverview");
  const table = page.getByRole("table", { name: "Stock overview" });
  await expect(table.getByRole("row").filter({ hasText: "Beer" })).toHaveCount(1);
  await page.getByRole("button", { name: /below defined min\. stock amount/ }).click();
  await expect(table.getByRole("row").filter({ hasText: "Saffron" })).toHaveCount(1);
  await expect(table.getByRole("row").filter({ hasText: "Beer" })).toHaveCount(0);
});

test("stock entries filter by product and consume an entry", async ({ page }) => {
  await page.goto("./stockentries?product=6");
  await expect(page.getByRole("heading", { level: 1, name: "Stock entries" })).toBeVisible();
  const table = page.getByRole("table", { name: "Stock entries" });
  await expect(table.getByRole("row").filter({ hasText: "Milk" })).toHaveCount(0);
  const spaghetti = table.getByRole("row").filter({ hasText: "Spaghetti" }).first();
  await expect(spaghetti).toBeVisible();
  await spaghetti.getByRole("button", { name: "Consume this stock entry" }).click();
  await expect(page.getByText(/Removed .* of Spaghetti from stock/)).toBeVisible();
});

test("stock entry form saves the note", async ({ page }) => {
  await page.goto("./stockentries?product=10");
  const row = page.getByRole("table", { name: "Stock entries" }).getByRole("row").nth(1);
  await row.getByRole("link", { name: "Edit stock entry" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Edit stock entry" })).toBeVisible();
  await page.getByLabel("Note").fill("Checked by e2e");
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page.getByText("Stock entry successfully updated")).toBeVisible();
  await expect(page).toHaveURL(/\/stockentries/);
  await expect(page.getByRole("table", { name: "Stock entries" })).toContainText("Checked by e2e");
});

test("location content sheet lists a table per location", async ({ page }) => {
  await page.goto("./locationcontentsheet");
  await expect(
    page.getByRole("heading", { level: 1, name: "Location Content Sheet" }),
  ).toBeVisible();
  const sheets = page.getByTestId("location-sheet");
  const inStock = await sheets.count();
  expect(inStock).toBeGreaterThan(0);
  await expect(page.getByLabel("Show only in stock products")).toBeChecked();
  await page.getByLabel("Show only in stock products").click();
  await expect(page).toHaveURL(/include_out_of_stock/);
  await expect(page.getByLabel("Show only in stock products")).not.toBeChecked();
});

test("stock settings save a setting", async ({ page }) => {
  await page.goto("./stocksettings");
  await expect(page.getByRole("heading", { level: 1, name: "Stock settings" })).toBeVisible();
  const toggle = page.getByLabel("Show all out of stock products");
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(page.getByText("Saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Show all out of stock products")).toBeChecked();
  // Quick consume amount disables the default consume amount.
  await page.getByLabel('Use the products "Quick consume amount"').click();
  await expect(page.getByLabel("Default amount for consume")).toBeDisabled();
});
