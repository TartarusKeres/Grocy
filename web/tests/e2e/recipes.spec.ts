// Owner WP: P5-13
// Smoke test of the recipes overview: select a recipe, put its missing products on the shopping
// list (primary action), add it to the meal plan.
/* eslint-disable react-hooks/rules-of-hooks -- useFixture/useLogin are Playwright helpers, not React hooks */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

// One worker: useFixture resets the shared database in beforeAll (parallel workers would race).
test.describe.configure({ mode: "serial" });
useFixture(test, "edge");
// Without a login page in this build, run with GROCY_DISABLE_AUTH=1 (user 1).
if (!process.env.GROCY_DISABLE_AUTH) useLogin(test);

test("selects a recipe and puts its missing products on the shopping list", async ({ page }) => {
  await page.goto("./recipes");
  await expect(page.getByRole("heading", { name: "Recipes", level: 1 })).toBeVisible();
  const panel = page.getByTestId("recipe-panel");
  await expect(panel.getByRole("heading", { name: "Bolognese sauce" })).toBeVisible();

  await page.getByRole("link", { name: "Lasagne" }).first().click();
  await expect(page).toHaveURL(/recipe=3/);
  await expect(panel.getByRole("heading", { name: "Lasagne" })).toBeVisible();
  // Included recipes are tabs of the panel.
  await expect(panel.getByRole("tab", { name: "Tomato base" })).toBeVisible();
  await expect(panel.getByTestId("recipe-ingredient").first()).toBeVisible();

  await panel
    .getByRole("button", { name: "Put missing products on shopping list" })
    .first()
    .click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByRole("checkbox")).toHaveCount(1);
  const added = page.waitForResponse((r) =>
    r.url().includes("/api/recipes/3/add-not-fulfilled-products-to-shoppinglist"),
  );
  await dialog.getByRole("button", { name: "Yes" }).click();
  expect((await added).status()).toBe(204);

  const results = await new AxeBuilder({ page }).include("main").analyze();
  expect(results.violations.filter((v) => v.impact === "critical")).toEqual([]);
});

test("filters by status and adds a recipe to the meal plan", async ({ page }) => {
  await page.goto("./recipes?status=Xenoughinstock");
  await expect(page.getByRole("heading", { name: "Recipes", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Clear filter" }).click();
  await expect(page).not.toHaveURL(/status=/);

  await page.getByRole("tab", { name: "Gallery" }).click();
  const card = page.getByRole("list", { name: "Recipes gallery" }).getByRole("listitem").first();
  await card.getByRole("button", { name: "Add to meal plan" }).click();
  await expect(page.getByRole("dialog", { name: "Add meal plan entry" })).toBeVisible();
  const saved = page.waitForResponse(
    (r) => r.url().includes("/api/objects/meal_plan") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Save" }).click();
  expect((await saved).status()).toBe(200);
  await expect(page.getByText("Successfully added the recipe to the meal plan")).toBeVisible();
});
