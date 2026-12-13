// Owner WP: P5-10
// Smoke tests of the transfer and inventory pages: one booking each (primary action) on `edge`.
/* eslint-disable react-hooks/rules-of-hooks -- useFixture/useLogin are Playwright helpers, not React hooks */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

// One worker: useFixture resets the shared database in beforeAll (parallel workers would race).
test.describe.configure({ mode: "serial" });
useFixture(test, "edge");
// The login page is P5-01; until it is merged run with GROCY_DISABLE_AUTH=1 (user 1).
if (!process.env.GROCY_DISABLE_AUTH) useLogin(test);

async function pickProduct(page: Page, name: string) {
  const input = page.locator("#product_id");
  await expect(input).toBeFocused();
  await input.fill(name);
  await input.press("Tab");
}

test("transfers stock into the freezer", async ({ page }) => {
  await page.goto("./transfer");
  await expect(page.getByRole("heading", { name: "Transfer" })).toBeVisible();
  await pickProduct(page, "Bread");

  // Bread has stock only in the Pantry, its default location.
  await expect(page.locator("#location_id_from")).toHaveText("Pantry (Default location)");
  await expect(page.getByTestId("product-card")).toContainText("Bread");
  await page.locator("#display_amount").fill("2");
  await page.getByLabel("To location").click();
  await expect(page.getByRole("option", { name: "Pantry" })).toHaveCount(0);
  await page.getByRole("option", { name: "Freezer" }).click();

  const booked = page.waitForResponse(
    (r) => r.url().includes("/api/stock/products/12/transfer") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "OK" }).click();
  expect((await booked).status()).toBe(200);
  await expect(
    page.getByText(/Transfered 2 .* of Bread from Pantry \(Default location\) to Freezer/),
  ).toBeVisible();
  await expect(page.getByText("Frozen", { exact: true })).toBeVisible();
  await expect(page.locator("#product_id")).toHaveValue("");

  const results = await new AxeBuilder({ page }).include("main").analyze();
  expect(results.violations.filter((v) => v.impact === "critical")).toEqual([]);
});

test("sets a new stock amount and undoes it", async ({ page }) => {
  await page.goto("./inventory");
  await expect(page.getByRole("heading", { name: "Inventory" })).toBeVisible();
  await pickProduct(page, "Yogurt");

  const amount = page.locator("#display_amount");
  await expect(amount).toHaveValue("3");
  await amount.fill("5");
  await expect(page.locator("#inventory-change-info")).toContainText("will be added to stock");

  const booked = page.waitForResponse(
    (r) => r.url().includes("/api/stock/products/14/inventory") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "OK" }).click();
  expect((await booked).status()).toBe(200);
  await expect(page.getByText(/Stock amount of Yogurt is now 5 /)).toBeVisible();

  const undone = page.waitForResponse((r) => /\/api\/stock\/transactions\/.+\/undo$/.test(r.url()));
  await page.getByRole("button", { name: "Undo" }).click();
  expect((await undone).status()).toBe(204);
  await expect(page.getByText("Transaction successfully undone")).toBeVisible();

  const results = await new AxeBuilder({ page }).include("main").analyze();
  expect(results.violations.filter((v) => v.impact === "critical")).toEqual([]);
});
