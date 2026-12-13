// Owner WP: P5-06
// Smoke test of the product form: create a product (primary action), then edit it.
/* eslint-disable react-hooks/rules-of-hooks -- useFixture/useLogin are Playwright helpers, not React hooks */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

// One worker: useFixture resets the shared database in beforeAll (parallel workers would race).
test.describe.configure({ mode: "serial" });
useFixture(test, "edge");
useLogin(test);

test("creates a product and edits it", async ({ page }) => {
  await page.goto("./product/new");
  await expect(page.getByRole("heading", { name: "Create product" })).toBeVisible();
  await expect(page.getByLabel("Name")).toBeFocused();
  await page.getByLabel("Name").fill("E2E kiwi");

  await page.getByLabel("Default location").click();
  await page.getByRole("option").nth(1).click();
  await page.getByLabel("Quantity unit stock").click();
  await page.getByRole("option").nth(1).click();

  await page.getByRole("button", { name: "Save & continue" }).click();
  await expect(page).toHaveURL(/\/product\/\d+$/);
  await expect(page.getByRole("heading", { name: "Edit product" })).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("E2E kiwi");
  // The stock unit change moved the other units along.
  await expect(page.getByLabel("Default quantity unit purchase")).not.toHaveText("");
  await expect(page.getByRole("heading", { name: "Barcodes" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Product specific QU conversions" }),
  ).toBeVisible();

  await page.getByLabel("Minimum stock amount").fill("3");
  const saved = page.waitForResponse(
    (r) => r.url().includes("/api/objects/products/") && r.request().method() === "PUT",
  );
  await page.getByRole("button", { name: "Save & continue" }).click();
  expect((await saved).status()).toBe(204);
  await page.reload();
  await expect(page.getByLabel("Minimum stock amount")).toHaveValue("3");

  const results = await new AxeBuilder({ page }).include("main").analyze();
  expect(results.violations.filter((v) => v.impact === "critical")).toEqual([]);
});

test("disables min. stock amount below an accumulating parent", async ({ page }) => {
  await page.goto("./product/3"); // Gouda, parent Cheese accumulates its sub products
  await expect(page.getByLabel("Minimum stock amount")).toBeDisabled();
});
