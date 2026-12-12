# Phase 0 – Legacy oracle

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Make the legacy PHP app runnable, deterministic and recordable, so every later work package can verify parity against real legacy behaviour instead of guessing.

## Entry criteria

None. Can start immediately, in parallel with Phase 1.

## Exit criteria

Legacy runner starts with a frozen clock; fixture datasets and their table/view snapshots are committed; the contract harness can record and verify a sample scenario.

## Work packages

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
| WP | Title | Size | Model | Effort | Release | Status | Depends on |
|---|---|---|---|---|---|---|---|
| [P0-01](../work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md) | Legacy runner (PHP app, deterministic clock) | M | — | — | base | done | — |
| [P0-02](../work-packages/P0-02-fixture-datasets-snapshots.md) | Fixture datasets & snapshots | L | — | — | base | done | [P0-01](../work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md) |
| [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md) | Contract test harness (record & verify) | M | — | — | base | done | [P0-01](../work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md) |
| [P0-04](../work-packages/P0-04-legacy-ui-capture-screenshots-behaviour-notes.md) | Legacy UI capture (screenshots & behaviour notes) | M | — | — | — | split | [P0-01](../work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md), [P0-02](../work-packages/P0-02-fixture-datasets-snapshots.md) |
| [P0-04a](../work-packages/P0-04a-legacy-ui-capture-base-pages.md) | Legacy UI capture: base-version pages (text notes, few screenshots) | M | haiku | medium | base | done | [P0-01](../work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md), [P0-02](../work-packages/P0-02-fixture-datasets-snapshots.md) |
| [P0-04b](../work-packages/P0-04b-legacy-ui-capture-upgrade-pages.md) | Legacy UI capture: upgrade pages | S | haiku | medium | B1 | done | [P0-04a](../work-packages/P0-04a-legacy-ui-capture-base-pages.md) |

Dropped and merged WPs keep their row with status `abandoned` ([ADR-011](../decisions/ADR-011-scope-reduction.md)).
<!-- mp:generated:end -->

## Dependency graph (within and into this phase)

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Live and done WPs of this phase; arrows come from dependencies (split parents are expanded to their sub-WPs).

```mermaid
flowchart LR
  P0_01["P0-01<br/>Legacy runner (PHP app, deterministic cl"]:::done
  P0_02["P0-02<br/>Fixture datasets & snapshots"]:::done
  P0_03["P0-03<br/>Contract test harness (record & verify)"]:::done
  P0_04a["P0-04a<br/>Legacy UI capture: base-version pages (t"]:::done
  P0_04b["P0-04b<br/>Legacy UI capture: upgrade pages"]:::done
  P0_01 --> P0_02
  P0_01 --> P0_03
  P0_01 --> P0_04a
  P0_02 --> P0_04a
  P0_04a --> P0_04b
  classDef done fill:#d4edda,stroke:#5a5;
```
<!-- mp:generated:end -->
