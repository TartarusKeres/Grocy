# Phase 2 – Domain core (server)

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Port the business logic that lives in SQLite views (45), triggers (58) and PHP services (18) to TypeScript on MongoDB. One read model file per legacy view, one hook file per legacy trigger, services per domain.

## Entry criteria

GATE-1 approved; P1-09, P1-10, P1-12 done.

## Exit criteria

Every read model passes its parity test against all fixture snapshots; every hook passes its trigger-parity test against the SQLite oracle; every service method in reference/services.md is implemented and unit-tested.

## Work packages

| WP | Title | Size | Depends on |
|---|---|---|---|
| [P2-01](../work-packages/P2-01-users-user-settings-permission-administration.md) | Users, user settings & permission administration | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| [P2-02](../work-packages/P2-02-userfields-user-entities-user-objects.md) | Userfields, user entities & user objects | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) | Quantity units & conversion engine | L | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) | Products & barcodes (integrity rules, merge, copy) | L | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md) |
| [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) | Stock: current stock read models & queries | L | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md), [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) | Stock: history, prices, journals & caches | L | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| [P2-07](../work-packages/P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md) | Stock bookings I: purchase/add, inventory, edit entry, compact | L | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-02](../work-packages/P2-02-userfields-user-entities-user-objects.md), [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md), [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md) |
| [P2-08](../work-packages/P2-08-stock-bookings-ii-consume-open-transfer-undo.md) | Stock bookings II: consume, open, transfer, undo | L | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-07](../work-packages/P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-09](../work-packages/P2-09-shopping-lists.md) |
| [P2-09](../work-packages/P2-09-shopping-lists.md) | Shopping lists | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md), [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md) |
| [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) | Recipes: resolution read models & integrity | L | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md), [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md), [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md), [P2-09](../work-packages/P2-09-shopping-lists.md) |
| [P2-11](../work-packages/P2-11-recipes-operations.md) | Recipes: operations | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-08](../work-packages/P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P2-09](../work-packages/P2-09-shopping-lists.md), [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| [P2-12](../work-packages/P2-12-meal-plan.md) | Meal plan | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-10](../work-packages/P2-10-recipes-resolution-read-models-integrity.md) |
| [P2-13](../work-packages/P2-13-chores.md) | Chores | L | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-01](../work-packages/P2-01-users-user-settings-permission-administration.md), [P2-08](../work-packages/P2-08-stock-bookings-ii-consume-open-transfer-undo.md) |
| [P2-14](../work-packages/P2-14-batteries.md) | Batteries | S | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| [P2-15](../work-packages/P2-15-tasks-equipment.md) | Tasks & equipment | S | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| [P2-16](../work-packages/P2-16-calendar-events-ical.md) | Calendar events & iCal | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md), [P2-12](../work-packages/P2-12-meal-plan.md), [P2-13](../work-packages/P2-13-chores.md), [P2-14](../work-packages/P2-14-batteries.md), [P2-15](../work-packages/P2-15-tasks-equipment.md) |
| [P2-17](../work-packages/P2-17-external-barcode-lookup-plugins.md) | External barcode lookup plugins | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| [P2-18](../work-packages/P2-18-files-image-processing.md) | Files & image processing | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| [P2-19](../work-packages/P2-19-grocycode-barcode-images.md) | Grocycode & barcode images | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| [P2-20](../work-packages/P2-20-printing-label-printer-webhook-thermal-esc-pos-p.md) | Printing: label printer webhook & thermal (ESC/POS) printer | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-09](../work-packages/P2-09-shopping-lists.md), [P2-19](../work-packages/P2-19-grocycode-barcode-images.md) |
| [P2-21](../work-packages/P2-21-system-info-changelog-fresh-install-bootstrap.md) | System info, changelog & fresh-install bootstrap | M | [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |

## Dependency graph (within and into this phase)

```mermaid
flowchart LR
  P2_01["P2-01<br/>Users, user settings & permission admini"]
  P2_02["P2-02<br/>Userfields, user entities & user objects"]
  P2_03["P2-03<br/>Quantity units & conversion engine"]
  P2_04["P2-04<br/>Products & barcodes (integrity rules, me"]
  P2_05["P2-05<br/>Stock: current stock read models & queri"]
  P2_06["P2-06<br/>Stock: history, prices, journals & cache"]
  P2_07["P2-07<br/>Stock bookings I: purchase/add, inventor"]
  P2_08["P2-08<br/>Stock bookings II: consume, open, transf"]
  P2_09["P2-09<br/>Shopping lists"]
  P2_10["P2-10<br/>Recipes: resolution read models & integr"]
  P2_11["P2-11<br/>Recipes: operations"]
  P2_12["P2-12<br/>Meal plan"]
  P2_13["P2-13<br/>Chores"]
  P2_14["P2-14<br/>Batteries"]
  P2_15["P2-15<br/>Tasks & equipment"]
  P2_16["P2-16<br/>Calendar events & iCal"]
  P2_17["P2-17<br/>External barcode lookup plugins"]
  P2_18["P2-18<br/>Files & image processing"]
  P2_19["P2-19<br/>Grocycode & barcode images"]
  P2_20["P2-20<br/>Printing: label printer webhook & therma"]
  P2_21["P2-21<br/>System info, changelog & fresh-install b"]
  GATE_1 --> P2_01
  P1_09 --> P2_01
  P1_10 --> P2_01
  P1_12 --> P2_01
  GATE_1 --> P2_02
  P1_09 --> P2_02
  P1_10 --> P2_02
  P1_12 --> P2_02
  GATE_1 --> P2_03
  P1_09 --> P2_03
  P1_10 --> P2_03
  P1_12 --> P2_03
  GATE_1 --> P2_04
  P1_09 --> P2_04
  P1_10 --> P2_04
  P1_12 --> P2_04
  P2_03 --> P2_04
  GATE_1 --> P2_05
  P1_09 --> P2_05
  P1_10 --> P2_05
  P1_12 --> P2_05
  P2_03 --> P2_05
  P2_04 --> P2_05
  GATE_1 --> P2_06
  P1_09 --> P2_06
  P1_10 --> P2_06
  P1_12 --> P2_06
  P2_05 --> P2_06
  GATE_1 --> P2_07
  P1_09 --> P2_07
  P1_10 --> P2_07
  P1_12 --> P2_07
  P2_02 --> P2_07
  P2_05 --> P2_07
  P2_06 --> P2_07
  GATE_1 --> P2_08
  P1_09 --> P2_08
  P1_10 --> P2_08
  P1_12 --> P2_08
  P2_07 --> P2_08
  P2_09 --> P2_08
  GATE_1 --> P2_09
  P1_09 --> P2_09
  P1_10 --> P2_09
  P1_12 --> P2_09
  P2_03 --> P2_09
  P2_05 --> P2_09
  GATE_1 --> P2_10
  P1_09 --> P2_10
  P1_10 --> P2_10
  P1_12 --> P2_10
  P2_03 --> P2_10
  P2_05 --> P2_10
  P2_06 --> P2_10
  P2_09 --> P2_10
  GATE_1 --> P2_11
  P1_09 --> P2_11
  P1_10 --> P2_11
  P1_12 --> P2_11
  P2_08 --> P2_11
  P2_09 --> P2_11
  P2_10 --> P2_11
  GATE_1 --> P2_12
  P1_09 --> P2_12
  P1_10 --> P2_12
  P1_12 --> P2_12
  P2_10 --> P2_12
  GATE_1 --> P2_13
  P1_09 --> P2_13
  P1_10 --> P2_13
  P1_12 --> P2_13
  P2_01 --> P2_13
  P2_08 --> P2_13
  GATE_1 --> P2_14
  P1_09 --> P2_14
  P1_10 --> P2_14
  P1_12 --> P2_14
  GATE_1 --> P2_15
  P1_09 --> P2_15
  P1_10 --> P2_15
  P1_12 --> P2_15
  GATE_1 --> P2_16
  P1_09 --> P2_16
  P1_10 --> P2_16
  P1_12 --> P2_16
  P2_05 --> P2_16
  P2_12 --> P2_16
  P2_13 --> P2_16
  P2_14 --> P2_16
  P2_15 --> P2_16
  GATE_1 --> P2_17
  P1_09 --> P2_17
  P1_10 --> P2_17
  P1_12 --> P2_17
  P2_04 --> P2_17
  GATE_1 --> P2_18
  P1_09 --> P2_18
  P1_10 --> P2_18
  P1_12 --> P2_18
  GATE_1 --> P2_19
  P1_09 --> P2_19
  P1_10 --> P2_19
  P1_12 --> P2_19
  GATE_1 --> P2_20
  P1_09 --> P2_20
  P1_10 --> P2_20
  P1_12 --> P2_20
  P2_09 --> P2_20
  P2_19 --> P2_20
  GATE_1 --> P2_21
  P1_09 --> P2_21
  P1_10 --> P2_21
  P1_12 --> P2_21
  GATE_1(["GATE-1"]):::ext
  P1_09(["P1-09"]):::ext
  P1_10(["P1-10"]):::ext
  P1_12(["P1-12"]):::ext
  classDef ext fill:#eee,stroke:#999,color:#555
```

## Read model / hook ownership summary

| WP | Read models | Hooks |
|---|---|---|
| P2-01 | 1 | 0 |
| P2-02 | 1 | 4 |
| P2-03 | 3 | 11 |
| P2-04 | 4 | 15 |
| P2-05 | 10 | 5 |
| P2-06 | 9 | 4 |
| P2-07 | 0 | 0 |
| P2-08 | 0 | 0 |
| P2-09 | 2 | 3 |
| P2-10 | 4 | 8 |
| P2-11 | 0 | 0 |
| P2-12 | 1 | 4 |
| P2-13 | 5 | 3 |
| P2-14 | 1 | 1 |
| P2-15 | 1 | 0 |
| P2-16 | 0 | 0 |
| P2-17 | 0 | 0 |
| P2-18 | 0 | 0 |
| P2-19 | 0 | 0 |
| P2-20 | 0 | 0 |
| P2-21 | 0 | 0 |

Permission read models (3) are owned by P1-09.
