# Phase 5 – UI pages

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Re-implement all 84 legacy UI routes as Next.js pages using the shared components and page templates. Reads go through server-side services/read models, writes go through the public `/api`.

## Entry criteria

Per work package: P4-11 plus the listed Phase 3/4 dependencies.

## Exit criteria

Every legacy UI route has a working page with an E2E smoke test; no "not yet migrated" placeholders remain.

## Work packages

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
| WP | Title | Size | Model | Effort | Release | Status | Depends on |
|---|---|---|---|---|---|---|---|
| [P5-01](../work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) | Pages: login, about | S | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P2-21](../work-packages/P2-21-system-info-changelog-fresh-install-bootstrap.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-02](../work-packages/P5-02-pages-users-permissions-sessions-user-settings.md) | Pages: users, permissions, sessions, user settings | M | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P2-01](../work-packages/P2-01-users-user-settings-permission-administration.md), [P4-01](../work-packages/P4-01-datatable-component-replaces-datatables-net.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-03](../work-packages/P5-03-pages-userfields-user-entities-user-objects.md) | Pages: userfields, user entities, user objects | M | — | — | dropped | abandoned | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md) |
| [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md) | Pages: locations, shopping locations, product groups, quantity units, conversions | M | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md), [P4-01](../work-packages/P4-01-datatable-component-replaces-datatables-net.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-05](../work-packages/P5-05-pages-products-list-product-barcode-form.md) | Pages: products list & product barcode form | M | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md), [P4-06](../work-packages/P4-06-product-amount-picker-qu-aware.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-06](../work-packages/P5-06-page-product-form.md) | Page: product form | L | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md), [P4-05](../work-packages/P4-05-entity-pickers-location-shopping-location-recipe.md), [P4-06](../work-packages/P4-06-product-amount-picker-qu-aware.md), [P4-09](../work-packages/P4-09-charts-rich-text.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-07](../work-packages/P5-07-pages-stock-overview-stock-entries-entry-form-la.md) | Pages: stock overview, stock entries, entry form, location content sheet, stock settings | L | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md), [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md), [P2-09](../work-packages/P2-09-shopping-lists.md), [P4-04](../work-packages/P4-04-product-picker-barcode-workflows.md), [P4-07](../work-packages/P4-07-product-card.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-08](../work-packages/P5-08-page-purchase.md) | Page: purchase | L | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P4-03](../work-packages/P4-03-date-time-pickers-with-grocy-shortcuts.md), [P4-04](../work-packages/P4-04-product-picker-barcode-workflows.md), [P4-06](../work-packages/P4-06-product-amount-picker-qu-aware.md), [P4-07](../work-packages/P4-07-product-card.md), [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md), [P2-09](../work-packages/P2-09-shopping-lists.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-09](../work-packages/P5-09-page-consume.md) | Page: consume | L | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P4-04](../work-packages/P4-04-product-picker-barcode-workflows.md), [P4-06](../work-packages/P4-06-product-amount-picker-qu-aware.md), [P4-07](../work-packages/P4-07-product-card.md), [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-10](../work-packages/P5-10-pages-transfer-inventory.md) | Pages: transfer & inventory | L | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P4-03](../work-packages/P4-03-date-time-pickers-with-grocy-shortcuts.md), [P4-04](../work-packages/P4-04-product-picker-barcode-workflows.md), [P4-06](../work-packages/P4-06-product-amount-picker-qu-aware.md), [P4-07](../work-packages/P4-07-product-card.md), [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-11](../work-packages/P5-11-pages-stock-journal-journal-summary-spendings-re.md) | Pages: stock journal, journal summary, spendings report | M | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md), [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md), [P4-09](../work-packages/P4-09-charts-rich-text.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-12](../work-packages/P5-12-pages-shopping-list-list-form-item-form-settings.md) | Pages: shopping list, list form, item form, settings | L | opus | xhigh | base | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P2-09](../work-packages/P2-09-shopping-lists.md), [P4-04](../work-packages/P4-04-product-picker-barcode-workflows.md), [P4-06](../work-packages/P4-06-product-amount-picker-qu-aware.md), [P4-07](../work-packages/P4-07-product-card.md), [FIX-001](../work-packages/FIX-001-verify-base-ui-capture-notes.md) |
| [P5-13](../work-packages/P5-13-page-recipes-overview.md) | Page: recipes overview | L | opus | xhigh | B2 | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P3-08](../work-packages/P3-08-api-recipes.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md), [P4-09](../work-packages/P4-09-charts-rich-text.md) |
| [P5-14](../work-packages/P5-14-pages-recipe-form-ingredient-form-recipe-setting.md) | Pages: recipe form, ingredient form, recipe settings | M | opus | xhigh | B2 | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P3-08](../work-packages/P3-08-api-recipes.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md), [P2-18](../work-packages/P2-18-files-image-processing.md), [P4-04](../work-packages/P4-04-product-picker-barcode-workflows.md), [P4-06](../work-packages/P4-06-product-amount-picker-qu-aware.md), [P4-09](../work-packages/P4-09-charts-rich-text.md) |
| [P5-15](../work-packages/P5-15-pages-meal-plan-sections.md) | Pages: meal plan & sections | L | opus | xhigh | B2 | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-08](../work-packages/P3-08-api-recipes.md), [P4-05](../work-packages/P4-05-entity-pickers-location-shopping-location-recipe.md) |
| [P5-16](../work-packages/P5-16-pages-chores-overview-tracking-journal-list-form.md) | Pages: chores (overview, tracking, journal, list, form, settings) | L | opus | xhigh | B3 | done | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P3-09](../work-packages/P3-09-api-chores.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md), [P4-03](../work-packages/P4-03-date-time-pickers-with-grocy-shortcuts.md), [P4-04](../work-packages/P4-04-product-picker-barcode-workflows.md), [P4-12](../work-packages/P4-12-chore-battery-calendar-cards.md) |
| [P5-17](../work-packages/P5-17-pages-batteries-overview-tracking-journal-list-f.md) | Pages: batteries (overview, tracking, journal, list, form, settings) | M | — | — | dropped | abandoned | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md) |
| [P5-18](../work-packages/P5-18-pages-tasks-task-form-categories-settings.md) | Pages: tasks, task form, categories, settings | M | — | — | dropped | abandoned | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md) |
| [P5-19](../work-packages/P5-19-pages-equipment.md) | Pages: equipment | S | — | — | dropped | abandoned | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md) |
| [P5-20](../work-packages/P5-20-page-calendar.md) | Page: calendar | M | — | — | dropped | abandoned | [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md) |

