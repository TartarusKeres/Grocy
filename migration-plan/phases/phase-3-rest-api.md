# Phase 3 – REST API (compatibility layer)

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Implement all 89 `/api/*` operations as Next.js route handlers that are behaviourally identical to the legacy API (paths, methods, status codes, JSON shapes, errors, auth, CORS).

## Entry criteria

Per work package: its domain WP(s) from Phase 2 done, plus P1-08, P1-12, P0-03.

## Exit criteria

All contract scenarios pass against the Next.js app; the entity matrix (P3-12) passes.

## Work packages

| WP | Title | Size | Depends on |
|---|---|---|---|
| [P3-01](../work-packages/P3-01-api-system-openapi.md) | API: system & OpenAPI | S | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-21](../work-packages/P2-21-system-info-changelog-fresh-install-bootstrap.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md) |
| [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) | API: generic entity endpoints (/objects, /userfields) | L | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-02](../work-packages/P2-02-userfields-user-entities-user-objects.md), [P1-07](../work-packages/P1-07-generic-query-engine-legacy-query-order-limit-of.md) |
| [P3-03](../work-packages/P3-03-api-users-user-settings.md) | API: users & user settings | M | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-01](../work-packages/P2-01-users-user-settings-permission-administration.md) |
| [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) | API: stock reads & stock entry | M | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md), [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md), [P2-07](../work-packages/P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-19](../work-packages/P2-19-grocycode-barcode-images.md) |
| [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) | API: stock bookings, undo, merge, copy | L | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md), [P2-07](../work-packages/P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-08](../work-packages/P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P2-19](../work-packages/P2-19-grocycode-barcode-images.md) |
| [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) | API: printing & external barcode lookup | M | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-17](../work-packages/P2-17-external-barcode-lookup-plugins.md), [P2-20](../work-packages/P2-20-printing-label-printer-webhook-thermal-esc-pos-p.md) |
| [P3-07](../work-packages/P3-07-api-shopping-list.md) | API: shopping list | S | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-09](../work-packages/P2-09-shopping-lists.md) |
| [P3-08](../work-packages/P3-08-api-recipes.md) | API: recipes | S | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-11](../work-packages/P2-11-recipes-operations.md) |
| [P3-09](../work-packages/P3-09-api-chores.md) | API: chores | S | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-13](../work-packages/P2-13-chores.md) |
| [P3-10](../work-packages/P3-10-api-batteries-tasks.md) | API: batteries & tasks | S | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-14](../work-packages/P2-14-batteries.md), [P2-15](../work-packages/P2-15-tasks-equipment.md) |
| [P3-11](../work-packages/P3-11-api-files.md) | API: files | S | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-18](../work-packages/P2-18-files-image-processing.md) |
| [P3-12](../work-packages/P3-12-api-entity-matrix-permission-matrix-contract-cov.md) | API: entity matrix & permission matrix contract coverage | M | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md), all P2 |
| [P3-13](../work-packages/P3-13-api-calendar-ical.md) | API: calendar (iCal) | S | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md), [P2-16](../work-packages/P2-16-calendar-events-ical.md) |

## Dependency graph (within and into this phase)

```mermaid
flowchart LR
  P3_01["P3-01<br/>API: system & OpenAPI"]
  P3_02["P3-02<br/>API: generic entity endpoints (/objects,"]
  P3_03["P3-03<br/>API: users & user settings"]
  P3_04["P3-04<br/>API: stock reads & stock entry"]
  P3_05["P3-05<br/>API: stock bookings, undo, merge, copy"]
  P3_06["P3-06<br/>API: printing & external barcode lookup"]
  P3_07["P3-07<br/>API: shopping list"]
  P3_08["P3-08<br/>API: recipes"]
  P3_09["P3-09<br/>API: chores"]
  P3_10["P3-10<br/>API: batteries & tasks"]
  P3_11["P3-11<br/>API: files"]
  P3_12["P3-12<br/>API: entity matrix & permission matrix c"]
  P3_13["P3-13<br/>API: calendar (iCal)"]
  P1_08 --> P3_01
  P1_12 --> P3_01
  P0_03 --> P3_01
  P2_21 --> P3_01
  P1_10 --> P3_01
  P1_08 --> P3_02
  P1_12 --> P3_02
  P0_03 --> P3_02
  P2_02 --> P3_02
  P1_07 --> P3_02
  P1_08 --> P3_03
  P1_12 --> P3_03
  P0_03 --> P3_03
  P2_01 --> P3_03
  P1_08 --> P3_04
  P1_12 --> P3_04
  P0_03 --> P3_04
  P2_05 --> P3_04
  P2_06 --> P3_04
  P2_07 --> P3_04
  P2_19 --> P3_04
  P1_08 --> P3_05
  P1_12 --> P3_05
  P0_03 --> P3_05
  P2_04 --> P3_05
  P2_07 --> P3_05
  P2_08 --> P3_05
  P2_19 --> P3_05
  P1_08 --> P3_06
  P1_12 --> P3_06
  P0_03 --> P3_06
  P2_17 --> P3_06
  P2_20 --> P3_06
  P1_08 --> P3_07
  P1_12 --> P3_07
  P0_03 --> P3_07
  P2_09 --> P3_07
  P1_08 --> P3_08
  P1_12 --> P3_08
  P0_03 --> P3_08
  P2_11 --> P3_08
  P1_08 --> P3_09
  P1_12 --> P3_09
  P0_03 --> P3_09
  P2_13 --> P3_09
  P1_08 --> P3_10
  P1_12 --> P3_10
  P0_03 --> P3_10
  P2_14 --> P3_10
  P2_15 --> P3_10
  P1_08 --> P3_11
  P1_12 --> P3_11
  P0_03 --> P3_11
  P2_18 --> P3_11
  P1_08 --> P3_12
  P1_12 --> P3_12
  P0_03 --> P3_12
  P3_02 --> P3_12
  all_P2 --> P3_12
  P1_08 --> P3_13
  P1_12 --> P3_13
  P0_03 --> P3_13
  P2_16 --> P3_13
  P0_03(["P0-03"]):::ext
  P1_07(["P1-07"]):::ext
  P1_08(["P1-08"]):::ext
  P1_10(["P1-10"]):::ext
  P1_12(["P1-12"]):::ext
  P2_01(["P2-01"]):::ext
  P2_02(["P2-02"]):::ext
  P2_04(["P2-04"]):::ext
  P2_05(["P2-05"]):::ext
  P2_06(["P2-06"]):::ext
  P2_07(["P2-07"]):::ext
  P2_08(["P2-08"]):::ext
  P2_09(["P2-09"]):::ext
  P2_11(["P2-11"]):::ext
  P2_13(["P2-13"]):::ext
  P2_14(["P2-14"]):::ext
  P2_15(["P2-15"]):::ext
  P2_16(["P2-16"]):::ext
  P2_17(["P2-17"]):::ext
  P2_18(["P2-18"]):::ext
  P2_19(["P2-19"]):::ext
  P2_20(["P2-20"]):::ext
  P2_21(["P2-21"]):::ext
  all_P2(["all P2"]):::ext
  classDef ext fill:#eee,stroke:#999,color:#555
```
