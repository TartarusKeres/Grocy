// Owner WP: P5-05
// Smoke tests of the products list (filters, copy, merge, delete) and the product barcode form.
/* eslint-disable react-hooks/rules-of-hooks -- useFixture/useLogin are Playwright helpers, not React hooks */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

// One worker: useFixture resets the shared database in beforeAll (parallel workers would race).
test.describe.configure({ mode: "serial" });
useFixture(test, "edge");
// Pages need a session; the login page is P5-01. With GROCY_DISABLE_AUTH the default user is used.
if (!process.env.GROCY_DISABLE_AUTH) useLogin(test);

const dataRows = (page: Page) => page.locator("tbody tr");

test("/products lists, filters and copies products", async ({ page }) => {
  await page.goto("./products");
  await expect(page.getByRole("heading", { name: "Products" })).toBeVisible();
  await expect(dataRows(page)).toHaveCount(19);
  await expect(dataRows(page).first()).toContainText("Beer");

  await page.getByRole("searchbox").fill("chee");
  await expect(dataRows(page)).toHaveCount(1);
  await page.getByRole("button", { name: "Clear filter" }).click();
  await expect(dataRows(page)).toHaveCount(19);

  await page.goto("./products?product-group=4");
  await expect(dataRows(page)).toHaveCount(2);

  await page.goto("./products?filter=only_out_of_stock&include_disabled");
  await expect(dataRows(page)).toHaveCount(2);
  await expect(page.getByRole("switch", { name: "Show disabled" })).toBeChecked();

  const results = await new AxeBuilder({ page }).include("main").analyze();
  expect(results.violations.filter((v) => v.impact === "critical")).toEqual([]);

  await page.goto("./products");
  await page.getByRole("button", { name: "Actions for Saffron" }).click();
  await page.getByRole("menuitem", { name: "Copy" }).click();
  await expect(page).toHaveURL(/\/product\/\d+$/);
  await expect(page.getByRole("heading", { name: "Edit product" })).toBeVisible();
});

test("/products merges and deletes products", async ({ page }) => {
  await page.goto("./products");
  const copies = dataRows(page).filter({ hasText: "Saffron" });
  await expect(copies).toHaveCount(2);

  await page.getByRole("button", { name: "Actions for Saffron" }).first().click();
  await page.getByRole("menuitem", { name: "Merge" }).click();
  const dialog = page.getByRole("dialog", { name: "Merge products" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Product to remove").click();
  await page.getByRole("option", { name: "Salt", exact: true }).click();
  await dialog.getByRole("button", { name: "OK" }).click();
  await expect(dialog).toBeHidden();
  await expect(dataRows(page).filter({ hasText: "Salt" })).toHaveCount(0);

  const copy = dataRows(page).filter({ hasText: "Copy of Saffron" });
  await copy.getByRole("button", { name: "Delete this item" }).click();
  await expect(
    page.getByRole("alertdialog", {
      name: 'Are you sure you want to delete product "Copy of Saffron"?',
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(copy).toHaveCount(0);
  await expect(copies).toHaveCount(1);
  await expect(dataRows(page)).toHaveCount(18);
});

test("/productbarcodes/new creates a barcode and returns to the product", async ({ page }) => {
  await page.goto("./productbarcodes/new?product=1");
  await expect(page.getByRole("heading", { name: "Create Barcode" })).toBeVisible();
  await expect(page.getByText("Barcode for product")).toContainText("Milk");
  await expect(page.getByRole("textbox", { name: "Barcode" })).toBeFocused();
  await page.getByRole("textbox", { name: "Barcode" }).fill("E2E-123");
  // Legacy numberpicker: the amount is required even though the unit is optional.
  await page.getByLabel("Amount").fill("2");
  await page.getByLabel("Note").fill("e2e note");
  const saved = page.waitForResponse(
    (r) => r.url().includes("/api/objects/product_barcodes") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Save" }).click();
  expect((await saved).status()).toBe(200);
  await expect(page).toHaveURL(/\/product\/1$/);
  await expect(page.getByRole("cell", { name: "E2E-123" })).toBeVisible();

  await page.goto("./productbarcodes/1");
  await expect(page.getByRole("heading", { name: "Edit Barcode" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Barcode" })).toHaveValue("4000000000017");
  await expect(page.getByLabel("Note")).toHaveValue("Single carton");
});
