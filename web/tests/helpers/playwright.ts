// Owner WP: P1-12
import { execFile } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import type {
  Browser,
  Page,
  PlaywrightTestArgs,
  PlaywrightTestOptions,
  PlaywrightWorkerArgs,
  PlaywrightWorkerOptions,
  TestType,
} from "@playwright/test";

import type { FixtureName } from "./fixtures";

/**
 * Playwright helpers (E2E, `tests/e2e/**`). The app under test is the server started by
 * `playwright.config.ts` (or `PLAYWRIGHT_BASE_URL`), on `GROCY_MONGODB_URI`; its clock is frozen at
 * the fixture instant (`GROCY_FAKE_NOW`, set by the config).
 *
 *     import { test, expect } from "@playwright/test";
 *     import { useFixture, useLogin } from "../helpers/playwright";
 *     useFixture(test, "edge");   // reset the database once per spec file
 *     useLogin(test);             // logged in as admin/admin (storage state, cached per run)
 */

/** The `test` of `@playwright/test`. */
export type E2ETest = TestType<
  PlaywrightTestArgs & PlaywrightTestOptions,
  PlaywrightWorkerArgs & PlaywrightWorkerOptions
>;

const WEB_DIR = fileURLToPath(new URL("../..", import.meta.url));
const SEED_CLI = path.join(WEB_DIR, "tests/helpers/cli/seed-fixture.ts");

/**
 * Fixture logins (oracle/fixtures/README.md): user 1 has password `admin` everywhere, but its name is
 * `admin` only in `empty` and `edge` (`demo`: "Demo User"); `edge` users alice/bob/carol: `test`.
 */
export const FIXTURE_LOGINS = {
  admin: { username: "admin", password: "admin" },
  alice: { username: "alice", password: "test" },
  bob: { username: "bob", password: "test" },
  carol: { username: "carol", password: "test" },
} as const;
export type FixtureLogin = keyof typeof FIXTURE_LOGINS;

/**
 * Seeds `fixture` into the app's database (and storage, when `GROCY_DATAPATH` is set). Runs the
 * seeding in a child Node process with the `react-server` condition, so the server modules load.
 */
export async function resetFixture(fixture: FixtureName): Promise<void> {
  fixtureGeneration++;
  // Asynchronous on purpose: a blocked event loop would stall an in-process MongoMemoryReplSet.
  await promisify(execFile)(
    process.execPath,
    ["--conditions=react-server", "--import", "tsx", SEED_CLI, fixture],
    { cwd: WEB_DIR, env: process.env },
  );
}

/** Counts fixture resets in this worker: a reset deletes the sessions of earlier logins. */
let fixtureGeneration = 0;

/** Resets the database to `fixture` once before the tests of this spec file. */
export function useFixture(test: E2ETest, fixture: FixtureName): void {
  test.beforeAll(async () => {
    await resetFixture(fixture);
  });
}

/** Where the storage state of a login is kept (per run, git-ignored `test-results/`). */
export function storageStatePath(login: FixtureLogin): string {
  return path.join(WEB_DIR, "test-results", ".auth", `${login}.json`);
}

/**
 * Logs in through the login page (legacy form: Username, Password, button OK) and saves the
 * browser storage state (session cookie) to {@link storageStatePath}.
 */
export async function loginAndSaveState(
  page: Page,
  login: FixtureLogin = "admin",
): Promise<string> {
  const { username, password } = FIXTURE_LOGINS[login];
  await page.goto("./login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "OK" }).click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"));
  const file = storageStatePath(login);
  mkdirSync(path.dirname(file), { recursive: true });
  await page.context().storageState({ path: file });
  return file;
}

/** A storage state for `login`, created once per worker with a fresh browser context. */
export async function authStorageState(
  browser: Browser,
  baseURL: string | undefined,
  login: FixtureLogin = "admin",
): Promise<string> {
  const context = await browser.newContext(baseURL ? { baseURL } : {});
  try {
    return await loginAndSaveState(await context.newPage(), login);
  } finally {
    await context.close();
  }
}

/** Runs the tests of this spec file logged in as `login` (default `admin`). */
export function useLogin(test: E2ETest, login: FixtureLogin = "admin"): void {
  // Playwright sets up this fixture once before the `beforeAll` hooks (useFixture) too, so a login
  // cached before a fixture reset would carry a deleted session: log in again after each reset.
  let state: { generation: number; file: Promise<string> } | undefined;
  test.use({
    storageState: async ({ browser, baseURL }, provide) => {
      if (state?.generation !== fixtureGeneration) {
        state = { generation: fixtureGeneration, file: authStorageState(browser, baseURL, login) };
      }
      await provide(await state.file);
    },
  });
}
