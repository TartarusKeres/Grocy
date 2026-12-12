# Legacy UI capture (upgrade versions B1–B5)

Static reference for the legacy pages whose owner WPs are in the upgrade releases (P0-04b). Same format as `../base/`. Built from the Blade views and view JS, verified on the `demo` runner for screenshots only.

Excluded by ADR-011 (userfields, userentities, batteries, tasks, equipment, calendar, API docs, API keys, label/thermal printing): their routes and buttons are not described, except where a kept page has a dropped button, which is marked in the note.

## Reproduce screenshots

```bash
oracle/legacy-runner/reset.sh demo 8111
ORACLE_BASE_URL=http://127.0.0.1:8111 ORACLE_USER="Demo User" ORACLE_PASSWORD=admin \
  node --experimental-strip-types oracle/ui-capture/capture.ts oracle/ui-capture/upgrades/screens /recipes "/recipe/1" /mealplan /choresoverview
```

Screenshots are reduced to 128 colours with Pillow `quantize` when over 150 KB (same as base).

## Caveats

- Notes are static reads. Lines are unverified against the runner unless stated.
- Only four screenshots (recipes, recipe 1, meal plan, chores overview), as the WP asks. Recipe id 1 is "Pizza" in the `demo` fixture.
- The legacy runner in this sandbox runs on Docker (PHP 8.3 locally is below the 8.5 needed for local mode).

## Index

| Route | Release | Note |
|---|---|---|
| `/recipes` | B2 | [recipes.md](recipes.md) |
| `/recipe/{recipeId}` | B2 | [recipe.md](recipe.md) |
| `/recipe/{recipeId}/pos/{recipePosId}` | B2 | [recipe-pos.md](recipe-pos.md) |
| `/recipessettings` | B2 | [recipes-settings.md](recipes-settings.md) |
| `/mealplan` | B2 | [mealplan.md](mealplan.md) |
| `/mealplansections` | B2 | [mealplan-sections.md](mealplan-sections.md) |
| `/mealplansection/{sectionId}` | B2 | [mealplan-section.md](mealplan-section.md) |
| `/choresoverview` | B3 | [chores-overview.md](chores-overview.md) |
| `/choretracking` | B3 | [chore-tracking.md](chore-tracking.md) |
| `/choresjournal` | B3 | [chores-journal.md](chores-journal.md) |
| `/chores` | B3 | [chores.md](chores.md) |
| `/chore/{choreId}` | B3 | [chore.md](chore.md) |
| `/choressettings` | B3 | [chores-settings.md](chores-settings.md) |
| `/stockentry/{entryId}/label` | B4 | [stockentry-label.md](stockentry-label.md) |
| `/barcodescannertesting` | B4 | [barcode-scanner-testing.md](barcode-scanner-testing.md) |
| `/manifest` | B5 | [manifest.md](manifest.md) |

Routes owned by P2-18 (files), P2-19 (Grocycode images) and P2-17 (barcode lookup) have no legacy page of their own in these releases.
