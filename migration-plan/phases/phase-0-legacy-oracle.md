# Phase 0 – Legacy oracle

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Make the legacy PHP app runnable, deterministic and recordable, so every later work package can verify parity against real legacy behaviour instead of guessing.

## Entry criteria

None. Can start immediately, in parallel with Phase 1.

## Exit criteria

Legacy runner starts with a frozen clock; fixture datasets and their table/view snapshots are committed; the contract harness can record and verify a sample scenario.

## Work packages

| WP | Title | Size | Depends on |
|---|---|---|---|
| [P0-01](../work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md) | Legacy runner (PHP app, deterministic clock) | M | — |
| [P0-02](../work-packages/P0-02-fixture-datasets-snapshots.md) | Fixture datasets & snapshots | L | [P0-01](../work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md) |
| [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md) | Contract test harness (record & verify) | M | [P0-01](../work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md) |
| [P0-04](../work-packages/P0-04-legacy-ui-capture-screenshots-behaviour-notes.md) | Legacy UI capture (screenshots & behaviour notes) | M | [P0-01](../work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md), [P0-02](../work-packages/P0-02-fixture-datasets-snapshots.md) |

## Dependency graph (within and into this phase)

```mermaid
flowchart LR
  P0_01["P0-01<br/>Legacy runner (PHP app, deterministic cl"]
  P0_02["P0-02<br/>Fixture datasets & snapshots"]
  P0_03["P0-03<br/>Contract test harness (record & verify)"]
  P0_04["P0-04<br/>Legacy UI capture (screenshots & behavio"]
  P0_01 --> P0_02
  P0_01 --> P0_03
  P0_01 --> P0_04
  P0_02 --> P0_04
  classDef ext fill:#eee,stroke:#999,color:#555
```
