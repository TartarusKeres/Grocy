// Owner WP: P6-01
// Smoke test of the global runtime behaviours: manifest link + /manifest, header clock.
import { expect, test } from "@playwright/test";

// Like shell.spec.ts: the dev server bypasses auth (default user); P5-01 adds the login page.

test("every page links its PWA manifest", async ({ page }) => {
  await page.goto("./stockoverview");
  const link = page.locator('link[rel="manifest"]');
  await expect(link).toHaveAttribute("href", /\/manifest\?data=/);
  const href = await link.getAttribute("href");
  const response = await page.request.get(new URL(href!, page.url()).toString());
  expect(response.headers()["content-type"]).toContain("application/json");
  const manifest = (await response.json()) as { name: string; start_url: string; display: string };
  expect(manifest.start_url).toMatch(/\/stockoverview$/);
  expect(manifest.name).toMatch(/^Grocy /);
  expect(manifest.display).toBe("standalone");
});

test("the header clock follows the View settings toggle", async ({ page }) => {
  await page.goto("./stockoverview");
  await page.getByRole("button", { name: "View settings" }).click();
  const toggle = page.getByLabel("Show clock in header");
  if (await toggle.isChecked()) await toggle.click();
  await expect(page.getByTestId("header-clock")).toHaveCount(0);
  await toggle.click();
  await expect(page.getByTestId("header-clock")).toBeVisible();
  await expect(page.getByTestId("header-clock")).toContainText(/\d{4} \d{1,2}:\d{2} (AM|PM)/);
  await toggle.click();
  await expect(page.getByTestId("header-clock")).toHaveCount(0);
});
