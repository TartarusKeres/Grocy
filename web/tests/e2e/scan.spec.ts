// Owner WP: ADD-001
// The quick scan page /scan: keyboard-only bookings in every mode, Auto, the amount prefix, the
// session log with Undo, the unknown-barcode round trip and the phone layout.
//   mp e2e tests/e2e/scan.spec.ts   (GROCY_DISABLE_AUTH=1 skips the login)
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";
import { smallTargets } from "../helpers/touch-targets";

useFixture(test, "edge");
if (!process.env.GROCY_DISABLE_AUTH) useLogin(test);
test.describe.configure({ mode: "serial" });

// Edge fixture: Milk (1) barcode 4000000000017 (amount 1), Beer (10) 4000000000031 in the Cellar,
// Flour (8) FLOUR-1KG, Gouda (3) by name.
const MILK = "4000000000017";
const BEER = "4000000000031";
const FLOUR = "FLOUR-1KG";
// Beer by the bottle (4000000000031 is the crate).
const BEER_BOTTLE = "4000000000048";

const scanField = (page: Page) => page.locator("#scan-input");
const logRows = (page: Page) => page.getByTestId("scan-log").locator("li");

async function stockAmount(page: Page, productId: number): Promise<number> {
  const res = await page.request.get(`./api/stock/products/${productId}`);
  expect(res.ok()).toBe(true);
  return Number(((await res.json()) as { stock_amount: number }).stock_amount);
}

interface LogEntry {
  product_id: number;
  amount: number;
  price: number | null;
  best_before_date: string | null;
  location_id: number | null;
  transaction_type: string;
  undone: number;
}

async function lastLog(page: Page, productId: number): Promise<LogEntry> {
  const res = await page.request.get(
    `./api/objects/stock_log?query[]=product_id=${productId}&order=id:desc&limit=1`,
  );
  const rows = (await res.json()) as LogEntry[];
  return rows[0]!;
}

async function openScan(page: Page) {
  await page.goto("./scan");
  await expect(scanField(page)).toBeFocused();
  // Wait for hydration: the mode bar is interactive once the stored mode applied.
  await expect(page.getByRole("radio", { name: "Purchase" })).toBeVisible();
}

async function scan(page: Page, code: string) {
  await scanField(page).fill(code);
  await scanField(page).press("Enter");
}

test("Purchase: three products back to back, keyboard only", async ({ page }) => {
  await openScan(page);
  await page.keyboard.press("Alt+1");
  const before = {
    milk: await stockAmount(page, 1),
    beer: await stockAmount(page, 10),
    flour: await stockAmount(page, 8),
  };

  await scan(page, MILK);
  await expect(page.getByTestId("scan-product-name")).toHaveText("Milk");
  await expect(scanField(page)).toBeFocused();
  await scanField(page).press("Enter");
  await expect(logRows(page)).toHaveCount(1);
  await expect(scanField(page)).toBeFocused();
  await expect(page.getByTestId("scan-panel")).toBeHidden();

  await scan(page, BEER);
  await expect(page.getByTestId("scan-product-name")).toHaveText("Beer");
  await scanField(page).press("Enter");
  await expect(logRows(page)).toHaveCount(2);

  // The edge user's default purchase amount is 0: the till prefix gives Flour its amount.
  await scan(page, `1*${FLOUR}`);
  await expect(page.getByTestId("scan-product-name")).toHaveText("Flour");
  await scanField(page).press("Enter");
  await expect(logRows(page)).toHaveCount(3);
  await expect(scanField(page)).toBeFocused();

  const milkAdded = (await stockAmount(page, 1)) - before.milk;
  expect(milkAdded).toBeGreaterThan(0);
  expect(await stockAmount(page, 10)).toBeGreaterThan(before.beer);
  expect(await stockAmount(page, 8)).toBeGreaterThan(before.flour);

  // The stock_log rows carry what /purchase would post: product defaults (location, due date)
  // and the barcode's amount and unit (1 Liter, converted to the stock unit).
  const milk = await lastLog(page, 1);
  expect(milk.transaction_type).toBe("purchase");
  expect(milk.amount).toBe(milkAdded);
  expect(milk.location_id).toBe(2);
  expect(milk.best_before_date).toMatch(/^\d{4}-\d{2}-\d{2}/);
  const flour = await lastLog(page, 8);
  expect(flour.location_id).toBe(4);
  expect(flour.best_before_date).toMatch(/^\d{4}-\d{2}-\d{2}/);

  // The stock amounts show on the stock overview too.
  await page.goto("./stockoverview");
  await expect(page.getByRole("row", { name: /Flour/ }).first()).toBeVisible();
});

