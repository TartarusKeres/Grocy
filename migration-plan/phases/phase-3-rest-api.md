# Phase 3 – REST API (compatibility layer)

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Implement all 89 `/api/*` operations as Next.js route handlers that are behaviourally identical to the legacy API (paths, methods, status codes, JSON shapes, errors, auth, CORS).

## Entry criteria

Per work package: its domain WP(s) from Phase 2 done, plus P1-08, P1-12, P0-03.

## Exit criteria

All contract scenarios pass against the Next.js app; the entity matrix (P3-12) passes.

## Work packages

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
| WP | Title | Size | Model | Effort | Release | Status | Depends on |
|---|---|---|---|---|---|---|---|
| [P3-01](../work-packages/P3-01-api-system-openapi.md) | API: system & OpenAPI (merged into P2-21) | S | — | — | dropped | abandoned | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) | API: generic entity endpoints (/objects) | M | opus | xhigh | base | done | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P1-07](../work-packages/P1-07-generic-query-engine-legacy-query-order-limit-of.md) |
| [P3-03](../work-packages/P3-03-api-users-user-settings.md) | API: users & user settings (merged into P2-01) | M | — | — | dropped | abandoned | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) | API: stock reads & stock entry | M | opus | xhigh | base | done | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-05](../work-packages/P2-05-stock-current-stock-read-models-queries.md), [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md), [P2-07](../work-packages/P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-19a](../work-packages/P2-19a-grocycode-parse-format.md) |
| [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) | API: stock bookings, undo, merge, copy | M | opus | xhigh | base | done | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-04](../work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md), [P2-07](../work-packages/P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-08](../work-packages/P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P2-19a](../work-packages/P2-19a-grocycode-parse-format.md) |
| [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) | API: external barcode lookup | S | opus | xhigh | B4 | done | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-17](../work-packages/P2-17-external-barcode-lookup-plugins.md) |
| [P3-07](../work-packages/P3-07-api-shopping-list.md) | API: shopping list (merged into P2-09) | S | — | — | dropped | abandoned | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| [P3-08](../work-packages/P3-08-api-recipes.md) | API: recipes | S | opus | xhigh | B2 | done | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-11](../work-packages/P2-11-recipes-operations.md) |
| [P3-09](../work-packages/P3-09-api-chores.md) | API: chores | S | opus | xhigh | B3 | done | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-13](../work-packages/P2-13-chores.md) |
| [P3-10](../work-packages/P3-10-api-batteries-tasks.md) | API: batteries & tasks | S | — | — | dropped | abandoned | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| [P3-11](../work-packages/P3-11-api-files.md) | API: files (merged into P2-18) | S | — | — | dropped | abandoned | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| [P3-12](../work-packages/P3-12-api-entity-matrix-permission-matrix-contract-cov.md) | API: entity matrix & permission matrix contract coverage | M | — | — | dropped | abandoned | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| [P3-13](../work-packages/P3-13-api-calendar-ical.md) | API: calendar (iCal) | S | — | — | dropped | abandoned | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |

Dropped and merged WPs keep their row with status `abandoned` ([ADR-011](../decisions/ADR-011-scope-reduction.md)).
<!-- mp:generated:end -->

## Dependency graph (within and into this phase)

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Live and done WPs of this phase; arrows come from dependencies (split parents are expanded to their sub-WPs).

```mermaid
flowchart LR
  P3_02["P3-02<br/>API: generic entity endpoints (/objects)"]:::done
  P3_04["P3-04<br/>API: stock reads & stock entry"]:::done
  P3_05["P3-05<br/>API: stock bookings, undo, merge, copy"]:::done
  P3_06["P3-06<br/>API: external barcode lookup"]:::done
  P3_08["P3-08<br/>API: recipes"]:::done
  P3_09["P3-09<br/>API: chores"]:::done
  P1_08 --> P3_02
  P1_12 --> P3_02
  P1_07 --> P3_02
  P1_08 --> P3_04
  P1_12 --> P3_04
  P2_05 --> P3_04
  P2_06 --> P3_04
  P2_07 --> P3_04
  P2_19a --> P3_04
  P1_08 --> P3_05
  P1_12 --> P3_05
  P2_04 --> P3_05
  P2_07 --> P3_05
  P2_08 --> P3_05
  P2_19a --> P3_05
  P1_08 --> P3_06
  P1_12 --> P3_06
  P2_17 --> P3_06
  P1_08 --> P3_08
  P1_12 --> P3_08
  P2_11 --> P3_08
  P1_08 --> P3_09
  P1_12 --> P3_09
  P2_13 --> P3_09
  classDef done fill:#d4edda,stroke:#5a5;
```
<!-- mp:generated:end -->
