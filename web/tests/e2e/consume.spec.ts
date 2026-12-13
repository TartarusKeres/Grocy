// Owner WP: P5-09
// Smoke test of /consume: consume a product (primary action) with Undo, then mark one as opened.
/* eslint-disable react-hooks/rules-of-hooks -- useFixture/useLogin are Playwright helpers, not React hooks */
import { expect, test } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

test.describe.configure({ mode: "serial" });
useFixture(test, "edge");
// Until the login page exists (P5-01) the spec runs with GROCY_DISABLE_AUTH=1.
if (!process.env.GROCY_DISABLE_AUTH) useLogin(test);

test("consumes a product and undoes it", async ({ page }) => {
  await page.goto("./consume");
  await expect(page.getByRole("heading", { level: 1, name: "Consume" })).toBeVisible();
  const product = page.locator("#product_id");
  await expect(product).toBeFocused();
  await product.fill("Spaghetti");
  await product.press("Tab");

  // Defaults: amount 1, the product's only stock location (its default location).
  await expect(page.getByTestId("product-card")).toContainText("Spaghetti");
  await expect(page.locator("#display_amount")).toHaveValue("1");
  await expect(page.getByLabel("Location")).toContainText("(Default location)");

  // A specific stock item: the select is enabled once ticked and lists the entry.
  await page.getByLabel("Use a specific stock item").click();
  await page.getByLabel("Stock entry").click();
  await expect(page.getByRole("option", { name: /^Amount: 3; Due on/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByLabel("Use a specific stock item").click();

  const consumed = page.waitForResponse(
    (r) => r.url().includes("/api/stock/products/6/consume") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "OK" }).click();
  expect((await consumed).status()).toBe(200);
  await expect(page.getByText("Removed 1 Pack of Spaghetti from stock")).toBeVisible();
  await expect(product).toHaveValue("");
  await expect(product).toBeFocused();

  const undone = page.waitForResponse((r) => /\/api\/stock\/transactions\/.+\/undo/.test(r.url()));
  await page.getByRole("button", { name: "Undo" }).click();
  expect((await undone).ok()).toBe(true);
  await expect(page.getByText("Transaction successfully undone")).toBeVisible();
});

test("marks a product as opened", async ({ page }) => {
  await page.goto("./consume?product=7");
  await expect(page.getByTestId("product-card")).toContainText("Penne");
  await expect(page.locator("#display_amount")).toHaveValue("1");
  const open = page.getByRole("button", { name: "Mark as opened" });
  await expect(open).toBeEnabled();
  const opened = page.waitForResponse(
    (r) => r.url().includes("/api/stock/products/7/open") && r.request().method() === "POST",
  );
  await open.click();
  expect((await opened).status()).toBe(200);
  await expect(page.getByText("Marked 1 Pack of Penne as opened")).toBeVisible();
});
