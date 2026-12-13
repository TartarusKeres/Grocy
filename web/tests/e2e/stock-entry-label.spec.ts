// Owner WP: P2-19b
// Smoke test of the printable stock entry label and the grocycode image routes.
// Until the login page exists (P5-01) run with GROCY_DISABLE_AUTH=1:
//   GROCY_DISABLE_AUTH=1 mp e2e tests/e2e/stock-entry-label.spec.ts
import { expect, test } from "@playwright/test";

// Aliased: these are Playwright helpers, not React hooks (react-hooks/rules-of-hooks).
import { useFixture as resetToFixture, useLogin as loginAs } from "../helpers/playwright";

resetToFixture(test, "edge");
if (!process.env.GROCY_DISABLE_AUTH) loginAs(test);
test.describe.configure({ mode: "serial" });

test("/stockentry/{id}/label shows the grocycode, product name and due date", async ({ page }) => {
  await page.goto("./stockentry/1/label");
  await expect(page).toHaveTitle(/Milk/);
  const label = page.locator("#stock-entry-label");
  await expect(label.getByText("Milk", { exact: true })).toBeVisible();
  await expect(label.getByText("DD: 2026-01-25")).toBeVisible();
  const image = label.getByRole("img", { name: "Grocycode" });
  await expect(image).toHaveAttribute("src", /\/stockentry\/1\/grocycode\?size=100$/);
  // The image loaded (naturalWidth 0 = broken image).
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(100);
  await expect(page.getByRole("button", { name: "Print" })).toBeVisible();
});

test("grocycode image routes serve PNGs", async ({ request }) => {
  for (const path of ["product/1", "stockentry/1", "recipe/1", "chore/1"]) {
    const res = await request.get(`./${path}/grocycode?size=60`);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"], path).toBe("image/png");
  }
  const download = await request.get("./product/1/grocycode?download=true");
  expect(download.headers()["content-disposition"]).toBe("attachment; filename=Grocycode.png");
  expect((await request.get("./stockentry/99999/grocycode")).status()).toBe(404);
});
