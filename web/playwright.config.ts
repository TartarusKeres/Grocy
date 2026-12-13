import { defineConfig, devices } from "@playwright/test";

// Owner WP: P1-12 (created by P1-01).
// E2E specs live in tests/e2e/<feature>.spec.ts (smoke tests per page, journeys in tests/e2e/journeys/).
// Helpers: tests/helpers/playwright.ts (useFixture: reset the database to an oracle fixture per spec
// file; useLogin: logged-in storage state). The started server's clock is frozen at the fixture
// instant (GROCY_FAKE_NOW), so fixture data looks as it did when the snapshots were taken.

/** The instant of every oracle fixture (oracle/fixtures/<fx>/manifest.json `now`). */
const FIXTURE_NOW = "2026-01-15 12:00:00";
const port = Number(process.env.PORT ?? 3000);
const basePath = (process.env.GROCY_BASE_PATH ?? "").replace(/\/+$/, "");
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${port}${basePath}/`;
// Use a preinstalled Chromium when the installed @playwright/test version has no matching browser.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  ...(process.env.CI ? { workers: 1 } : {}),
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "off",
    screenshot: "only-on-failure",
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: process.env.CI ? "pnpm start" : "pnpm dev",
        // Wait for the port, not a URL: "/" only redirects once the shell exists (P1-13).
        port,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        env: {
          PORT: String(port),
          GROCY_FAKE_NOW: process.env.GROCY_FAKE_NOW ?? FIXTURE_NOW,
        },
      },
});
