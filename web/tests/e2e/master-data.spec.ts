// Owner WP: P5-04
// Smoke tests of the master data pages (one per page, primary action): locations, stores,
// product groups, quantity units, QU conversion form, resolved conversions, plural testing.
import { expect, test, type Page } from "@playwright/test";

// Aliased: these are Playwright helpers, not React hooks (react-hooks/rules-of-hooks).
import { useFixture as resetToFixture, useLogin as loginAs } from "../helpers/playwright";

resetToFixture(test, "edge");
// Pages need a session; the login page is P5-01. With GROCY_DISABLE_AUTH the default user is used.
if (!process.env.GROCY_DISABLE_AUTH) loginAs(test);
test.describe.configure({ mode: "serial" });

async function addViaDialog(page: Page, listPath: string, dialogTitle: string, name: string) {
  await page.goto(`.${listPath}`);
  await page.getByRole("button", { name: "Add" }).first().click();
  const dialog = page.getByRole("dialog", { name: dialogTitle });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Name")).toBeFocused();
  await dialog.getByLabel("Name").fill(name);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("cell", { name, exact: true })).toBeVisible();
}

test("/locations lists active locations and adds one in a dialog", async ({ page }) => {
  await page.goto("./locations");
  await expect(page.getByRole("heading", { name: "Locations" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Fridge", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Old shed" })).toHaveCount(0);
  await page.getByLabel("Show disabled").click();
  await expect(page).toHaveURL(/include_disabled/);
  await expect(page.getByRole("cell", { name: "Old shed" })).toBeVisible();
  await addViaDialog(page, "/locations", "Create location", "E2E cupboard");
});

test("/location/{id} edits a location and returns to the list", async ({ page }) => {
  await page.goto("./location/5");
  await expect(page.getByRole("heading", { name: "Edit location" })).toBeVisible();
  await page.getByLabel("Description").fill("Under the house");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/locations$/);
  await expect(page.getByRole("cell", { name: "Under the house" })).toBeVisible();
});

test("/location/new creates a freezer location", async ({ page }) => {
  await page.goto("./location/new");
  await expect(page.getByRole("heading", { name: "Create location" })).toBeVisible();
  await expect(page.getByLabel("Active")).toBeChecked();
  await page.getByLabel("Name").fill("E2E chest freezer");
  await page.getByLabel("Is freezer").check();
  await page.getByLabel("Name").press("Enter");
  await expect(page).toHaveURL(/\/locations$/);
  await expect(page.getByRole("cell", { name: "E2E chest freezer" })).toBeVisible();
});

test("/shoppinglocations and /shoppinglocation/new add a store", async ({ page }) => {
  await addViaDialog(page, "/shoppinglocations", "Create store", "E2E market");
  await page.goto("./shoppinglocation/new");
  await expect(page.getByRole("heading", { name: "Create store" })).toBeVisible();
});

test("/productgroups shows product counts and deletes a group", async ({ page }) => {
  await page.goto("./productgroups");
  await expect(page.getByRole("heading", { name: "Product groups" })).toBeVisible();
  const dairy = page.getByRole("row").filter({ hasText: "Dairy" });
  await expect(dairy).toContainText("6");
  await addViaDialog(page, "/productgroups", "Create product group", "E2E snacks");
  const row = page.getByRole("row").filter({ hasText: "E2E snacks" });
  await row.getByRole("button", { name: "Delete this item" }).click();
  await expect(
    page.getByRole("alertdialog", {
      name: 'Are you sure you want to delete product group "E2E snacks"?',
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(page.getByRole("cell", { name: "E2E snacks" })).toHaveCount(0);
});

test("/productgroup/{id} edits a group", async ({ page }) => {
  await page.goto("./productgroup/4");
  await expect(page.getByRole("heading", { name: "Edit product group" })).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Drinks");
  await page.getByLabel("Description").fill("Beverages");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/productgroups$/);
  await expect(page.getByRole("cell", { name: "Beverages" })).toBeVisible();
});

test("/quantityunits → /quantityunit/new creates a unit and adds a conversion", async ({
  page,
}) => {
  await page.goto("./quantityunits");
  await expect(page.getByRole("heading", { name: "Quantity units" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Tablespoon" })).toBeVisible();
  await page.getByRole("link", { name: "Add" }).first().click();
  await expect(page).toHaveURL(/\/quantityunit\/new$/);
  await expect(page.getByText("Save & continue to add conversions")).toBeVisible();
  await page.getByLabel("Name in singular form").fill("Jar");
  await page.getByLabel("Name in plural form").fill("Jars");
  await page.getByRole("button", { name: "Save & continue", exact: true }).click();
  await expect(page).toHaveURL(/\/quantityunit\/\d+$/);
  await expect(page.getByRole("heading", { name: "Edit quantity unit" })).toBeVisible();
  await expect(page.getByTestId("qu-conversion-headline")).toHaveText("1 Jar is the same as...");

  await page.getByRole("button", { name: "Add", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Create QU conversion" });
  await expect(dialog).toContainText("Default for QU Jar");
  await dialog.getByRole("combobox", { name: "Quantity unit to" }).click();
  await page.getByRole("option", { name: "Gram", exact: true }).click();
  await dialog.getByLabel("Factor").fill("250");
  await expect(dialog.getByTestId("qu-conversion-info")).toHaveText(
    "This means 1 Jar is the same as 250 Grams",
  );
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("cell", { name: "Gram", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Save & return to quantity units" }).click();
  await expect(page).toHaveURL(/\/quantityunits$/);
  await expect(page.getByRole("cell", { name: "Jar", exact: true })).toBeVisible();
});

test("/quantityunitconversion/new rejects equal units", async ({ page }) => {
  await page.goto("./quantityunitconversion/new?qu-unit=12");
  await expect(page.getByRole("heading", { name: "Create QU conversion" })).toBeVisible();
  await page.getByRole("combobox", { name: "Quantity unit to" }).click();
  await page.getByRole("option", { name: "Cup", exact: true }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("This cannot be equal to Cup")).toBeVisible();
});

test("/quantityunitconversionsresolved lists a product's conversions", async ({ page }) => {
  await page.goto("./quantityunitconversionsresolved?product=10");
  await expect(page.getByRole("heading", { name: "QU conversions resolved" })).toBeVisible();
  await expect(page.getByRole("table")).toContainText("This means 1");
  await page.goto("./quantityunitconversionsresolved");
  await expect(page.getByText("No data available in table")).toBeVisible();
});

test("/quantityunitpluraltesting shows the plural form", async ({ page }) => {
  await page.goto("./quantityunitpluraltesting?qu=12");
  await expect(
    page.getByRole("heading", { name: "Quantity unit plural form testing" }),
  ).toBeVisible();
  await expect(page.getByLabel("Amount")).toBeFocused();
  await page.getByLabel("Amount").fill("2");
  await expect(page.getByTestId("plural-result")).not.toHaveText("");
});