Dropped and merged WPs keep their row with status `abandoned` ([ADR-011](../decisions/ADR-011-scope-reduction.md)).
<!-- mp:generated:end -->

## Dependency graph (within and into this phase)

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Live and done WPs of this phase; arrows come from dependencies (split parents are expanded to their sub-WPs).

```mermaid
flowchart LR
  P5_01["P5-01<br/>Pages: login, about"]:::done
  P5_02["P5-02<br/>Pages: users, permissions, sessions, use"]:::done
  P5_04["P5-04<br/>Pages: locations, shopping locations, pr"]:::done
  P5_05["P5-05<br/>Pages: products list & product barcode f"]:::done
  P5_06["P5-06<br/>Page: product form"]:::done
  P5_07["P5-07<br/>Pages: stock overview, stock entries, en"]:::done
  P5_08["P5-08<br/>Page: purchase"]:::done
  P5_09["P5-09<br/>Page: consume"]:::done
  P5_10["P5-10<br/>Pages: transfer & inventory"]:::done
  P5_11["P5-11<br/>Pages: stock journal, journal summary, s"]:::done
  P5_12["P5-12<br/>Pages: shopping list, list form, item fo"]:::done
  P5_13["P5-13<br/>Page: recipes overview"]:::done
  P5_14["P5-14<br/>Pages: recipe form, ingredient form, rec"]:::done
  P5_15["P5-15<br/>Pages: meal plan & sections"]:::done
  P5_16["P5-16<br/>Pages: chores (overview, tracking, journ"]:::done
  P4_11 --> P5_01
  P1_09 --> P5_01
  P2_21 --> P5_01
  FIX_001 --> P5_01
  P4_11 --> P5_02
  P2_01 --> P5_02
  P4_01 --> P5_02
  FIX_001 --> P5_02
  P4_11 --> P5_04
  P3_02 --> P5_04
  P4_01 --> P5_04
  FIX_001 --> P5_04
  P4_11 --> P5_05
  P3_02 --> P5_05
  P3_05 --> P5_05
  P4_06 --> P5_05
  FIX_001 --> P5_05
  P4_11 --> P5_06
  P3_02 --> P5_06
  P4_05 --> P5_06
  P4_06 --> P5_06
  P4_09 --> P5_06
  FIX_001 --> P5_06
  P4_11 --> P5_07
  P3_04 --> P5_07
  P3_05 --> P5_07
  P2_09 --> P5_07
  P4_04 --> P5_07
  P4_07 --> P5_07
  FIX_001 --> P5_07
  P4_11 --> P5_08
  P4_03 --> P5_08
  P4_04 --> P5_08
  P4_06 --> P5_08
  P4_07 --> P5_08
  P3_05 --> P5_08
  P2_09 --> P5_08
  FIX_001 --> P5_08
  P4_11 --> P5_09
  P4_04 --> P5_09
  P4_06 --> P5_09
  P4_07 --> P5_09
  P3_05 --> P5_09
  FIX_001 --> P5_09
  P4_11 --> P5_10
  P4_03 --> P5_10
  P4_04 --> P5_10
  P4_06 --> P5_10
  P4_07 --> P5_10
  P3_05 --> P5_10
  FIX_001 --> P5_10
  P4_11 --> P5_11
  P3_04 --> P5_11
  P3_05 --> P5_11
  P4_09 --> P5_11
  FIX_001 --> P5_11
  P4_11 --> P5_12
  P2_09 --> P5_12
  P4_04 --> P5_12
  P4_06 --> P5_12
  P4_07 --> P5_12
  FIX_001 --> P5_12
  P4_11 --> P5_13
  P3_08 --> P5_13
  P3_02 --> P5_13
  P4_09 --> P5_13
  P4_11 --> P5_14
  P3_08 --> P5_14
  P3_02 --> P5_14
  P2_18 --> P5_14
  P4_04 --> P5_14
  P4_06 --> P5_14
  P4_09 --> P5_14
  P4_11 --> P5_15
  P3_02 --> P5_15
  P3_08 --> P5_15
  P4_05 --> P5_15
  P4_11 --> P5_16
  P3_09 --> P5_16
  P3_02 --> P5_16
  P4_03 --> P5_16
  P4_04 --> P5_16
  P4_12 --> P5_16
  classDef done fill:#d4edda,stroke:#5a5;
```
<!-- mp:generated:end -->
