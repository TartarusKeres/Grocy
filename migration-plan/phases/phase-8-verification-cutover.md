# Phase 8 – Verification & cutover

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Prove parity (API, E2E, performance, security, UX), get human go/no-go, then remove the PHP application.

## Entry criteria

All earlier phases done.

## Exit criteria

GATE-2 approved and P8-06 merged: the repository is a Next.js application.

## Work packages

| WP | Title | Size | Depends on |
|---|---|---|---|
| [P8-01](../work-packages/P8-01-full-api-compatibility-verification.md) | Full API compatibility verification | M | all P3 |
| [P8-02](../work-packages/P8-02-cross-domain-e2e-journeys.md) | Cross-domain E2E journeys | M | all P5 |
| [P8-03](../work-packages/P8-03-performance-large-datasets.md) | Performance & large datasets | M | [P7-01](../work-packages/P7-01-sqlite-mongodb-importer.md), all P3 |
| [P8-04](../work-packages/P8-04-security-review-permission-coverage.md) | Security review & permission coverage | M | all P3, all P5 |
| [P8-05](../work-packages/P8-05-ux-accessibility-responsive-review.md) | UX, accessibility & responsive review | M | all P5 |
| [GATE-2](../work-packages/GATE-2-human-go-no-go-for-cutover.md) | Human go/no-go for cutover | S | [P8-01](../work-packages/P8-01-full-api-compatibility-verification.md), [P8-02](../work-packages/P8-02-cross-domain-e2e-journeys.md), [P8-03](../work-packages/P8-03-performance-large-datasets.md), [P8-04](../work-packages/P8-04-security-review-permission-coverage.md), [P8-05](../work-packages/P8-05-ux-accessibility-responsive-review.md), [P6-01](../work-packages/P6-01-client-runtime-behaviours-web-manifest.md), [P6-02](../work-packages/P6-02-ldap-authentication-provider.md), [P6-03](../work-packages/P6-03-demo-mode-demo-data-generator.md), [P7-01](../work-packages/P7-01-sqlite-mongodb-importer.md), [P7-02](../work-packages/P7-02-config-php-conversion-settings-compatibility.md), [P7-03](../work-packages/P7-03-docker-compose-backups-upgrades.md), [P7-04](../work-packages/P7-04-documentation-admin-developer.md) |
| [P8-06](../work-packages/P8-06-cutover-remove-php-relocate-shared-assets-finali.md) | Cutover: remove PHP, relocate shared assets, finalize repo | L | [GATE-2](../work-packages/GATE-2-human-go-no-go-for-cutover.md) |

## Dependency graph (within and into this phase)

```mermaid
flowchart LR
  P8_01["P8-01<br/>Full API compatibility verification"]
  P8_02["P8-02<br/>Cross-domain E2E journeys"]
  P8_03["P8-03<br/>Performance & large datasets"]
  P8_04["P8-04<br/>Security review & permission coverage"]
  P8_05["P8-05<br/>UX, accessibility & responsive review"]
  GATE_2["GATE-2<br/>Human go/no-go for cutover"]
  P8_06["P8-06<br/>Cutover: remove PHP, relocate shared ass"]
  all_P3 --> P8_01
  all_P5 --> P8_02
  P7_01 --> P8_03
  all_P3 --> P8_03
  all_P3 --> P8_04
  all_P5 --> P8_04
  all_P5 --> P8_05
  P8_01 --> GATE_2
  P8_02 --> GATE_2
  P8_03 --> GATE_2
  P8_04 --> GATE_2
  P8_05 --> GATE_2
  P6_01 --> GATE_2
  P6_02 --> GATE_2
  P6_03 --> GATE_2
  P7_01 --> GATE_2
  P7_02 --> GATE_2
  P7_03 --> GATE_2
  P7_04 --> GATE_2
  GATE_2 --> P8_06
  P6_01(["P6-01"]):::ext
  P6_02(["P6-02"]):::ext
  P6_03(["P6-03"]):::ext
  P7_01(["P7-01"]):::ext
  P7_02(["P7-02"]):::ext
  P7_03(["P7-03"]):::ext
  P7_04(["P7-04"]):::ext
  all_P3(["all P3"]):::ext
  all_P5(["all P5"]):::ext
  classDef ext fill:#eee,stroke:#999,color:#555
```
