# Phase 7 – Data migration & operations

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Let existing installs move over: SQLite -> MongoDB importer, config.php conversion, Docker images/compose with a MongoDB replica set, backups, documentation.

## Entry criteria

See each WP.

## Exit criteria

A real legacy `data/` directory can be imported and served by the new stack with one documented procedure.

## Work packages

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
| WP | Title | Size | Model | Effort | Release | Status | Depends on |
|---|---|---|---|---|---|---|---|
| [P7-01](../work-packages/P7-01-sqlite-mongodb-importer.md) | SQLite -> MongoDB importer | L | — | — | dropped | abandoned | [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| [P7-02](../work-packages/P7-02-config-php-conversion-settings-compatibility.md) | config.php conversion & settings compatibility | S | — | — | dropped | abandoned | [P1-03](../work-packages/P1-03-configuration-feature-flags-clock-logging.md) |
| [P7-03](../work-packages/P7-03-docker-compose-backups-upgrades.md) | Docker, compose & backups | M | opus | xhigh | base | done | [P1-01](../work-packages/P1-01-scaffold-web-next-js-typescript-tooling-ci.md), [P1-04](../work-packages/P1-04-mongodb-data-layer-core-connection-ids-transacti.md) |
| [P7-04](../work-packages/P7-04-documentation-admin-developer.md) | Documentation (admin & developer) | M | — | — | — | split | [P7-03](../work-packages/P7-03-docker-compose-backups-upgrades.md) |
| [P7-04a](../work-packages/P7-04a-deployment-guide-base.md) | Deployment guide (base version) | S | opus | xhigh | base | done | [P7-03](../work-packages/P7-03-docker-compose-backups-upgrades.md) |
| [P7-04b](../work-packages/P7-04b-documentation-admin-developer.md) | Documentation (admin & developer) | S | opus | xhigh | C | done | [P7-04a](../work-packages/P7-04a-deployment-guide-base.md), [P2-17](../work-packages/P2-17-external-barcode-lookup-plugins.md) |

Dropped and merged WPs keep their row with status `abandoned` ([ADR-011](../decisions/ADR-011-scope-reduction.md)).
<!-- mp:generated:end -->

## Dependency graph (within and into this phase)

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Live and done WPs of this phase; arrows come from dependencies (split parents are expanded to their sub-WPs).

```mermaid
flowchart LR
  P7_03["P7-03<br/>Docker, compose & backups"]:::done
  P7_04a["P7-04a<br/>Deployment guide (base version)"]:::done
  P7_04b["P7-04b<br/>Documentation (admin & developer)"]:::done
  P1_01 --> P7_03
  P1_04 --> P7_03
  P7_03 --> P7_04a
  P7_04a --> P7_04b
  P2_17 --> P7_04b
  classDef done fill:#d4edda,stroke:#5a5;
```
<!-- mp:generated:end -->
