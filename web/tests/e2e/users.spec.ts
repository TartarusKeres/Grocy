// Owner WP: P5-02
// Smoke tests of the user administration pages: users list (delete), user form (create, edit),
// permissions (tree + save), sessions (delete) and user settings (auto-save).
// Until the login page exists (P5-01) run with GROCY_DISABLE_AUTH=1 (the current user is user 1):
//   GROCY_DISABLE_AUTH=1 mp e2e tests/e2e/users.spec.ts
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { expect, test } from "@playwright/test";

import { resetFixture } from "../helpers/playwright";

const WEB_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

async function seedRows(table: string, rows: object[]): Promise<void> {
  await promisify(execFile)(
    process.execPath,
    [
      "--conditions=react-server",
      "--import",
      "tsx",
      "tests/helpers/cli/seed-rows.ts",
      table,
      JSON.stringify(rows),
    ],
    { cwd: WEB_DIR, env: process.env },
  );
}

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  await resetFixture("edge");
});

test("users list shows users and deletes one", async ({ page }) => {
  await page.goto("./users");
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  const table = page.getByRole("table", { name: "Users" });
  for (const name of ["admin", "alice", "bob", "carol"]) {
    await expect(table.getByRole("cell", { name, exact: true })).toBeVisible();
  }
  const row = table.getByRole("row").filter({ hasText: "carol" });
  await row
    .getByRole("button", { name: /actions|more/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Delete this item" }).click();
  await expect(page.getByText('Are you sure you want to delete user "carol"?')).toBeVisible();
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(table.getByRole("cell", { name: "carol", exact: true })).toHaveCount(0);
});

test("user form creates and edits a user", async ({ page }) => {
  await page.goto("./user/new");
  await expect(page.getByRole("heading", { level: 1, name: "Create user" })).toBeVisible();
  await page.getByLabel("Username").fill("dave");
  await page.getByLabel("First name").fill("Dave");
  await page.getByLabel("Password", { exact: true }).fill("secret");
  await page.getByLabel("Confirm password").fill("other");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Passwords do not match")).toBeVisible();
  await page.getByLabel("Confirm password").fill("secret");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/users$/);
  await expect(page.getByRole("cell", { name: "dave", exact: true })).toBeVisible();

  await page.goto("./user/2");
  await expect(page.getByRole("heading", { level: 1, name: "Edit user" })).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeDisabled();
  await page.getByLabel("Last name").fill("Liddell");
  await page.getByLabel("Last name").press("Enter");
  await expect(page).toHaveURL(/\/users$/);
  await expect(page.getByRole("cell", { name: "Liddell", exact: true })).toBeVisible();
});

test("permissions tree ticks children and saves", async ({ page }) => {
  await page.goto("./user/3/permissions");
  await expect(page.getByRole("heading", { level: 1, name: /Permissions/ })).toBeVisible();
  await expect(page.getByText("Batteries", { exact: true })).toHaveCount(0);
  const stock = page.getByRole("checkbox", { name: "Stock", exact: true });
  const purchase = page.getByRole("checkbox", { name: "Purchase", exact: true });
  await expect(stock).toBeChecked();
  await expect(purchase).toBeDisabled();
  await stock.click();
  await expect(purchase).not.toBeChecked();
  await expect(purchase).toBeEnabled();
  await page.getByRole("checkbox", { name: "Shopping list", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Add items", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Permissions saved")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Shopping list", exact: true })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Stock", exact: true })).not.toBeChecked();
});

test("sessions list deletes a session", async ({ page }) => {
  await seedRows("sessions", [
    {
      id: 1,
      user_id: 1,
      token_type: 1,
      token_hash: "abcdef0123456789",
      expires: "2026-01-25 12:00:00",
      last_used: "2026-01-15 11:00:00",
      client_info: "Playwright browser",
      row_created_timestamp: "2026-01-14 12:00:00",
    },
  ]);
  await page.goto("./user/1/sessions");
  await expect(page.getByRole("heading", { level: 1, name: /Sessions/ })).toBeVisible();
  const table = page.getByRole("table", { name: "Sessions" });
  await expect(table.getByText("abcdef01")).toBeVisible();
  await expect(table.getByText("Playwright browser")).toBeVisible();
  await table.getByRole("button", { name: "Delete this item" }).first().click();
  await expect(
    page.getByText("Are you sure you want to delete the selected session?"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Yes" }).click();
  await expect(table.getByText("abcdef01")).toHaveCount(0);
});

test("user settings save on change", async ({ page }) => {
  await page.goto("./usersettings");
  await expect(page.getByRole("heading", { level: 1, name: "User settings" })).toBeVisible();
  const clock = page.getByRole("switch", { name: "Show clock in header" });
  await expect(clock).not.toBeChecked();
  await clock.click();
  await expect(page.getByText("Saved")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("switch", { name: "Show clock in header" })).toBeChecked();
});
