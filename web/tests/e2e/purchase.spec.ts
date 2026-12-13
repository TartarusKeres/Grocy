// Owner WP: P5-08
// Smoke tests of the purchase page: product defaults, booking with the success toast, undo.
//   mp e2e tests/e2e/purchase.spec.ts   (GROCY_DISABLE_AUTH=1 skips the login)
import { expect, test } from "@playwright/test";

// Aliased: these are Playwright helpers, not React hooks (react-hooks/rules-of-hooks).
import { useFixture as resetToFixture, useLogin as loginAs } from "../helpers/playwright";

resetToFixture(test, "edge");
if (!process.env.GROCY_DISABLE_AUTH) loginAs(test);
test.describe.configure({ mode: "serial" });

test("purchase a product, then undo the booking", async ({ page }) => {
  await page.goto("./purchase");
  await expect(page.getByRole("heading", { level: 1, name: "Purchase" })).toBeVisible();
  await expect(page.locator("#scan-mode-button")).toContainText("Scan mode");

  const picker = page.locator("#product_id");
  await expect(picker).toBeFocused();
  await picker.fill("Gouda");
  await picker.press("Enter");

  // Product defaults: amount, due date (default due days), location; the product card fills.
  const amount = page.locator("#display_amount");
  await expect(amount).toBeFocused();
  await expect(page.locator("#best_before_date")).not.toHaveValue("");
  await expect(
    page
      .getByRole("button", { name: "Edit product" })
      .or(page.getByRole("link", { name: "Edit product" }))
      .first(),
  ).toBeVisible();

  await amount.fill("2");
  await page.locator("#price").fill("3");
  await page.getByText("Total price").click();
  await expect(page.getByText(/means .*1\.50 per/)).toBeVisible();

  await page.getByRole("button", { name: "OK" }).click();
  const toast = page.getByText(/Added 2 .* of Gouda to stock/);
  await expect(toast).toBeVisible();
  // Standalone: the form resets and the picker has the focus again.
  await expect(picker).toHaveValue("");
  await expect(picker).toBeFocused();

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Transaction successfully undone")).toBeVisible();
});

test("?product= preselects the product and Never overdue due dates", async ({ page }) => {
  await page.goto("./purchase?product=6");
  await expect(page.locator("#product_id")).toHaveValue("Spaghetti");
  await expect(page.locator("#best_before_date")).toHaveValue("2999-12-31");
  await expect(page.getByLabel("Never overdue")).toBeChecked();
});