test("amount prefix and same-product increment", async ({ page }) => {
  await openScan(page);
  await page.keyboard.press("Alt+1");
  const before = await stockAmount(page, 3);
  await scan(page, "2*Gouda");
  await expect(page.locator("#scan-amount")).toHaveValue("2");
  await scanField(page).press("Enter");
  await expect(logRows(page)).toHaveCount(1);
  expect(await stockAmount(page, 3)).toBe(before + 2);

  await scan(page, MILK);
  await expect(page.locator("#scan-amount")).toHaveValue("1");
  await scan(page, MILK);
  await expect(page.locator("#scan-amount")).toHaveValue("2");
  await expect(scanField(page)).toBeFocused();

  // Esc clears the panel, focus stays in the scan field.
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("scan-panel")).toBeHidden();
  await expect(scanField(page)).toBeFocused();
});

test("Auto on, Consume: five scans book five; Undo of the third restores that one", async ({
  page,
}) => {
  await openScan(page);
  await page.keyboard.press("Alt+2");
  await expect(page.getByRole("radio", { name: "Consume" })).toHaveAttribute(
    "data-state",
    "on",
  );
  await page.keyboard.press("Alt+a");
  await expect(page.locator("#scan-auto")).toBeChecked();
  await expect(scanField(page)).toBeFocused();

  const start = await stockAmount(page, 10);
  for (let i = 1; i <= 5; i++) {
    await scan(page, BEER_BOTTLE);
    await expect(logRows(page)).toHaveCount(i);
    await expect(scanField(page)).toBeFocused();
  }
  const afterFive = await stockAmount(page, 10);
  const each = (start - afterFive) / 5;
  expect(each).toBeGreaterThan(0);

  // Rows are newest first: the third row is the third-newest booking.
  await logRows(page).nth(2).getByRole("button", { name: /^Undo/ }).click();
  await expect(logRows(page).nth(2)).toHaveAttribute("data-undone", "true");
  await expect(page.locator("[data-testid=scan-log] li[data-undone]")).toHaveCount(1);
  await expect.poll(() => stockAmount(page, 10)).toBe(afterFive + each);
  await expect(scanField(page)).toBeFocused();

  // The mode and Auto are remembered per device, the log per session.
  await page.reload();
  await expect(page.locator("#scan-auto")).toBeChecked();
  await expect(page.getByRole("radio", { name: "Consume" })).toHaveAttribute(
    "data-state",
    "on",
  );
  await expect(logRows(page)).toHaveCount(5);
});

test("Consume of a product without stock stays inline and offers Purchase instead", async ({
  page,
}) => {
  await openScan(page);
  await page.keyboard.press("Alt+2");
  await scan(page, "Saffron");
  await expect(page.getByTestId("scan-error")).toHaveText("This product is not in stock");
  await scanField(page).press("Enter");
  await expect(logRows(page)).toHaveCount(0);
  await expect(scanField(page)).toBeFocused();
  await page.getByRole("button", { name: "Purchase instead" }).click();
  await expect(page.getByRole("radio", { name: "Purchase" })).toHaveAttribute("data-state", "on");
  await expect(page.getByTestId("scan-product-name")).toHaveText("Saffron");
});

