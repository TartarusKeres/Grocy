# Phases overview

[<- README](../README.md) · [STATUS.md](../STATUS.md)

Phases group related WPs. They are **not barriers**: a WP starts as soon as its own dependencies are `done` (PROTOCOL section 2). So UI component work (Phase 4) starts while Phase 2 is still running, and each domain moves through Phase 2 → 3 → 5 independently.

Delivery order is set by **releases** ([RELEASES.md](../RELEASES.md)), not phases: `mp next` / `mp ready` rank base-version work first. Per-phase WP lists (with release and status) are generated into each phase file by `mp graph`.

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

**Base version:** `P8-04a` → `GATE-BASE`  (weight 3; S=1, M=2, L=3, gates=1)

**Everything remaining:** `P5-14` → `P8-02b` → `GATE-2` → `P8-06`  (weight 8; S=1, M=2, L=3, gates=1)
<!-- mp:generated:end -->

## Waves (earliest possible start, assuming unlimited agents)

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Earliest possible start of each remaining WP, assuming unlimited agents. Wave 0 is ready now (or waits only on a human gate).

**Base version**

| Wave | Ready WPs (earliest, unlimited agents) |
|---|---|
| 0 | FIX-005, FIX-006, P8-04a |
| 1 | GATE-BASE |

**Everything remaining**

| Wave | Ready WPs (earliest, unlimited agents) |
|---|---|
| 0 | FIX-003, FIX-005, FIX-006, FIX-007, P5-14, P8-04a |
| 1 | GATE-BASE, P8-02b, P8-04b, P8-05 |
| 2 | GATE-2 |
| 3 | P8-06 |
<!-- mp:generated:end -->

## If you change dependencies

Edit dependencies only in STATUS.md, then run `mp graph` (regenerates the critical path and waves above, the phase files, WP headers and RELEASES.md) and `mp lint` in the same `plan:` commit.
