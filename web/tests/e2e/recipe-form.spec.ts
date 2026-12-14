// Owner WP: P5-14
// Smoke tests of the recipe pages (primary action each): create a recipe, add an ingredient and an
// included recipe, edit an ingredient, and the recipes settings.
import { expect, test } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

// One worker: useFixture resets the shared database in beforeAll (parallel workers would race).
test.describe.configure({ mode: "serial" });
useFixture(test, "edge");
// With GROCY_DISABLE_AUTH=1 (user 1) there is no login to do.
if (!process.env.GROCY_DISABLE_AUTH) useLogin(test);

test("/recipe/new creates a recipe and continues to its edit form", async ({ page }) => {
  await page.goto("./recipe/new");
  await expect(page.getByRole("heading", { name: "Create recipe" })).toBeVisible();
  // Focused after hydration (GrocyForm initialFocus).
  await expect(page.getByLabel("Name")).toBeFocused();
  await expect(
    page.getByText("Save & continue to add ingredients and included recipes"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save & continue" }).click();
  await expect(page.getByText("A name is required").first()).toBeVisible();
  await page.getByLabel("Name").fill("E2E soup");
  await page.getByRole("button", { name: "Save & continue" }).click();
  await expect(page).toHaveURL(/\/recipe\/\d+$/);
  await expect(page.getByRole("heading", { name: "Edit recipe" })).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("E2E soup");
  await expect(page.getByRole("heading", { name: "Ingredients list" })).toBeVisible();
  await expect(page.getByText("No picture available")).toBeVisible();
});

test("/recipe/{id} adds an ingredient through the ingredient form", async ({ page }) => {
  await page.goto("./recipe/4");
  await expect(page.getByLabel("Name")).toHaveValue("Pizza");
  await expect(page.getByLabel("Name")).toBeFocused();
  await page.locator("#recipe-pos-add-button").click();
  await expect(page).toHaveURL(/\/recipe\/4\/pos\/new$/);
  await expect(page.getByRole("heading", { name: "Add recipe ingredient" })).toBeVisible();
  const picker = page.locator("#product_id");
  await expect(picker).toBeFocused();
  await picker.fill("Tomatoes");
  await picker.press("Enter");
  await expect(page.locator("#display_amount")).toBeFocused();
  await page.locator("#display_amount").fill("3");
  await page.getByLabel("Group").fill("Topping");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/recipe\/4$/);
  const table = page.locator("[data-section=ingredients]");
  await expect(table.getByText("Tomatoes")).toBeVisible();
  await expect(table.getByText("3 Pieces")).toBeVisible();
  await expect(table.getByText("Topping")).toBeVisible();
});

test("/recipe/{id}/pos/{posId} edits an ingredient in its unit", async ({ page }) => {
  await page.goto("./recipe/1/pos/2");
  await expect(page.getByRole("heading", { name: "Edit recipe ingredient" })).toBeVisible();
  await expect(page.locator("#display_amount")).toBeFocused();
  await expect(page.getByText("Tomato base")).toBeVisible();
  await expect(page.locator("#product_id")).toHaveValue("Salt");
  await expect(page.getByLabel("Variable amount")).toHaveValue("a pinch");
  // Salt disables stock fulfillment checking for recipes: the box starts checked.
  await expect(
    page.getByLabel("Disable stock fulfillment checking for this ingredient"),
  ).toBeChecked();
  await page.getByLabel("Variable amount").fill("");
  await page.locator("#display_amount").fill("7");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/recipe\/1$/);
  await expect(page.locator("[data-section=ingredients]").getByText("7 Grams")).toBeVisible();
});

test("/recipe/{id} includes a recipe through the dialog", async ({ page }) => {
  await page.goto("./recipe/5");
  await expect(page.getByLabel("Name")).toHaveValue("Eggs on toast");
  await expect(page.getByLabel("Name")).toBeFocused();
  await page.locator("#recipe-include-add-button").click();
  const dialog = page.getByRole("dialog", { name: "Add included recipe" });
  await expect(dialog).toBeVisible();
  const picker = dialog.locator("#includes_recipe_id");
  await picker.fill("Tomato base");
  await picker.press("Enter");
  await dialog.locator("#includes_servings").fill("3");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  const table = page.locator("[data-section=included-recipes]");
  await expect(table.getByText("Tomato base")).toBeVisible();
  await expect(table.getByRole("cell", { name: "3", exact: true })).toBeVisible();
});

test("/recipessettings saves a setting", async ({ page }) => {
  await page.goto("./recipessettings");
  await expect(page.getByRole("heading", { name: "Recipes settings" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Group ingredients by their product group").click();
  await expect(page.getByText("Saved")).toBeVisible();
  await expect(page.getByRole("link", { name: "OK" })).toHaveAttribute("href", "/recipes");
});
