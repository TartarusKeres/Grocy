// Owner WP: P5-01
// Smoke tests of the login and About pages: wrong and right credentials, the login redirect of
// protected pages, remember-me, and both About tabs (system info and changelog).
import { expect, test } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

// One worker per file: the fixture reset must not run while another test of this file logs
// in. Seeding `edge` can take longer than the default 30 s timeout on a cold dev server.
test.describe.configure({ mode: "default", timeout: 90_000 });
useFixture(test, "edge");

test.describe("login", () => {
  test("protected pages redirect to the login page", async ({ page }) => {
    await page.goto("./about");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Login" })).toBeVisible();
    await expect(page.getByLabel("Username")).toBeFocused();
  });

  test("wrong credentials show the legacy error", async ({ page }) => {
    await page.goto("./login");
    await page.getByLabel("Username").fill("admin");
    await page.getByLabel("Password").fill("wrong");
    await page.getByLabel("Password").press("Enter");
    await expect(page).toHaveURL(/\/login\?invalid=true$/);
    await expect(page.locator("#login-error")).toHaveText("Invalid credentials, please try again");
  });

  test("valid credentials sign in and land on the entry page", async ({ page }) => {
    await page.goto("./login");
    await page.getByLabel("Username").fill("admin");
    await page.getByLabel("Password").fill("admin");
    await page.getByLabel("Remember Me").check();
    const post = page.waitForResponse((response) => response.request().method() === "POST");
    await page.getByRole("button", { name: "OK" }).click();
    await expect(page).toHaveURL(/\/stockoverview$/);
    // The remember-me cookie expires 180 days after the frozen fixture clock (already past for the
    // browser), so check the Set-Cookie header instead of the cookie jar.
    const setCookie = (await (await post).headerValue("set-cookie")) ?? "";
    expect(setCookie).toContain("grocy_session_access_token=");
    expect(setCookie).toContain("grocy_session_remember_me_token=");
  });
});

test.describe("about", () => {
  useLogin(test);

  test("shows the system info", async ({ page }) => {
    await page.goto("./about");
    await expect(page.getByRole("heading", { name: "About Grocy" })).toBeVisible();
    for (const row of ["Version", "Released on", "Node.js Version", "MongoDB Version", "Client"]) {
      await expect(page.getByRole("rowheader", { name: row, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "Say thanks" })).toHaveAttribute(
      "href",
      "https://grocy.info/#say-thanks",
    );
  });

  test("?tab=changelog opens the changelog with the newest releases expanded", async ({ page }) => {
    await page.goto("./about?tab=changelog");
    const changelog = page.getByTestId("changelog");
    await expect(changelog).toBeVisible();
    const cards = changelog.locator("details");
    await expect(cards.nth(0)).toHaveAttribute("open", "");
    await expect(cards.nth(5)).not.toHaveAttribute("open", "");
    await cards.nth(5).locator("summary").click();
    await expect(cards.nth(5)).toHaveAttribute("open", "");
  });
});
