// Owner WP: P5-16
// Smoke tests of the chores pages: overview, tracking, journal, list, form and settings.
//   mp e2e tests/e2e/chores.spec.ts   (GROCY_DISABLE_AUTH=1 skips the login)
import { expect, test, type Page } from "@playwright/test";

// Aliased: these are Playwright helpers, not React hooks (react-hooks/rules-of-hooks).
import { useFixture as resetToFixture, useLogin as loginAs } from "../helpers/playwright";

resetToFixture(test, "edge");
if (!process.env.GROCY_DISABLE_AUTH) loginAs(test);
test.describe.configure({ mode: "serial" });

const dataRows = (page: Page) => page.locator("tbody tr");

test("/choresoverview tracks the next schedule of a chore", async ({ page }) => {
  await page.goto("./choresoverview");
  await expect(page.getByRole("heading", { level: 1, name: "Chores overview" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Journal" })).toBeVisible();
  await expect(dataRows(page)).toHaveCount(7);
  await expect(page.getByText("chores are overdue to be done")).toBeVisible();

  // Manually scheduled chores cannot be skipped.
  const water = dataRows(page).filter({ hasText: "Water plants" });
  await expect(water.getByRole("button", { name: "Skip next chore schedule" })).toBeDisabled();

  const boiler = dataRows(page).filter({ hasText: "Service boiler" });
  await boiler.getByRole("button", { name: "Track next chore schedule" }).click();
  await expect(page.getByText(/Tracked execution of chore Service boiler on/)).toBeVisible();

  // The chore card opens from the name.
  await page.getByRole("button", { name: "Vacuum", exact: true }).click();
  const card = page.getByRole("dialog");
  await expect(card.getByTestId("chore-card-name")).toHaveText("Vacuum");
  await card.getByRole("button", { name: "Close" }).click();

  // Reschedule dialog.
  await page.getByRole("button", { name: "Actions for Clean windows" }).click();
  await page.getByRole("menuitem", { name: "Reschedule next execution" }).click();
  const dialog = page.getByRole("dialog", { name: "Reschedule next execution" });
  await expect(dialog.getByLabel(/Next estimated tracking/)).toHaveValue("2026-01-18 10:00:00");
  await dialog.getByRole("button", { name: "Reset" }).click();
  await expect(dialog).toBeHidden();
});

test("/choretracking tracks a chore and undoes it", async ({ page }) => {
  await page.goto("./choretracking");
  await expect(page.getByRole("heading", { level: 1, name: "Chore tracking" })).toBeVisible();
  const chore = page.getByRole("combobox", { name: /Chore/ });
  await expect(chore).toBeFocused();
  await chore.fill("Desc");
  await page.getByRole("option", { name: "Descale kettle" }).click();
  await expect(page.getByTestId("chore-card-name")).toHaveText("Descale kettle");
  await expect(page.getByLabel(/Tracked time/)).toHaveValue(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page.getByText(/Tracked execution of chore Descale kettle on/)).toBeVisible();
  await expect(chore).toHaveValue("");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Chore execution successfully undone")).toBeVisible();

  // Manually scheduled chores cannot be skipped; a grocycode selects the chore.
  await chore.fill("grcy:c:1");
  await chore.blur();
  await expect(chore).toHaveValue("Water plants");
  await expect(page.getByRole("button", { name: "Skip" })).toBeDisabled();
});

test("/choresjournal lists executions and undoes one", async ({ page }) => {
  await page.goto("./choresjournal?months=9999");
  await expect(page.getByRole("heading", { level: 1, name: "Chores journal" })).toBeVisible();
  await expect(dataRows(page).filter({ hasText: "Wash dishes" }).first()).toBeVisible();

  await page.goto("./choresjournal?months=9999&chore=2");
  const rows = dataRows(page);
  await expect(rows).toHaveCount(2);
  const row = rows.filter({ hasText: "2026-01-14 22:00:00" });
  await row.getByRole("button", { name: "Undo chore execution" }).click();
  await expect(page.getByText("Chore execution successfully undone")).toBeVisible();
  await expect(row).toContainText("Undone on");
  await expect(row.getByRole("button", { name: "Undo chore execution" })).toBeDisabled();
});

test("/chores lists chores and shows disabled ones", async ({ page }) => {
  await page.goto("./chores");
  await expect(page.getByRole("heading", { level: 1, name: "Chores" })).toBeVisible();
  await expect(dataRows(page).filter({ hasText: "Old chore" })).toHaveCount(0);
  await expect(dataRows(page).filter({ hasText: "Vacuum" })).toContainText("Weekly");
  await page.getByRole("switch", { name: "Show disabled" }).click();
  await expect(page).toHaveURL(/include_disabled/);
  await expect(dataRows(page).filter({ hasText: "Old chore" })).toHaveCount(1);
});

test("/chore/new creates a weekly chore", async ({ page }) => {
  await page.goto("./chore/new");
  await expect(page.getByRole("heading", { level: 1, name: "Create chore" })).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("E2E chore");
  await page.getByLabel("Period type").click();
  await page.getByRole("option", { name: "Weekly" }).click();
  await page.getByLabel("Monday").check();
  await page.getByLabel("Period interval").fill("2");
  await expect(
    page.getByText(
      "This means the next execution of this chore is scheduled every 2 weeks on the selected weekdays",
    ),
  ).toBeVisible();
  // In alphabetical order needs at least one assignee.
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByText("This assignment type requires that at least one is assigned"),
  ).toBeVisible();
  await page.getByLabel("Assignment type").click();
  await page.getByRole("option", { name: "No assignment" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/chores$/);
  await expect(dataRows(page).filter({ hasText: "E2E chore" })).toContainText("Weekly");

  await dataRows(page)
    .filter({ hasText: "E2E chore" })
    .getByRole("link", { name: "Edit this item" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Edit chore" })).toBeVisible();
  await expect(page.getByLabel("Monday")).toBeChecked();
  await expect(page.getByLabel("Period interval")).toHaveValue("2");
  await expect(page.getByRole("img", { name: /Grocycode of chore/ })).toBeVisible();
});

test("/choressettings saves a setting", async ({ page }) => {
  await page.goto("./choressettings");
  await expect(page.getByRole("heading", { level: 1, name: "Chores settings" })).toBeVisible();
  const toggle = page.getByLabel("Swap track next schedule / track now buttons");
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(page.getByText("Saved")).toBeVisible();
  await page.goto("./choresoverview");
  const boiler = dataRows(page).filter({ hasText: "Service boiler" });
  await expect(boiler.getByRole("button", { name: "Track chore execution now" })).toBeVisible();
});
