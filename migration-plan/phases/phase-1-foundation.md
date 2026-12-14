# Phase 1 – Foundation

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Scaffold `web/`, freeze the shared TypeScript contracts, create a stub for every file that later work packages will own, and build the core infrastructure (config, MongoDB layer, models, query engine, API framework, auth, i18n, API client, test infrastructure, app shell).

## Entry criteria

None for P1-01. Everything else follows P1-01 -> P1-02.

## Exit criteria

Every API route, page, model, read model and hook exists as a stub; `pnpm check` is green; GATE-1 approved; the app boots against MongoDB and serves `/api/system/info` from a stub.

## Work packages

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
| WP | Title | Size | Model | Effort | Release | Status | Depends on |
|---|---|---|---|---|---|---|---|
| [P1-01](../work-packages/P1-01-scaffold-web-next-js-typescript-tooling-ci.md) | Scaffold web/ (Next.js, TypeScript, tooling, CI) | M | — | — | base | done | — |
| [P1-02](../work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md) | Shared contracts, registries & full stub skeleton | L | — | — | base | done | [P1-01](../work-packages/P1-01-scaffold-web-next-js-typescript-tooling-ci.md) |
| [GATE-1](../work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md) | Human review: contracts, stubs and ADRs | S | human | — | base | done | [P1-02](../work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md) |
| [P1-03](../work-packages/P1-03-configuration-feature-flags-clock-logging.md) | Configuration, feature flags, clock & logging | M | sonnet | medium | base | done | [P1-02](../work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md) |
| [P1-04](../work-packages/P1-04-mongodb-data-layer-core-connection-ids-transacti.md) | MongoDB data layer core (connection, ids, transactions, repository, hook runner) | L | opus | xhigh | base | done | [P1-02](../work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md), [P1-03](../work-packages/P1-03-configuration-feature-flags-clock-logging.md) |
| [P1-05](../work-packages/P1-05-mongoose-models-a-master-data-stock-shopping-lis.md) | Mongoose models A: master data, stock, shopping list, caches | M | opus | xhigh | base | done | [P1-04](../work-packages/P1-04-mongodb-data-layer-core-connection-ids-transacti.md) |
| [P1-06](../work-packages/P1-06-mongoose-models-b-users-auth-recipes-meal-plan-c.md) | Mongoose models B: users/auth, recipes, meal plan, chores | M | opus | xhigh | base | done | [P1-04](../work-packages/P1-04-mongodb-data-layer-core-connection-ids-transacti.md) |
| [P1-07](../work-packages/P1-07-generic-query-engine-legacy-query-order-limit-of.md) | Generic query engine (filter/order/limit/offset for /objects) | S | sonnet | medium | base | done | [P1-02](../work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md) |
| [P1-08](../work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) | API framework (route wrapper, errors, body parsing, sanitisation, entity exposure) | M | sonnet | medium | base | done | [P1-02](../work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md), [P1-03](../work-packages/P1-03-configuration-feature-flags-clock-logging.md), [P1-07](../work-packages/P1-07-generic-query-engine-legacy-query-order-limit-of.md) |
| [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md) | Authentication, sessions, permissions & request context | M | opus | xhigh | base | done | [P1-03](../work-packages/P1-03-configuration-feature-flags-clock-logging.md), [P1-04](../work-packages/P1-04-mongodb-data-layer-core-connection-ids-transacti.md), [P1-06](../work-packages/P1-06-mongoose-models-b-users-auth-recipes-meal-plan-c.md) |
| [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md) | English strings & formatting | S | opus | xhigh | base | done | [P1-02](../work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md), [P1-03](../work-packages/P1-03-configuration-feature-flags-clock-logging.md) |
| [P1-11](../work-packages/P1-11-typed-api-client-openapi-types-fetch-client-tans.md) | Typed API client (OpenAPI types, fetch client, TanStack Query setup) | S | sonnet | low | base | done | [P1-02](../work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md) |
| [P1-12](../work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) | Test infrastructure, fixture seeding & parity helpers | M | opus | xhigh | base | done | [P1-04](../work-packages/P1-04-mongodb-data-layer-core-connection-ids-transacti.md), [P1-05](../work-packages/P1-05-mongoose-models-a-master-data-stock-shopping-lis.md), [P1-06](../work-packages/P1-06-mongoose-models-b-users-auth-recipes-meal-plan-c.md), [P0-02](../work-packages/P0-02-fixture-datasets-snapshots.md), [P0-03](../work-packages/P0-03-contract-test-harness-record-verify.md) |
| [P1-13](../work-packages/P1-13-design-system-application-shell.md) | Design system & application shell | L | opus | xhigh | base | done | [P1-02](../work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md), [P1-03](../work-packages/P1-03-configuration-feature-flags-clock-logging.md), [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md) |

Dropped and merged WPs keep their row with status `abandoned` ([ADR-011](../decisions/ADR-011-scope-reduction.md)).
<!-- mp:generated:end -->

## Dependency graph (within and into this phase)

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Live and done WPs of this phase; arrows come from dependencies (split parents are expanded to their sub-WPs).

```mermaid
flowchart LR
  P1_01["P1-01<br/>Scaffold web/ (Next.js, TypeScript, tool"]:::done
  P1_02["P1-02<br/>Shared contracts, registries & full stub"]:::done
  GATE_1["GATE-1<br/>Human review: contracts, stubs and ADRs"]:::done
  P1_03["P1-03<br/>Configuration, feature flags, clock & lo"]:::done
  P1_04["P1-04<br/>MongoDB data layer core (connection, ids"]:::done
  P1_05["P1-05<br/>Mongoose models A: master data, stock, s"]:::done
  P1_06["P1-06<br/>Mongoose models B: users/auth, recipes, "]:::done
  P1_07["P1-07<br/>Generic query engine (filter/order/limit"]:::done
  P1_08["P1-08<br/>API framework (route wrapper, errors, bo"]:::done
  P1_09["P1-09<br/>Authentication, sessions, permissions & "]:::done
  P1_10["P1-10<br/>English strings & formatting"]:::done
  P1_11["P1-11<br/>Typed API client (OpenAPI types, fetch c"]:::done
  P1_12["P1-12<br/>Test infrastructure, fixture seeding & p"]:::done
  P1_13["P1-13<br/>Design system & application shell"]:::done
  P1_01 --> P1_02
  P1_02 --> GATE_1
  P1_02 --> P1_03
  P1_02 --> P1_04
  P1_03 --> P1_04
  P1_04 --> P1_05
  P1_04 --> P1_06
  P1_02 --> P1_07
  P1_02 --> P1_08
  P1_03 --> P1_08
  P1_07 --> P1_08
  P1_03 --> P1_09
  P1_04 --> P1_09
  P1_06 --> P1_09
  P1_02 --> P1_10
  P1_03 --> P1_10
  P1_02 --> P1_11
  P1_04 --> P1_12
  P1_05 --> P1_12
  P1_06 --> P1_12
  P0_02 --> P1_12
  P0_03 --> P1_12
  P1_02 --> P1_13
  P1_03 --> P1_13
  P1_10 --> P1_13
  classDef done fill:#d4edda,stroke:#5a5;
```
<!-- mp:generated:end -->
