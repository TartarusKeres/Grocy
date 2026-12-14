// Owner WP: P8-02b
// Cross-page journeys of the upgrade releases on a fresh `edge` database, logged in for real. One
// file, serial: each journey builds on the database state the previous one left.
//   mp e2e tests/e2e/journeys/upgrades/upgrade-journeys.spec.ts
// The camera is Chromium's fake capture device showing the EAN-13 4006381333931 (P4-10's fixture
// video), a barcode no edge product has. The external barcode lookup is mocked in the browser: the
// server's plugin (OpenFoodFacts by default) would need the network.
import path from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test, type Page } from "@playwright/test";

import { useFixture, useLogin } from "../../../helpers/playwright";

const CAMERA_FILE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../fixtures/camera-ean13-4006381333931.mjpeg",
);
const CAMERA_BARCODE = "4006381333931";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;

test.describe.configure({ mode: "serial", timeout: 120_000 });
test.use({
  launchOptions: {
    ...(executablePath ? { executablePath } : {}),
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-video-capture=${CAMERA_FILE}`,
    ],
  },
});
useFixture(test, "edge");
useLogin(test);

/** The stock overview row of a product (exact name in the product column). */
function overviewRow(page: Page, product: string) {
  return page
    .getByRole("table", { name: "Stock overview" })
    .getByRole("row")
    .filter({ has: page.getByText(product, { exact: true }) });
}

/** Creates a recipe on /recipe/new and answers its id (the edit form is open afterwards). */
async function createRecipe(page: Page, name: string): Promise<number> {
  await page.goto("./recipe/new");
  await expect(page.getByRole("heading", { name: "Create recipe" })).toBeVisible();
  // Focused after hydration (GrocyForm initialFocus): typing before it would be reset.
  await expect(page.getByLabel("Name")).toBeFocused();
  await page.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Save & continue" }).click();
  await expect(page).toHaveURL(/\/recipe\/\d+$/);
  await expect(page.getByRole("heading", { name: "Edit recipe" })).toBeVisible();
  return Number(new URL(page.url()).pathname.split("/").pop());
}

/** Adds an ingredient in the product's stock unit through the ingredient form. */
async function addIngredient(page: Page, recipeId: number, product: string, amount: string) {
  await page.goto(`./recipe/${recipeId}`);
  await expect(page.getByLabel("Name")).toBeFocused();
  await page.locator("#recipe-pos-add-button").click();
  await expect(page).toHaveURL(new RegExp(`/recipe/${recipeId}/pos/new$`));
  const picker = page.locator("#product_id");
  await expect(picker).toBeFocused();
  await picker.fill(product);
  await picker.press("Enter");
  await expect(page.locator("#display_amount")).toBeFocused();
  await page.locator("#display_amount").fill(amount);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(new RegExp(`/recipe/${recipeId}$`));
  await expect(page.locator("[data-section=ingredients]").getByText(product)).toBeVisible();
}

test("recipe with a nested recipe → meal plan → consume all ingredients", async ({ page }) => {
  // Edge stock: Tomatoes 3 Pieces, Eggs 12 Pieces.
  await page.goto("./stockoverview");
  await expect(overviewRow(page, "Tomatoes")).toContainText("3 Pieces");
  await expect(overviewRow(page, "Eggs")).toContainText("12 Pieces");

  // 1. "E2E Salsa" (2 Tomatoes) is included once in "E2E Shakshuka" (2 Eggs).
  const salsa = await createRecipe(page, "E2E Salsa");
  await addIngredient(page, salsa, "Tomatoes", "2");
  const shakshuka = await createRecipe(page, "E2E Shakshuka");
  await addIngredient(page, shakshuka, "Eggs", "2");
  await page.goto(`./recipe/${shakshuka}`);
  await expect(page.getByLabel("Name")).toBeFocused();
  await page.locator("#recipe-include-add-button").click();
  const include = page.getByRole("dialog", { name: "Add included recipe" });
  await include.locator("#includes_recipe_id").fill("E2E Salsa");
  await include.locator("#includes_recipe_id").press("Enter");
  await include.locator("#includes_servings").fill("1");
  await include.getByRole("button", { name: "Save" }).click();
  await expect(include).toBeHidden();
  await expect(
    page.locator("[data-section=included-recipes]").getByText("E2E Salsa"),
  ).toBeVisible();

  // 2. The recipes overview resolves the nesting: the included recipe is a tab of the panel.
  await page.goto(`./recipes?recipe=${shakshuka}`);
  const panel = page.getByTestId("recipe-panel");
  await expect(panel.getByRole("heading", { name: "E2E Shakshuka" })).toBeVisible();
  await expect(panel.getByRole("tab", { name: "E2E Salsa" })).toBeVisible();

  // 3. Plan it for today (the fixture instant, 2026-01-15) with its base servings.
  await page.goto("./mealplan?start=2026-01-15");
  await page.getByRole("button", { name: "Add recipe on 2026-01-15" }).click();
  const add = page.getByRole("dialog", { name: /Add meal plan entry/ });
  const recipePicker = add.getByRole("combobox", { name: /Recipe/ });
  await expect(recipePicker).toBeFocused();
  await recipePicker.fill("E2E Shak");
  await page.getByRole("option", { name: "E2E Shakshuka" }).click();
  await expect(add.getByLabel("Servings")).toHaveValue("1");
  await add.getByRole("button", { name: "Save" }).click();
  await expect(add).toBeHidden();
  const entry = page
    .locator('[data-section-id="-1"] [role="gridcell"][data-date="2026-01-15"]')
    .getByRole("article", { name: "E2E Shakshuka" });
  await expect(entry).toBeVisible();
  await expect(entry.getByText("Enough in stock")).toBeVisible();

  // 4. Consume all ingredients from the meal plan: the entry is done afterwards.
  await entry
    .getByRole("button", { name: "Consume all ingredients needed by this recipe" })
    .click();
  const confirm = page.getByRole("alertdialog");
  await expect(confirm).toContainText('consume all ingredients needed by recipe "E2E Shakshuka"');
  await confirm.getByRole("button", { name: "Yes" }).click();
  await expect(
    page.getByText('Removed all in stock ingredients needed by recipe "E2E Shakshuka" from stock'),
  ).toBeVisible();
  await expect(entry).toHaveAttribute("data-done", "true");

  // 5. The nested recipe's ingredients were consumed too.
  await page.goto("./stockoverview");
  await expect(overviewRow(page, "Tomatoes")).toContainText("1 Piece");
  await expect(overviewRow(page, "Eggs")).toContainText("10 Pieces");
});

test("chore with product consumption", async ({ page }) => {
  // Edge stock: Yogurt 3 Pieces.
  await page.goto("./stockoverview");
  await expect(overviewRow(page, "Yogurt")).toContainText("3 Pieces");

  // 1. A manually scheduled chore that consumes 1 Yogurt on every execution.
  await page.goto("./chore/new");
  await expect(page.getByRole("heading", { level: 1, name: "Create chore" })).toBeVisible();
  await expect(page.getByLabel("Name", { exact: true })).toBeFocused();
  await page.getByLabel("Name", { exact: true }).fill("E2E Feed the sourdough");
  await page.getByLabel("Assignment type").click();
  await page.getByRole("option", { name: "No assignment" }).click();
  await page.getByLabel("Consume product on chore execution").check();
  const picker = page.locator("#product_id");
  await expect(picker).toBeEnabled();
  await picker.fill("Yogurt");
  await picker.press("Enter");
  await expect(page.locator("#product_amount")).toBeEnabled();
  await page.locator("#product_amount").fill("1");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/chores$/);
  await expect(page.locator("tbody tr").filter({ hasText: "E2E Feed the sourdough" })).toHaveCount(
    1,
  );

  // 2. Track it on the chore tracking page.
  await page.goto("./choretracking");
  const chore = page.getByRole("combobox", { name: /Chore/ });
  await expect(chore).toBeFocused();
  await chore.fill("E2E Feed");
  await page.getByRole("option", { name: "E2E Feed the sourdough" }).click();
  await expect(page.getByTestId("chore-card-name")).toHaveText("E2E Feed the sourdough");
  await page.getByRole("button", { name: "OK" }).click();
  await expect(
    page.getByText(/Tracked execution of chore E2E Feed the sourdough on/),
  ).toBeVisible();

  // 3. The execution consumed the product.
  await page.goto("./stockoverview");
  await expect(overviewRow(page, "Yogurt")).toContainText("2 Pieces");
  await page.goto("./choresjournal?months=9999");
  await expect(page.locator("tbody tr").filter({ hasText: "E2E Feed the sourdough" })).toHaveCount(
    1,
  );
});

test("camera scan → external barcode lookup (mocked) → product picture upload → purchase", async ({
  page,
}) => {
  const LOOKED_UP = "E2E Oat drink";
  // 2x1 px red PNG
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAD0lEQVQImWP4z8Dwn4EBAAj+Af/KOtJRAAAAAElFTkSuQmCC",
    "base64",
  );

  // The mocked plugin: like `stock/barcodes/external-lookup/<barcode>?add=true` with a plugin that
  // finds the product, it creates the product (Pantry, Piece) with the barcode and answers it.
  const lookups: string[] = [];
  await page.route("**/api/stock/barcodes/external-lookup/**", async (route) => {
    const url = new URL(route.request().url());
    lookups.push(`${decodeURIComponent(url.pathname.split("/").pop() ?? "")}?${url.search}`);
    const created = await page.request.post("./api/objects/products", {
      data: { name: LOOKED_UP, location_id: 4, qu_id_purchase: 2, qu_id_stock: 2 },
    });
    expect(created.status()).toBe(200);
    const { created_object_id: id } = (await created.json()) as { created_object_id: number };
    const barcode = await page.request.post("./api/objects/product_barcodes", {
      data: { product_id: id, barcode: CAMERA_BARCODE },
    });
    expect(barcode.status()).toBe(200);
    await route.fulfill({ json: { id, name: LOOKED_UP, location_id: 4 } });
  });

  // 1. Scan the unknown barcode with the camera on the purchase page.
  await page.goto("./purchase");
  await expect(page.locator("#product_id")).toBeFocused();
  await page.getByRole("button", { name: "Scan a barcode with the camera" }).click();
  // The scanner dialog closes itself once the code is decoded.
  const workflows = page.getByRole("dialog", { name: "Create or assign product" });
  await expect(workflows).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("dialog", { name: "Scan a barcode" })).toBeHidden();

  // 2. "External barcode lookup" creates the product and opens its form in the lookup flow.
  await workflows.getByRole("button", { name: /External barcode lookup/ }).click();
  await expect(page).toHaveURL(
    /\/product\/\d+\?flow=InplaceNewProductByExternalBarcodeLookupPlugin/,
  );
  expect(lookups).toEqual([`${CAMERA_BARCODE}??add=true`]);
  await expect(page.getByRole("heading", { name: "Edit product" })).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue(LOOKED_UP);
  await expect(page.getByText(CAMERA_BARCODE)).toBeVisible();

  // 3. Upload a picture and save: back to the purchase page with the product selected.
  await page.locator("input[type=file]").setInputFiles({
    name: "Oat drink.png",
    mimeType: "image/png",
    buffer: png,
  });
  const uploaded = page.waitForResponse(
    (r) => r.url().includes("/api/files/productpictures/") && r.request().method() === "PUT",
  );
  await page.getByRole("button", { name: "Save & continue" }).click();
  expect((await uploaded).status()).toBe(204);
  await expect(page).toHaveURL(/\/purchase/);
  await expect(page.locator("#product_id")).toHaveValue(LOOKED_UP);
  const card = page.getByTestId("product-card");
  await expect(card).toContainText(LOOKED_UP);

  // 4. The product card shows the uploaded picture.
  const picture = card.getByRole("img", { name: `Picture of ${LOOKED_UP}` });
  await picture.scrollIntoViewIfNeeded(); // loading="lazy"
  await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(2);

  // 5. Purchase 2 of it; the barcode now resolves to the product.
  // Defaults applied: the barcode has no amount, so the user default purchase amount (0).
  await expect(page.locator("#display_amount")).toHaveValue("0");
  await page.locator("#display_amount").fill("2");
  await expect(async () => {
    await page.getByLabel("Never overdue").check({ timeout: 1000 });
  }).toPass();
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page.getByText(`Added 2 Pieces of ${LOOKED_UP} to stock`)).toBeVisible();

  await page.goto("./consume");
  const input = page.locator("#product_id");
  await expect(input).toBeFocused();
  await input.fill(CAMERA_BARCODE);
  await input.press("Tab");
  await expect(page.getByTestId("product-card")).toContainText(LOOKED_UP);
  await expect(page.getByTestId("product-card")).toContainText("2 Pieces");
});
