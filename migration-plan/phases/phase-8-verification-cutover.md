# Phase 8 – Verification & cutover

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Prove parity (API, E2E, performance, security, UX), get human go/no-go, then remove the PHP application.

## Entry criteria

All earlier phases done.

## Exit criteria

GATE-2 approved and P8-06 merged: the repository is a Next.js application.

## Work packages

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
| WP | Title | Size | Model | Effort | Release | Status | Depends on |
|---|---|---|---|---|---|---|---|
| [P8-01](../work-packages/P8-01-full-api-compatibility-verification.md) | Full API compatibility verification | M | — | — | dropped | abandoned | [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| [P8-02](../work-packages/P8-02-cross-domain-e2e-journeys.md) | Cross-domain E2E journeys | M | — | — | — | split | — |
| [P8-02a](../work-packages/P8-02a-e2e-journeys-base.md) | E2E journeys: base version | M | opus | xhigh | base | done | [P5-01](../work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md), [P5-02](../work-packages/P5-02-pages-users-permissions-sessions-user-settings.md), [P5-04](../work-packages/P5-04-pages-locations-shopping-locations-product-group.md), [P5-05](../work-packages/P5-05-pages-products-list-product-barcode-form.md), [P5-06](../work-packages/P5-06-page-product-form.md), [P5-07](../work-packages/P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](../work-packages/P5-08-page-purchase.md), [P5-09](../work-packages/P5-09-page-consume.md), [P5-10](../work-packages/P5-10-pages-transfer-inventory.md), [P5-11](../work-packages/P5-11-pages-stock-journal-journal-summary-spendings-re.md), [P5-12](../work-packages/P5-12-pages-shopping-list-list-form-item-form-settings.md) |
| [P8-02b](../work-packages/P8-02b-e2e-journeys-upgrades.md) | E2E journeys: upgrades | M | opus | xhigh | C | done | [P8-02a](../work-packages/P8-02a-e2e-journeys-base.md), all P5 |
| [P8-03](../work-packages/P8-03-performance-large-datasets.md) | Performance smoke check | S | opus | xhigh | C | done | all P3 |
| [P8-04](../work-packages/P8-04-security-review-permission-coverage.md) | Security review & permission coverage | M | — | — | — | split | — |
| [P8-04a](../work-packages/P8-04a-security-smoke-review-base.md) | Security smoke review: base version | M | opus | xhigh | base | done | [P3-02](../work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-04](../work-packages/P3-04-api-stock-reads-stock-entry.md), [P3-05](../work-packages/P3-05-api-stock-bookings-undo-merge-copy.md), [P2-01](../work-packages/P2-01-users-user-settings-permission-administration.md), [P2-09](../work-packages/P2-09-shopping-lists.md), [P2-21](../work-packages/P2-21-system-info-changelog-fresh-install-bootstrap.md), [P5-01](../work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md), [P5-02](../work-packages/P5-02-pages-users-permissions-sessions-user-settings.md) |
| [P8-04b](../work-packages/P8-04b-security-review-full.md) | Security review & permission coverage (full) | M | opus | xhigh | C | done | [P8-04a](../work-packages/P8-04a-security-smoke-review-base.md), all P3, all P5 |
| [P8-05](../work-packages/P8-05-ux-accessibility-responsive-review.md) | UX, accessibility & responsive review | M | opus | xhigh | C | in-progress | all P5 |
| [GATE-BASE](../work-packages/GATE-BASE-human-go-no-go-base-version.md) | Human go/no-go: base version live | S | human | — | base | todo | [P8-02a](../work-packages/P8-02a-e2e-journeys-base.md), [P8-04a](../work-packages/P8-04a-security-smoke-review-base.md), [P7-03](../work-packages/P7-03-docker-compose-backups-upgrades.md), [P7-04a](../work-packages/P7-04a-deployment-guide-base.md) |
| [GATE-2](../work-packages/GATE-2-human-go-no-go-for-cutover.md) | Human go/no-go for cutover | S | human | — | C | todo | [P8-02b](../work-packages/P8-02b-e2e-journeys-upgrades.md), [P8-03](../work-packages/P8-03-performance-large-datasets.md), [P8-04b](../work-packages/P8-04b-security-review-full.md), [P8-05](../work-packages/P8-05-ux-accessibility-responsive-review.md), [P6-01](../work-packages/P6-01-client-runtime-behaviours-web-manifest.md), [P7-04b](../work-packages/P7-04b-documentation-admin-developer.md) |
| [P8-06](../work-packages/P8-06-cutover-remove-php-relocate-shared-assets-finali.md) | Cutover: remove PHP, relocate shared assets, finalize repo | L | opus | xhigh | C | todo | [GATE-2](../work-packages/GATE-2-human-go-no-go-for-cutover.md) |

Dropped and merged WPs keep their row with status `abandoned` ([ADR-011](../decisions/ADR-011-scope-reduction.md)).
<!-- mp:generated:end -->

## Dependency graph (within and into this phase)

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Live and done WPs of this phase; arrows come from dependencies (split parents are expanded to their sub-WPs).

```mermaid
flowchart LR
  P8_02a["P8-02a<br/>E2E journeys: base version"]:::done
  P8_02b["P8-02b<br/>E2E journeys: upgrades"]:::done
  P8_03["P8-03<br/>Performance smoke check"]:::done
  P8_04a["P8-04a<br/>Security smoke review: base version"]:::done
  P8_04b["P8-04b<br/>Security review & permission coverage (f"]:::done
  P8_05["P8-05<br/>UX, accessibility & responsive review"]
  GATE_BASE["GATE-BASE<br/>Human go/no-go: base version live"]
  GATE_2["GATE-2<br/>Human go/no-go for cutover"]
  P8_06["P8-06<br/>Cutover: remove PHP, relocate shared ass"]
  P5_01 --> P8_02a
  P5_02 --> P8_02a
  P5_04 --> P8_02a
  P5_05 --> P8_02a
  P5_06 --> P8_02a
  P5_07 --> P8_02a
  P5_08 --> P8_02a
  P5_09 --> P8_02a
  P5_10 --> P8_02a
  P5_11 --> P8_02a
  P5_12 --> P8_02a
  P8_02a --> P8_02b
  P5_01 --> P8_02b
  P5_02 --> P8_02b
  P5_04 --> P8_02b
  P5_05 --> P8_02b
  P5_06 --> P8_02b
  P5_07 --> P8_02b
  P5_08 --> P8_02b
  P5_09 --> P8_02b
  P5_10 --> P8_02b
  P5_11 --> P8_02b
  P5_12 --> P8_02b
  P5_13 --> P8_02b
  P5_14 --> P8_02b
  P5_15 --> P8_02b
  P5_16 --> P8_02b
  P3_02 --> P8_03
  P3_04 --> P8_03
  P3_05 --> P8_03
  P3_06 --> P8_03
  P3_08 --> P8_03
  P3_09 --> P8_03
  P3_02 --> P8_04a
  P3_04 --> P8_04a
  P3_05 --> P8_04a
  P2_01 --> P8_04a
  P2_09 --> P8_04a
  P2_21 --> P8_04a
  P5_01 --> P8_04a
  P5_02 --> P8_04a
  P8_04a --> P8_04b
  P3_02 --> P8_04b
  P3_04 --> P8_04b
  P3_05 --> P8_04b
  P3_06 --> P8_04b
  P3_08 --> P8_04b
  P3_09 --> P8_04b
  P5_01 --> P8_04b
  P5_02 --> P8_04b
  P5_04 --> P8_04b
  P5_05 --> P8_04b
  P5_06 --> P8_04b
  P5_07 --> P8_04b
  P5_08 --> P8_04b
  P5_09 --> P8_04b
  P5_10 --> P8_04b
  P5_11 --> P8_04b
  P5_12 --> P8_04b
  P5_13 --> P8_04b
  P5_14 --> P8_04b
  P5_15 --> P8_04b
  P5_16 --> P8_04b
  P5_01 --> P8_05
  P5_02 --> P8_05
  P5_04 --> P8_05
  P5_05 --> P8_05
  P5_06 --> P8_05
  P5_07 --> P8_05
  P5_08 --> P8_05
  P5_09 --> P8_05
  P5_10 --> P8_05
  P5_11 --> P8_05
  P5_12 --> P8_05
  P5_13 --> P8_05
  P5_14 --> P8_05
  P5_15 --> P8_05
  P5_16 --> P8_05
  P8_02a --> GATE_BASE
  P8_04a --> GATE_BASE
  P7_03 --> GATE_BASE
  P7_04a --> GATE_BASE
  P8_02b --> GATE_2
  P8_03 --> GATE_2
  P8_04b --> GATE_2
  P8_05 --> GATE_2
  P6_01 --> GATE_2
  P7_04b --> GATE_2
  GATE_2 --> P8_06
  classDef done fill:#d4edda,stroke:#5a5;
```
<!-- mp:generated:end -->
