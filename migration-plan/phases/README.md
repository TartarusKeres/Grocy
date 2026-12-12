# Phases overview

[<- README](../README.md) · [STATUS.md](../STATUS.md)

Phases group related WPs. They are **not barriers**: a WP starts as soon as its own dependencies are `done` (PROTOCOL section 2). So UI component work (Phase 4) starts while Phase 2 is still running, and each domain moves through Phase 2 → 3 → 5 independently.

Delivery order is set by **releases** ([RELEASES.md](../RELEASES.md)), not phases: `mp ready` ranks base-version work first. Per-phase WP lists (with model, effort, release and status) are generated into each phase file by `mp graph`.

| # | Phase | Purpose |
|---|---|---|
| 0 | [Legacy oracle](phase-0-legacy-oracle.md) | Runnable, deterministic PHP app; fixtures with table and view snapshots; contract harness; UI capture |
| 1 | [Foundation](phase-1-foundation.md) | Scaffold, frozen contracts and stubs, config, DB layer, models, query engine, API framework, auth, English strings and formatting, API client, test infrastructure, shell |
| 2 | [Domain core](phase-2-domain-core.md) | Read models, hooks and service logic of the domains in scope (plus merged small APIs) |
| 3 | [REST API](phase-3-rest-api.md) | Remaining API routes for the new UI |
| 4 | [Shared UI](phase-4-shared-ui.md) | Component library and page templates |
| 5 | [UI pages](phase-5-ui-pages.md) | Legacy pages in scope |
| 6 | [Cross-cutting](phase-6-cross-cutting.md) | Runtime behaviours |
| 7 | [Operations](phase-7-data-migration-ops.md) | Docker, backups, docs |
| 8 | [Verification & cutover](phase-8-verification-cutover.md) | E2E, security, performance, UX, GATE-BASE, GATE-2, PHP removal |

## Release-level flow

```mermaid
flowchart LR
  P0[Phase 0<br/>oracle] --> F[Phase 1<br/>foundation]
  F --> G1{{GATE-1}}
  G1 --> BASE[base<br/>stock, shopping, master data,<br/>users, Docker]
  BASE --> GB{{GATE-BASE<br/>go live}}
  GB --> B1[B1 files & pictures]
  GB --> B2[B2 recipes & meal plan]
  GB --> B3[B3 chores]
  GB --> B4[B4 barcode extras]
  GB --> B5[B5 runtime behaviours]
  B1 --> C[C hardening]
  B2 --> C
  B3 --> C
  B4 --> C
  B5 --> C
  C --> G2{{GATE-2}} --> CUT[P8-06 cutover]
```

Upgrades do not wait for GATE-BASE technically (only dependencies gate a WP), but `mp ready` ranks base work first, so upgrades start when base work runs out.

## Critical path

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Longest remaining dependency chain, weighted by size. Staff these first; `mp ready` already ranks them first.

**Base version:** `P1-03` → `P1-04` → `P1-06` → `P1-09` → `P2-03` → `P2-04` → `P2-05` → `P2-06` → `P2-07` → `P2-08` → `P3-05` → `P5-07` → `P8-02a` → `GATE-BASE`  (weight 35; S=1, M=2, L=3, gates=1)

**Everything remaining:** `P1-03` → `P1-04` → `P1-06` → `P1-09` → `P2-03` → `P2-04` → `P2-05` → `P2-06` → `P2-07` → `P2-08` → `P2-13` → `P3-09` → `P4-12` → `P5-16` → `P8-02b` → `GATE-2` → `P8-06`  (weight 41; S=1, M=2, L=3, gates=1)
<!-- mp:generated:end -->

## Waves (earliest possible start, assuming unlimited agents)

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Earliest possible start of each remaining WP, assuming unlimited agents. Wave 0 is ready now (or waits only on a human gate).

**Base version**

| Wave | Ready WPs (earliest, unlimited agents) |
|---|---|
| 0 | GATE-1, P0-04a, P1-03, P1-07, P1-11 |
| 1 | P1-04, P1-08, P1-10 |
| 2 | P1-05, P1-06, P1-13, P7-03 |
| 3 | P1-09, P1-12, P4-01, P4-02, P4-09, P7-04a |
| 4 | P2-01, P2-03, P2-19a, P2-21, P3-02, P4-03, P4-11 |
| 5 | P2-04, P4-05, P4-06, P5-01, P5-02, P5-04 |
| 6 | P2-05, P5-06 |
| 7 | P2-06, P2-09 |
| 8 | P2-07 |
| 9 | P2-08, P3-04 |
| 10 | P3-05, P4-04, P4-07 |
| 11 | P5-05, P5-07, P5-08, P5-09, P5-10, P5-11, P5-12, P8-04a |
| 12 | P8-02a |
| 13 | GATE-BASE |

**Everything remaining**

| Wave | Ready WPs (earliest, unlimited agents) |
|---|---|
| 0 | GATE-1, P0-04a, P1-03, P1-07, P1-11 |
| 1 | P0-04b, P1-04, P1-08, P1-10 |
| 2 | P1-05, P1-06, P1-13, P7-03 |
| 3 | P1-09, P1-12, P4-01, P4-02, P4-09, P7-04a |
| 4 | P2-01, P2-03, P2-19a, P2-21, P3-02, P4-03, P4-11 |
| 5 | P2-04, P4-05, P4-06, P5-01, P5-02, P5-04, P6-01 |
| 6 | P2-05, P2-17, P5-06 |
| 7 | P2-06, P2-09, P2-19b, P3-06, P7-04b |
| 8 | P2-07, P2-10 |
| 9 | P2-08, P2-12, P3-04 |
| 10 | P2-11, P2-13, P3-05, P4-04, P4-07 |
| 11 | P2-18, P3-08, P3-09, P4-10, P5-05, P5-07, P5-08, P5-09, P5-10, P5-11, P5-12, P8-04a |
| 12 | P4-12, P5-13, P5-14, P5-15, P8-02a, P8-03 |
| 13 | GATE-BASE, P5-16 |
| 14 | P8-02b, P8-04b, P8-05 |
| 15 | GATE-2 |
| 16 | P8-06 |
<!-- mp:generated:end -->

## If you change dependencies

Edit dependencies only in STATUS.md, then run `mp graph` (regenerates the critical path and waves above, the phase files, WP headers and RELEASES.md) and `mp lint` in the same `plan:` commit.
