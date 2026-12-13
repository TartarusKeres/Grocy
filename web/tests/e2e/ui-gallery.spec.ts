// Owner WP: P4-11
// Smoke test of the dev UI gallery: every page template renders with sample data, the key template
// behaviours work (status chip, EditPage dialog, booking Undo toast, settings auto-save) and axe finds
// no critical violations. In a production build without GROCY_UI_GALLERY=1 the gallery is a 404.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

// Pages need a session since P1-09: seed `edge` (user admin/admin) and log in (P5-01).
test.describe.configure({ mode: "default", timeout: 90_000 });
useFixture(test, "edge");
useLogin(test);

const galleryEnabled = !process.env.CI || process.env.GROCY_UI_GALLERY === "1";

test.describe("UI gallery", () => {
  test.skip(!galleryEnabled, "production build: covered by the 404 test below");

  test("renders every template and shared component", async ({ page }) => {
    await page.goto("./ui-gallery");
    for (const heading of [
      "Locations",
      "Edit location",
      "Stock overview",
      "Purchase",
      "Stock journal",
      "Stock settings",
      "Recipes",
    ]) {
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    }
    for (const section of ["DataTable", "Form kit", "Charts", "Buttons, status and feedback"]) {
      await expect(
        page.locator(`[aria-labelledby$="-heading"]`).getByText(section, { exact: true }).first(),
      ).toBeVisible();
    }
    await expect(page.getByRole("table", { name: "Gallery table" })).toBeVisible();
  });

  test("template interactions work", async ({ page }) => {
    await page.goto("./ui-gallery");

    // ListPage: Add opens the EditPage in dialog mode.
    await page.locator("#list-page").getByRole("button", { name: "Add" }).click();
    const dialog = page.getByRole("dialog", { name: "Create location" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Name" })).toBeFocused();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();

    // OverviewPage: a status chip filters the table.
    const overview = page.locator("#overview-page");
    const expired = overview.getByRole("button", { name: "1 expired" });
    await expired.click();
    await expect(expired).toHaveAttribute("aria-pressed", "true");
    await expect(overview.getByRole("table").getByText("Bread")).toHaveCount(0);

    // BookingPage: booking shows the Undo toast and focus returns to the picker.
    const booking = page.locator("#booking-page");
    await booking.getByRole("combobox", { name: "Product" }).click();
    await page.getByRole("option", { name: "Milk" }).click();
    await booking.getByRole("textbox", { name: "Due date" }).fill("2027-01-31");
    await booking.getByRole("button", { name: "OK" }).click();
    const toast = page.getByText("Added 1 Pack of Milk to stock");
    await expect(toast).toBeVisible();
    await expect(booking.getByRole("combobox", { name: "Product" })).toBeFocused();
    await page.locator("[data-sonner-toast]").getByRole("button", { name: "Undo" }).click();
    await expect(page.getByText("Booking successfully undone")).toBeVisible();

    // SettingsPage: auto-save with the Saved indicator.
    const settings = page.locator("#settings-page");
    await settings.getByRole("switch", { name: /Show an icon/ }).click();
    await expect(settings.getByRole("status")).toHaveText("Saved");
  });

  test("has no critical axe violations", async ({ page }) => {
    await page.goto("./ui-gallery");
    await expect(page.getByRole("heading", { level: 1, name: "Locations" })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    const critical = results.violations.filter((v) => v.impact === "critical");
    expect(critical.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});

test("the gallery is hidden in production builds", async ({ page }) => {
  test.skip(galleryEnabled, "dev server: the gallery is served");
  const response = await page.goto("./ui-gallery");
  expect(response?.status()).toBe(404);
});
