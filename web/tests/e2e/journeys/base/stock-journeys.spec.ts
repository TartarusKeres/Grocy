// Owner WP: P8-02a
// Cross-page journeys of the base version (stock domain) on a fresh `edge` database, logged in for
// real. One file, serial: each journey builds on the database state the previous one left.
//   mp e2e tests/e2e/journeys/base/stock-journeys.spec.ts
import { expect, test, type Page } from "@playwright/test";

import { useFixture, useLogin } from "../../../helpers/playwright";

test.describe.configure({ mode: "serial", timeout: 120_000 });
useFixture(test, "edge");
useLogin(test);

const PRODUCT = "E2E Kiwi";
const BARCODE = "E2E-KIWI-0001";

/** Picks a product in a booking form's product picker (name or barcode) and leaves it. */
async function pickProduct(page: Page, text: string) {
  const input = page.locator("#product_id");
  await expect(input).toBeFocused();
  await input.fill(text);
  await input.press("Tab");
  await expect(page.getByTestId("product-card")).toContainText(PRODUCT);
}

/** The stock overview row of the journey product. */
function overviewRow(page: Page) {
  return page.getByRole("table", { name: "Stock overview" }).getByRole("row").filter({
    hasText: PRODUCT,
  });
}

test("create product with barcode → purchase by barcode → consume → below min. stock → shopping list → purchase from list", async ({
  page,
}) => {
  // 1. Create the product (min. stock 2, stock unit Piece, Fridge) and give it a barcode.
  await page.goto("./product/new");
  await expect(page.getByRole("heading", { name: "Create product" })).toBeVisible();
  await page.getByLabel("Name").fill(PRODUCT);
  await page.getByLabel("Default location").click();
  await page.getByRole("option", { name: "Fridge", exact: true }).click();
  await page.getByLabel("Quantity unit stock").click();
  await page.getByRole("option", { name: "Piece", exact: true }).click();
  await page.getByLabel("Minimum stock amount").fill("2");
  await page.getByRole("button", { name: "Save & continue" }).click();
  await expect(page).toHaveURL(/\/product\/\d+$/);
  await expect(page.getByRole("heading", { name: "Edit product" })).toBeVisible();
  const productId = Number(new URL(page.url()).pathname.split("/").pop());

  await page.locator("[data-section=barcodes]").getByRole("link", { name: "Add" }).click();
  await expect(page).toHaveURL(new RegExp(`/productbarcodes/new\\?product=${productId}`));
  await page.locator("#barcode").fill(BARCODE);
  // The amount is required here (legacy numberpicker), the unit is not.
  await page.getByRole("spinbutton", { name: "Amount" }).fill("1");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(new RegExp(`/product/${productId}`));
  await expect(page.getByText(BARCODE)).toBeVisible();

  // 2. Purchase 3 pieces by scanning the barcode.
  await page.goto("./purchase");
  await pickProduct(page, BARCODE);
  // The barcode's amount (1) is prefilled once the product details arrived.
  await expect(page.locator("#display_amount")).toHaveValue("1");
  await page.locator("#display_amount").fill("3");
  // The product has no default due days: a due date is required.
  await page.getByLabel("Never overdue").check();
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page.getByText(`Added 3 Pieces of ${PRODUCT} to stock`)).toBeVisible();

  // 3. Consume 2: 1 piece is left, below the min. stock amount of 2.
  await page.goto("./consume");
  await pickProduct(page, PRODUCT);
  await expect(page.locator("#display_amount")).toHaveValue("1"); // defaults applied
  await page.locator("#display_amount").fill("2");
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page.getByText(`Removed 2 Pieces of ${PRODUCT} from stock`)).toBeVisible();

  // 4. The stock overview lists it as below min. stock.
  await page.goto("./stockoverview");
  await expect(overviewRow(page)).toContainText("1 Piece");
  await page.getByRole("button", { name: /below defined min\. stock amount/ }).click();
  await expect(overviewRow(page)).toHaveCount(1);

  // 5. "Add products that are below defined min. stock amount" puts the missing piece on list 2.
  await page.goto("./shoppinglist?list=2");
  await expect(page.getByRole("heading", { name: "Shopping list" })).toBeVisible();
  await page.getByRole("button", { name: "Stock actions" }).click();
  await page
    .getByRole("menuitem", { name: "Add products that are below defined min. stock amount" })
    .click();
  const listRow = page.getByRole("row").filter({ hasText: PRODUCT });
  await expect(listRow).toHaveCount(1);
  await expect(listRow).toContainText("1 Piece");

  // 6. "Add this item to stock" → purchase page (shopping list flow) → back to the list.
  await listRow.getByRole("button", { name: "Add this item to stock" }).click();
  const dialog = page.getByRole("dialog", { name: "Add this item to stock" });
  await dialog.getByRole("link", { name: "Purchase" }).click();
  await expect(page).toHaveURL(/\/purchase\?flow=shoppinglistitemtostock/);
  await expect(page.locator("#product_id")).toHaveValue(PRODUCT);
  await expect(page.locator("#display_amount")).toHaveValue("1");
  await expect(page.getByTestId("product-card")).toContainText(PRODUCT);
  // Retried: the product defaults (due date included) may still be applied after the first check.
  await expect(async () => {
    await page.getByLabel("Never overdue").check({ timeout: 1000 });
  }).toPass();
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page).toHaveURL(/\/shoppinglist\?list=2$/);
  await expect(page.getByText(`Added 1 Piece of ${PRODUCT} to stock`)).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: PRODUCT })).toHaveCount(0);

  await page.goto("./stockoverview");
  await expect(overviewRow(page)).toContainText("2 Pieces");
});

