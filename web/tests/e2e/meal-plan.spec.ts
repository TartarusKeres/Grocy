// Owner WP: P5-15
// Smoke tests of the meal plan pages (primary action per page): /mealplan (week grid, add / done /
// delete entries, copy a day), /mealplansections (add a section in a dialog) and
// /mealplansection/{id} (edit a section). The server clock is the fixture instant 2026-01-15.
import { expect, test } from "@playwright/test";

// Aliased: these are Playwright helpers, not React hooks (react-hooks/rules-of-hooks).
import { useFixture as resetToFixture, useLogin as loginAs } from "../helpers/playwright";

resetToFixture(test, "edge");
if (!process.env.GROCY_DISABLE_AUTH) loginAs(test);
test.describe.configure({ mode: "serial" });

test("/mealplan shows the week with sections and entries", async ({ page }) => {
  await page.goto("./mealplan");
  await expect(page.getByRole("heading", { name: "Meal plan", level: 1 })).toBeVisible();
  await expect(page.getByTestId("meal-plan-range")).toHaveText("Jan 11 – 17, 2026");
  await expect(page.getByRole("rowheader", { name: /Breakfast/ })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: /Dinner/ })).toBeVisible();
  // Cells are described (not named) by their section and day headers (FIX-008 A2).
  const breakfast15 = page
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: /Breakfast/ }) })
    .locator('[role="gridcell"][data-date="2026-01-15"]');
  await expect(breakfast15.getByRole("article", { name: "Eggs on toast" })).toBeVisible();
  await expect(breakfast15.getByText("1 serving")).toBeVisible();
  // Entry 1 (Pizza on the 14th) is done: struck through, with the undone button.
  const pizza = page.getByRole("article", { name: "Pizza" });
  await expect(pizza).toHaveAttribute("data-done", "true");
  await expect(pizza.getByRole("button", { name: "Mark this item as undone" })).toBeVisible();
  await expect(page.getByTestId("meal-plan-week")).toContainText("Week costs:");

  // Week navigation writes `start` to the URL.
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/start=2026-01-18/);
  await expect(page.getByTestId("meal-plan-range")).toHaveText("Jan 18 – 24, 2026");
  await expect(page.getByRole("article", { name: "Lasagne" })).toBeVisible();
});

test("/mealplan adds a note, marks it done and deletes it", async ({ page }) => {
  await page.goto("./mealplan?start=2026-01-15");
  await page.getByRole("button", { name: "More actions for 2026-01-13" }).click();
  await page.getByRole("menuitem", { name: "Add note" }).click();
  const dialog = page.getByRole("dialog", { name: /Add meal plan entry/ });
  await expect(dialog.getByRole("textbox", { name: "Note" })).toBeFocused();
  await dialog.getByRole("textbox", { name: "Note" }).fill("E2E leftovers");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();

  const note = page.getByRole("article", { name: "E2E leftovers" });
  await expect(note).toBeVisible();
  await note.getByRole("button", { name: "Mark this item as done" }).click();
  await expect(note).toHaveAttribute("data-done", "true");
  await note.getByRole("button", { name: "Delete this item" }).click();
  await expect(note).toHaveCount(0);
});

test("/mealplan adds a recipe with its base servings", async ({ page }) => {
  await page.goto("./mealplan?start=2026-01-15");
  await page.getByRole("button", { name: "Add recipe on 2026-01-17" }).click();
  const dialog = page.getByRole("dialog", { name: /Add meal plan entry/ });
  await expect(dialog.getByRole("combobox", { name: /Recipe/ })).toBeFocused();
  await dialog.getByRole("combobox", { name: /Recipe/ }).fill("Bolognese");
  await page.getByRole("option", { name: "Bolognese sauce" }).click();
  await expect(dialog.getByLabel("Servings")).toHaveValue("4");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  // The unnamed default section (id -1).
  const cell = page.locator('[data-section-id="-1"] [role="gridcell"][data-date="2026-01-17"]');
  await expect(cell.getByRole("article", { name: "Bolognese sauce" })).toBeVisible();
  await expect(cell.getByText("4 servings")).toBeVisible();
});

test("/mealplansections adds a section in a dialog", async ({ page }) => {
  await page.goto("./mealplansections");
  await expect(page.getByRole("heading", { name: "Meal plan sections" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Breakfast", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Create meal plan section" });
  await expect(dialog.getByLabel("Name")).toBeFocused();
  await dialog.getByLabel("Name").fill("E2E Lunch");
  await dialog.getByLabel("Sort number").fill("2");
  await dialog.getByLabel("Time").fill("12:30");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("cell", { name: "E2E Lunch", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "12:30" })).toBeVisible();
});

test("/mealplansection/{id} edits a section and returns to the list", async ({ page }) => {
  await page.goto("./mealplansection/2");
  await expect(page.getByRole("heading", { name: "Edit meal plan section" })).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Dinner");
  await page.getByLabel("Name").fill("Supper");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/mealplansections$/);
  await expect(page.getByRole("cell", { name: "Supper", exact: true })).toBeVisible();
});
