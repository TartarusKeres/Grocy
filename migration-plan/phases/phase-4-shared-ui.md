# Phase 4 – Shared UI components

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Build the Grocy-specific component library on top of shadcn/ui (data table, form kit, date pickers, pickers, cards, userfields, charts, rich text, barcode scanner) and the page templates every page must use.

## Entry criteria

P1-13 and P1-11 done (some components also need specific Phase 3 endpoints, see each WP).

## Exit criteria

All components exist with unit tests and a gallery entry; page templates documented in architecture/ui-guidelines.md.

## Work packages

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
| WP | Title | Size | Model | Effort | Release | Status | Depends on |
|---|---|---|---|---|---|---|---|
| [P4-01](../work-packages/P4-01-datatable-component-replaces-datatables-net.md) | DataTable component (replaces DataTables.net) | L | opus | xhigh | base | done | [P1-13](../work-packages/P1-13-design-system-application-shell.md), [P1-11](../work-packages/P1-11-typed-api-client-openapi-types-fetch-client-tans.md) |
| [P4-02](../work-packages/P4-02-form-kit-number-input.md) | Form kit & number input | M | opus | xhigh | base | done | [P1-13](../work-packages/P1-13-design-system-application-shell.md) |
| [P4-03](../work-packages/P4-03-date-time-pickers-with-grocy-shortcuts.md) | Date/time pickers with Grocy shortcuts | M | opus | xhigh | base | done | [P4-02](../work-packages/P4-02-form-kit-number-input.md) |
| [P4-04](../work-packages/P4-04-product-picker-barcode-workflows.md) | Product picker & barcode workflows | L | opus | xhigh | base | done | [P4-02](../work-packages/P4-02-form-kit-number-input.md), [P2-19a](../work-packages/P2-19a-grocycode-parse-format.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| [P4-05](../work-packages/P4-05-entity-pickers-location-shopping-location-recipe.md) | Entity pickers (location, shopping location, recipe, user) | S | opus | xhigh | base | done | [P4-02](../work-packages/P4-02-form-kit-number-input.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| [P4-06](../work-packages/P4-06-product-amount-picker-qu-aware.md) | Product amount picker (QU aware) | M | opus | xhigh | base | done | [P4-02](../work-packages/P4-02-form-kit-number-input.md), [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| [P4-07](../work-packages/P4-07-product-card.md) | Product card | M | opus | xhigh | base | done | [P4-09](../work-packages/P4-09-charts-rich-text.md), [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md) |
| [P4-08](../work-packages/P4-08-userfields-form-display-components.md) | Userfields form & display components | M | — | — | dropped | abandoned | [P4-02](../work-packages/P4-02-form-kit-number-input.md) |
| [P4-09](../work-packages/P4-09-charts-rich-text.md) | Charts & rich text | M | opus | xhigh | base | done | [P1-13](../work-packages/P1-13-design-system-application-shell.md) |
| [P4-10](../work-packages/P4-10-camera-barcode-scanner.md) | Camera barcode scanner & barcode extras in the product picker | M | opus | xhigh | B4 | done | [P1-13](../work-packages/P1-13-design-system-application-shell.md), [P4-04](../work-packages/P4-04-product-picker-barcode-workflows.md), [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md), [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) |
| [P4-11](../work-packages/P4-11-page-templates-ux-patterns.md) | Page templates & UX patterns | M | opus | xhigh | base | done | [P4-01](../work-packages/P4-01-datatable-component-replaces-datatables-net.md), [P4-02](../work-packages/P4-02-form-kit-number-input.md) |
| [P4-12](../work-packages/P4-12-chore-battery-calendar-cards.md) | Chore card | S | opus | xhigh | B3 | done | [P1-13](../work-packages/P1-13-design-system-application-shell.md), [P3-09](../work-packages/P3-09-api-chores.md) |

Dropped and merged WPs keep their row with status `abandoned` ([ADR-011](../decisions/ADR-011-scope-reduction.md)).
<!-- mp:generated:end -->

## Dependency graph (within and into this phase)

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Live and done WPs of this phase; arrows come from dependencies (split parents are expanded to their sub-WPs).

```mermaid
flowchart LR
  P4_01["P4-01<br/>DataTable component (replaces DataTables"]:::done
  P4_02["P4-02<br/>Form kit & number input"]:::done
  P4_03["P4-03<br/>Date/time pickers with Grocy shortcuts"]:::done
  P4_04["P4-04<br/>Product picker & barcode workflows"]:::done
  P4_05["P4-05<br/>Entity pickers (location, shopping locat"]:::done
  P4_06["P4-06<br/>Product amount picker (QU aware)"]:::done
  P4_07["P4-07<br/>Product card"]:::done
  P4_09["P4-09<br/>Charts & rich text"]:::done
  P4_10["P4-10<br/>Camera barcode scanner & barcode extras "]:::done
  P4_11["P4-11<br/>Page templates & UX patterns"]:::done
  P4_12["P4-12<br/>Chore card"]:::done
  P1_13 --> P4_01
  P1_11 --> P4_01
  P1_13 --> P4_02
  P4_02 --> P4_03
  P4_02 --> P4_04
  P2_19a --> P4_04
  P3_02 --> P4_04
  P3_04 --> P4_04
  P4_02 --> P4_05
  P3_02 --> P4_05
  P4_02 --> P4_06
  P3_02 --> P4_06
  P4_09 --> P4_07
  P3_04 --> P4_07
  P1_13 --> P4_09
  P1_13 --> P4_10
  P4_04 --> P4_10
  P4_11 --> P4_10
  P3_06 --> P4_10
  P4_01 --> P4_11
  P4_02 --> P4_11
  P1_13 --> P4_12
  P3_09 --> P4_12
  classDef done fill:#d4edda,stroke:#5a5;
```
<!-- mp:generated:end -->
