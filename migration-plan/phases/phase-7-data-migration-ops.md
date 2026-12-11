# Phase 7 – Data migration & operations

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Let existing installs move over: SQLite -> MongoDB importer, config.php conversion, Docker images/compose with a MongoDB replica set, backups, documentation.

## Entry criteria

See each WP.

## Exit criteria

A real legacy `data/` directory can be imported and served by the new stack with one documented procedure.

## Work packages

| WP | Title | Size | Depends on |
|---|---|---|---|
| [P7-01](../work-packages/P7-01-sqlite-mongodb-importer.md) | SQLite -> MongoDB importer | L | [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-03](../work-packages/P2-03-quantity-units-conversion-engine.md), [P2-06](../work-packages/P2-06-stock-history-prices-journals-caches.md), [P2-18](../work-packages/P2-18-files-image-processing.md), [P2-21](../work-packages/P2-21-system-info-changelog-fresh-install-bootstrap.md) |
| [P7-02](../work-packages/P7-02-config-php-conversion-settings-compatibility.md) | config.php conversion & settings compatibility | S | [P1-03](../work-packages/P1-03-configuration-feature-flags-clock-logging.md) |
| [P7-03](../work-packages/P7-03-docker-compose-backups-upgrades.md) | Docker, compose, backups & upgrades | M | [P1-01](../work-packages/P1-01-scaffold-web-next-js-typescript-tooling-ci.md), [P1-04](../work-packages/P1-04-mongodb-data-layer-core-connection-ids-transacti.md), [P7-01](../work-packages/P7-01-sqlite-mongodb-importer.md) |
| [P7-04](../work-packages/P7-04-documentation-admin-developer.md) | Documentation (admin & developer) | M | [P7-01](../work-packages/P7-01-sqlite-mongodb-importer.md), [P7-02](../work-packages/P7-02-config-php-conversion-settings-compatibility.md), [P7-03](../work-packages/P7-03-docker-compose-backups-upgrades.md), [P2-17](../work-packages/P2-17-external-barcode-lookup-plugins.md) |

## Dependency graph (within and into this phase)

```mermaid
flowchart LR
  P7_01["P7-01<br/>SQLite -> MongoDB importer"]
  P7_02["P7-02<br/>config.php conversion & settings compati"]
  P7_03["P7-03<br/>Docker, compose, backups & upgrades"]
  P7_04["P7-04<br/>Documentation (admin & developer)"]
  P1_12 --> P7_01
  P2_03 --> P7_01
  P2_06 --> P7_01
  P2_18 --> P7_01
  P2_21 --> P7_01
  P1_03 --> P7_02
  P1_01 --> P7_03
  P1_04 --> P7_03
  P7_01 --> P7_03
  P7_01 --> P7_04
  P7_02 --> P7_04
  P7_03 --> P7_04
  P2_17 --> P7_04
  P1_01(["P1-01"]):::ext
  P1_03(["P1-03"]):::ext
  P1_04(["P1-04"]):::ext
  P1_12(["P1-12"]):::ext
  P2_03(["P2-03"]):::ext
  P2_06(["P2-06"]):::ext
  P2_17(["P2-17"]):::ext
  P2_18(["P2-18"]):::ext
  P2_21(["P2-21"]):::ext
  classDef ext fill:#eee,stroke:#999,color:#555
```
