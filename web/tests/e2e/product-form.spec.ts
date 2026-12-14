// Owner WP: P5-06
// Smoke test of the product form: create a product (primary action), then edit it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

// One worker: useFixture resets the shared database in beforeAll (parallel workers would race).
test.describe.configure({ mode: "serial" });
useFixture(test, "edge");
// P5-01 login page pending: run with GROCY_DISABLE_AUTH=1 until it exists.
if (!process.env.GROCY_DISABLE_AUTH) useLogin(test);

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

// P2-18: picture upload, display (downscaled) and delete.
test("uploads, shows and deletes a product picture", async ({ page }) => {
  // 2x1 px red PNG
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAD0lEQVQImWP4z8Dwn4EBAAj+Af/KOtJRAAAAAElFTkSuQmCC",
    "base64",
  );
  await page.goto("./product/1");
  await expect(page.getByRole("heading", { name: "Edit product" })).toBeVisible();
  await page.locator("input[type=file]").setInputFiles({
    name: "Red Dot.png",
    mimeType: "image/png",
    buffer: png,
  });
  const uploaded = page.waitForResponse(
    (r) => r.url().includes("/api/files/productpictures/") && r.request().method() === "PUT",
  );
  await page.getByRole("button", { name: "Save & continue" }).click();
  expect((await uploaded).status()).toBe(204);

  await page.reload();
  const current = page.getByRole("img", { name: "Current picture" });
  await expect(current).toBeVisible();
  await current.scrollIntoViewIfNeeded(); // loading="lazy"
  await expect.poll(() => current.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(2);

  // Retried: right after the reload the button may not be hydrated yet.
  await expect(async () => {
    await page.getByRole("button", { name: "Delete picture" }).click();
    await expect(page.getByText("The current picture will be deleted on save")).toBeVisible({
      timeout: 1000,
    });
  }).toPass();
  const deleted = page.waitForResponse(
    (r) => r.url().includes("/api/files/productpictures/") && r.request().method() === "DELETE",
  );
  const cleared = page.waitForResponse(
    (r) => r.url().includes("/api/objects/products/") && r.request().method() === "PUT",
  );
  await page.getByRole("button", { name: "Save & continue" }).click();
  expect((await deleted).status()).toBe(204);
  expect((await cleared).status()).toBe(204);
  await page.reload();
  await expect(page.getByText("No picture available")).toBeVisible();
});
