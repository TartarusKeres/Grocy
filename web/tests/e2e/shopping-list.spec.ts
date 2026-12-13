// Owner WP: P5-12
// Smoke tests of the shopping list pages (primary action each): the list, the list form, the
// item form and the settings.
import { expect, test } from "@playwright/test";

// Aliased: these are Playwright helpers, not React hooks (react-hooks/rules-of-hooks).
import { useFixture as resetToFixture, useLogin as loginAs } from "../helpers/playwright";

resetToFixture(test, "demo");
if (!process.env.GROCY_DISABLE_AUTH) loginAs(test);
test.describe.configure({ mode: "serial" });

test("/shoppinglist shows the list and marks an item as done", async ({ page }) => {
  await page.goto("./shoppinglist");
  await expect(page.getByRole("heading", { name: "Shopping list" })).toBeVisible();
  await expect(page.getByText("Some good snacks").first()).toBeVisible();
  await expect(page.getByText("2 products are below defined min. stock amount")).toBeVisible();
  await page.getByRole("button", { name: "Mark this item as done" }).first().click();
  await expect(page.getByRole("button", { name: "Mark this item as undone" })).toHaveCount(1);
  await page.getByRole("combobox", { name: "Status" }).click();
  await page.getByRole("option", { name: "Only done items" }).click();
  await expect(page.getByRole("button", { name: "Mark this item as done" })).toHaveCount(0);
});

test("/shoppinglist adds a note item in a dialog", async ({ page }) => {
  await page.goto("./shoppinglist");
  await page.getByRole("button", { name: "Add item" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Create shopping list item" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Note").fill("E2E paper towels");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("E2E paper towels").first()).toBeVisible();
});

test("/shoppinglistitem/new requires a product or a note, then saves", async ({ page }) => {
  await page.goto("./shoppinglistitem/new?list=1");
  await expect(page.getByRole("heading", { name: "Create shopping list item" })).toBeVisible();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("A product or a note is required").first()).toBeVisible();
  await page.getByLabel("Note").fill("E2E candles");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/shoppinglist\?list=1$/);
  await expect(page.getByText("E2E candles").first()).toBeVisible();
});

test("/shoppinglist/new creates a list and opens it", async ({ page }) => {
  await page.goto("./shoppinglist/new");
  await expect(page.getByRole("heading", { name: "Create shopping list" })).toBeVisible();
  await page.getByLabel("Name").fill("E2E party");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/shoppinglist\?list=\d+$/);
  await expect(page.getByText("The shopping list is empty")).toBeVisible();
});

test("/shoppinglistsettings saves a setting", async ({ page }) => {
  await page.goto("./shoppinglistsettings");
  await expect(page.getByRole("heading", { name: "Shopping list settings" })).toBeVisible();
  const roundUp = page.getByLabel("Round up quantity amounts to the nearest whole number");
  await roundUp.click();
  await expect(page.getByText("Saved")).toBeVisible();
});