test("Transfer remembers To; Inventory prefills the current amount", async ({ page }) => {
  await openScan(page);
  await page.keyboard.press("Alt+3");
  await scan(page, BEER_BOTTLE);
  await expect(page.locator("#scan-location_id")).toContainText("Cellar");
  await page.locator("#scan-location_id_to").click();
  await page.getByRole("option", { name: "Pantry" }).click();
  await page.getByRole("button", { name: "Book" }).click();
  await expect(logRows(page)).toHaveCount(1);
  await expect(scanField(page)).toBeFocused();

  await scan(page, BEER_BOTTLE);
  await expect(page.locator("#scan-location_id_to")).toContainText("Pantry");
  await scanField(page).press("Enter");
  await expect(logRows(page)).toHaveCount(2);

  await page.keyboard.press("Alt+4");
  const current = await stockAmount(page, 10);
  await scan(page, BEER);
  const newAmount = page.locator("#scan-new_amount");
  await expect(newAmount).toHaveValue(String(current));
  await expect(newAmount).toBeFocused();
  await newAmount.fill(String(current + 1));
  await newAmount.press("Enter");
  await expect(logRows(page)).toHaveCount(3);
  await expect(scanField(page)).toBeFocused();
  expect(await stockAmount(page, 10)).toBe(current + 1);
});

test("unknown barcode → new product → back on /scan with the panel and the log", async ({
  page,
}) => {
  await openScan(page);
  await page.keyboard.press("Alt+1");
  await scan(page, "2*Gouda");
  await scanField(page).press("Enter");
  await expect(logRows(page)).toHaveCount(1);

  await scan(page, "9900000000017");
  const dialog = page.getByRole("dialog", { name: "Create or assign product" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("a");
  await expect(page).toHaveURL(/\/product\/new\?/);
  await expect(page.getByLabel("Name")).toBeFocused();
  await page.getByLabel("Name").fill("E2E scan kiwi");
  await page.getByLabel("Default location").click();
  await page.getByRole("option").nth(1).click();
  await page.getByLabel("Quantity unit stock").click();
  await page.getByRole("option").nth(1).click();
  await page.getByRole("button", { name: "Save & continue" }).click();

  await expect(page).toHaveURL(/\/scan$/);
  await expect(page.getByTestId("scan-product-name")).toHaveText("E2E scan kiwi");
  await expect(logRows(page)).toHaveCount(1);
  // Nothing is booked automatically; the amount (default 0 for the edge user) is typed.
  await expect(logRows(page)).toHaveCount(1);
  // The new product has no default due days: Enter asks for the due date and focuses it.
  await page.locator("#scan-amount").fill("1");
  await page.locator("#scan-amount").press("Enter");
  await expect(page.getByTestId("scan-error")).toHaveText("A due date is required");
  await expect(page.locator("#scan-best_before_date")).toBeFocused();
  await page.getByText("Never overdue").click();
  await page.locator("#scan-amount").press("Enter");
  await expect(logRows(page)).toHaveCount(2);

  // The barcode now belongs to the new product.
  await scan(page, "9900000000017");
  await expect(page.getByTestId("scan-product-name")).toHaveText("E2E scan kiwi");
});

test("axe: no serious violations with the panel open", async ({ page }) => {
  await openScan(page);
  await scan(page, MILK);
  await expect(page.getByTestId("scan-panel")).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    violations.filter((v) => v.impact === "critical" || v.impact === "serious").map((v) => v.id),
  ).toEqual([]);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("mode bar, scan field and Book fit the first screen; touch targets ≥ 40 px", async ({
    page,
  }) => {
    await openScan(page);
    await page.getByRole("radio", { name: "Purchase" }).click();
    await scan(page, MILK);
    await expect(page.getByTestId("scan-panel")).toBeVisible();
    await expect(page.getByRole("radio", { name: "Purchase" })).toBeInViewport();
    await expect(scanField(page)).toBeInViewport();
    await expect(page.getByRole("button", { name: "Book" })).toBeInViewport();
    await page.waitForLoadState("networkidle");
    expect(await smallTargets(page)).toEqual([]);
  });
});
