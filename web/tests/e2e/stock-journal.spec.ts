// Owner WP: P5-11
// Smoke tests of the stock journal (filters, undo), the journal summary and the spendings report.
//   mp e2e tests/e2e/stock-journal.spec.ts   (GROCY_DISABLE_AUTH=1 skips the login)
import { expect, test } from "@playwright/test";

// Aliased: these are Playwright helpers, not React hooks (react-hooks/rules-of-hooks).
import { useFixture as resetToFixture, useLogin as loginAs } from "../helpers/playwright";

resetToFixture(test, "edge");
if (!process.env.GROCY_DISABLE_AUTH) loginAs(test);
test.describe.configure({ mode: "serial" });

test("stock journal lists bookings and undoes one", async ({ page }) => {
  // The edge bookings are from January 2026: show every month.
  await page.goto("./stockjournal?months=9999");
  await expect(page.getByRole("heading", { level: 1, name: "Stock journal" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Journal summary" })).toBeVisible();
  const table = page.getByRole("table", { name: "Stock journal" });
  await expect(table.getByRole("cell", { name: "Milk" }).first()).toBeVisible();

  // Product filter is server side (`product` query parameter).
  await page.goto("./stockjournal?months=9999&product=6");
  const row = table.getByRole("row").filter({ hasText: "Spaghetti" });
  await expect(row).toHaveCount(1);
  await expect(table.getByRole("cell", { name: "Milk" })).toHaveCount(0);
  await expect(row).toContainText("Purchase");

  await row.getByRole("button", { name: "Undo transaction" }).click();
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(page.getByText("Booking successfully undone")).toBeVisible();
  await expect(row.getByRole("button", { name: "Undo transaction" })).toBeDisabled();
  await expect(row).toContainText("Undone on");
});

test("stock journal client filters by transaction type", async ({ page }) => {
  await page.goto("./stockjournal?months=9999");
  const table = page.getByRole("table", { name: "Stock journal" });
  await page.getByLabel("Transaction type").click();
  await page.getByRole("option", { name: "Consume", exact: true }).click();
  await expect(table.getByRole("cell", { name: "Purchase", exact: true })).toHaveCount(0);
  await expect(table.getByRole("cell", { name: "Consume" }).first()).toBeVisible();
});

test("journal summary shows amounts per product, type and user", async ({ page }) => {
  await page.goto("./stockjournal/summary");
  await expect(
    page.getByRole("heading", { level: 1, name: "Stock journal summary" }),
  ).toBeVisible();
  const table = page.getByRole("table", { name: "Stock journal summary" });
  const beer = table.getByRole("row").filter({ hasText: "Beer" }).filter({ hasText: "Purchase" });
  await expect(beer).toContainText("26 Bottles");
});

test("spendings report groups totals and switches grouping", async ({ page }) => {
  await page.goto("./stockreports/spendings?start_date=2000-01-01&end_date=2999-12-31");
  await expect(
    page.getByRole("heading", { level: 1, name: "Stock report / Spendings" }),
  ).toBeVisible();
  const table = page.getByRole("table", { name: "Spendings", exact: true });
  await expect(table.getByRole("row").filter({ hasText: "Beer" })).toContainText("$20.10");
  await expect(page.getByRole("img", { name: "Spendings chart" })).toBeVisible();

  await page.getByRole("button", { name: "Store" }).click();
  await expect(page).toHaveURL(/group-by=store/);
  await expect(page.getByRole("button", { name: "Store" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Product group")).toHaveCount(0);
});