test("transfer and inventory", async ({ page }) => {
  // Transfer 1 of the 2 pieces from the Fridge to the Pantry.
  await page.goto("./transfer");
  await pickProduct(page, PRODUCT);
  await expect(page.locator("#location_id_from")).toHaveText("Fridge (Default location)");
  await expect(page.locator("#display_amount")).toHaveValue("1"); // defaults applied
  await page.getByLabel("To location").click();
  await page.getByRole("option", { name: "Pantry", exact: true }).click();
  await page.getByRole("button", { name: "OK" }).click();
  await expect(
    page.getByText(
      new RegExp(`Transfered 1 Piece of ${PRODUCT} from Fridge \\(Default location\\) to Pantry`),
    ),
  ).toBeVisible();

  await page.goto("./stockentries?product=" + (await productIdByName(page)));
  const entries = page.getByRole("table", { name: "Stock entries" });
  await expect(entries.getByRole("row").filter({ hasText: "Pantry" })).toHaveCount(1);
  await expect(entries.getByRole("row").filter({ hasText: "Fridge" })).toHaveCount(1);

  // Inventory: the stock amount is 2, set it to 5.
  await page.goto("./inventory");
  await pickProduct(page, PRODUCT);
  const amount = page.locator("#display_amount");
  await expect(amount).toHaveValue("2");
  await amount.fill("5");
  await expect(page.locator("#inventory-change-info")).toContainText("will be added to stock");
  await page.getByLabel("Never overdue").check();
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page.getByText(new RegExp(`Stock amount of ${PRODUCT} is now 5 `))).toBeVisible();

  await page.goto("./stockoverview");
  await expect(overviewRow(page)).toContainText("5 Pieces");
});

test("undo a booking from the stock journal", async ({ page }) => {
  // Consume 1 of the 5 pieces, then undo that booking in the journal. (Not the inventory booking:
  // compaction gave every entry of the product one stock_id, and undoing a positive correction
  // deletes all entries with it: legacy does the same, checked on the oracle.)
  await page.goto("./consume");
  await pickProduct(page, PRODUCT);
  await expect(page.locator("#display_amount")).toHaveValue("1");
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page.getByText(`Removed 1 Piece of ${PRODUCT} from stock`)).toBeVisible();

  const productId = await productIdByName(page);
  await page.goto(`./stockjournal?months=9999&product=${productId}`);
  const table = page.getByRole("table", { name: "Stock journal" });
  const row = table.getByRole("row").filter({ hasText: "Consume" }).filter({ hasText: "1 Piece" });
  await expect(row).toHaveCount(1);
  await row.getByRole("button", { name: "Undo transaction" }).click();
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(page.getByText("Booking successfully undone")).toBeVisible();
  await expect(row).toContainText("Undone on");

  await page.goto("./stockoverview");
  await expect(overviewRow(page)).toContainText("5 Pieces");
});

test.describe("user with restricted permissions", () => {
  // carol (edge): SHOPPINGLIST, STOCK_PURCHASE, STOCK_CONSUME; no transfer or inventory.
  useLogin(test, "carol");

  test("cannot transfer or inventory stock", async ({ page }) => {
    await page.goto("./stockoverview");
    const nav = page.getByRole("navigation").first();
    await expect(nav.getByRole("link", { name: "Purchase" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Transfer" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Inventory" })).toHaveCount(0);

    // The page still opens (legacy), but the API refuses the booking.
    await page.goto("./transfer");
    await pickProduct(page, PRODUCT);
    await expect(page.locator("#display_amount")).toHaveValue("1"); // defaults applied
    await expect(page.locator("#location_id_from")).toContainText("(Default location)");
    // Retried: the product defaults may still reset the locations right after they appear.
    await expect(async () => {
      await page.getByLabel("To location").click();
      await page.getByRole("option", { name: "Cellar", exact: true }).click();
      await expect(page.getByLabel("To location")).toHaveText("Cellar", { timeout: 1000 });
    }).toPass();
    const refused = page.waitForResponse(
      (r) => r.url().includes("/transfer") && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "OK" }).click();
    expect((await refused).status()).toBe(403);

    await page.goto("./stockoverview");
    await expect(overviewRow(page)).toContainText("5 Pieces");
  });
});

/** The id of the journey product (from the products list's edit link). */
async function productIdByName(page: Page): Promise<number> {
  await page.goto(`./products?search=${encodeURIComponent(PRODUCT)}`);
  const href = await page
    .getByRole("row")
    .filter({ hasText: PRODUCT })
    .getByRole("link", { name: /edit/i })
    .first()
    .getAttribute("href");
  const id = Number(href?.match(/\/product\/(\d+)/)?.[1]);
  expect(id).toBeGreaterThan(0);
  return id;
}
