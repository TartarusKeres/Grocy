// Owner WP: P1-13
// Smoke test of the app shell: root redirect, sidebar navigation, stub pages inside the shell,
// keyboard access, night mode, error pages and an axe scan of the shell.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

// Pages need a session since P1-09: seed `edge` (user admin/admin) and log in (P5-01).
test.describe.configure({ mode: "default", timeout: 90_000 });
useFixture(test, "edge");
useLogin(test);

test("/ redirects to the entry page inside the shell", async ({ page }) => {
  await page.goto("./");
  await expect(page).toHaveURL(/\/stockoverview$/);
  const nav = page
    .getByRole("navigation", { name: "Main navigation" })
    .or(page.locator('[data-slot="sidebar"]'));
  await expect(nav.first()).toBeVisible();
  await expect(page.locator("[data-not-migrated]")).toBeVisible();
});

test("sidebar mirrors the legacy menu and hides dropped features", async ({ page }) => {
  await page.goto("./stockoverview");
  const sidebar = page.locator('[data-slot="sidebar"]').first();
  for (const label of ["Stock overview", "Shopping list", "Purchase", "Consume", "Inventory"]) {
    await expect(sidebar.getByRole("link", { name: label })).toBeVisible();
  }
  await expect(sidebar.getByRole("link", { name: "Stock overview" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  for (const dropped of ["Tasks", "Batteries overview", "Equipment", "Calendar", "Userfields"]) {
    await expect(sidebar.getByRole("link", { name: dropped, exact: true })).toHaveCount(0);
  }
  await sidebar.getByRole("button", { name: "Manage master data" }).click();
  await sidebar.getByRole("link", { name: "Products" }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.locator("[data-not-migrated]")).toBeVisible();
});

test("top bar menus are keyboard accessible", async ({ page }) => {
  await page.goto("./stockoverview");
  await page.getByRole("button", { name: "Settings", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "About Grocy" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Manage API keys" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem", { name: "About Grocy" })).toHaveCount(0);
});

test("night mode switches the theme without reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("./stockoverview");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "View settings" }).click();
  await page.getByRole("radio", { name: "On" }).click();
  await expect(html).toHaveClass(/dark/);
  await page.getByRole("radio", { name: "Off" }).click();
  await expect(html).not.toHaveClass(/dark/);
});

test("follow-system night mode is applied before first paint", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("./stockoverview");
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("unknown pages show the 404 page in the shell", async ({ page }) => {
  const response = await page.goto("./this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
  await expect(page.locator('[data-slot="sidebar"]').first()).toBeVisible();
});

test("mobile: the sidebar is a drawer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./stockoverview");
  await expect(page.getByRole("link", { name: "Purchase" })).toHaveCount(0);
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("link", { name: "Purchase" }).click();
  await expect(page).toHaveURL(/\/purchase$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

for (const scheme of ["light", "dark"] as const) {
  test(`shell has no axe violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("./stockoverview");
    await expect(page.locator("[data-not-migrated]")).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
}
