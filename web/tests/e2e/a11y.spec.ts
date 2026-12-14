// Accessibility regression scan (P8-05). axe-core on every page of the app, desktop light and phone
// dark. Fails on `critical` violations (P8-05 acceptance); `serious` ones are listed as annotations
// until FIX-008 fixes them, then FIX-008 tightens FAIL_IMPACTS to include "serious".
// Findings and method: migration-plan/reports/ux-review.md.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { useFixture, useLogin } from "../helpers/playwright";

test.describe.configure({ mode: "serial", timeout: 300_000 });
useFixture(test, "edge");
useLogin(test);

/** Every page of the new UI with edge-fixture ids (dropped ADR-011 pages left out). */
const A11Y_PAGES = [
  "stockoverview",
  "shoppinglist",
  "shoppinglist/1",
  "shoppinglistitem/1",
  "shoppinglistsettings",
  "recipes",
  "recipes?recipe=2",
  "recipe/2",
  "recipe/new",
  "recipe/1/pos/1",
  "recipessettings",
  "mealplan",
  "mealplansections",
  "mealplansection/1",
  "choresoverview",
  "choretracking",
  "choresjournal",
  "chores",
  "chore/1",
  "chore/new",
  "choressettings",
  "purchase",
  "consume",
  "transfer",
  "inventory",
  "products",
  "product/1",
  "product/new",
  "productbarcodes/1",
  "locations",
  "location/2",
  "shoppinglocations",
  "shoppinglocation/1",
  "productgroups",
  "productgroup/1",
  "quantityunits",
  "quantityunit/2",
  "quantityunitconversion/1",
  "quantityunitconversionsresolved",
  "quantityunitpluraltesting",
  "stockentries",
  "stockentry/1",
  "stockentry/1/label",
  "stockjournal",
  "stockjournal/summary",
  "stockreports/spendings",
  "stocksettings",
  "locationcontentsheet",
  "users",
  "user/1",
  "user/1/permissions",
  "user/1/sessions",
  "usersettings",
  "about",
  "about?tab=changelog",
  "barcodescannertesting",
] as const;

const FAIL_IMPACTS = new Set(["critical"]);
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const RUNS = [
  { name: "desktop light", viewport: { width: 1366, height: 900 }, scheme: "light" },
  { name: "phone dark", viewport: { width: 390, height: 844 }, scheme: "dark" },
] as const;

for (const run of RUNS) {
  test(`every page passes axe (${run.name})`, async ({ page }) => {
    await page.setViewportSize(run.viewport);
    await page.emulateMedia({ colorScheme: run.scheme });
    const failures: string[] = [];
    for (const path of A11Y_PAGES) {
      const response = await page.goto(`./${path}`, { waitUntil: "networkidle" });
      expect(response?.status(), path).toBe(200);
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      for (const v of violations) {
        const line = `${path}: ${v.impact} ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target.join(" ") ?? ""}`;
        if (FAIL_IMPACTS.has(v.impact ?? "")) failures.push(line);
        else test.info().annotations.push({ type: "axe", description: line });
      }
    }
    expect(failures).toEqual([]);
  });
}
