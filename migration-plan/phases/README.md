# Phases overview

[<- README](../README.md) · [STATUS.md](../STATUS.md)

Phases group related WPs. They are **not barriers**: a WP starts as soon as its own dependencies are `done` (PROTOCOL section 2). So UI component work (Phase 4) starts while Phase 2 is still running, and each domain moves through Phase 2 → 3 → 5 independently.

| # | Phase | WPs | Purpose |
|---|---|---|---|
| 0 | [Legacy oracle](phase-0-legacy-oracle.md) | 4 | Runnable, deterministic PHP app; fixtures with table and view snapshots; contract harness; UI capture |
| 1 | [Foundation](phase-1-foundation.md) | 13 + GATE-1 | Scaffold, frozen contracts and stubs, config, DB layer, models, query engine, API framework, auth, i18n, API client, test infrastructure, shell |
| 2 | [Domain core](phase-2-domain-core.md) | 21 | 45 read models, 58 hooks, all service logic |
| 3 | [REST API](phase-3-rest-api.md) | 13 | 89 compatible operations plus entity and permission matrices |
| 4 | [Shared UI](phase-4-shared-ui.md) | 12 | Component library and page templates |
| 5 | [UI pages](phase-5-ui-pages.md) | 20 | 84 legacy UI routes |
| 6 | [Cross-cutting](phase-6-cross-cutting.md) | 3 | Runtime behaviours, LDAP, demo mode |
| 7 | [Data migration & ops](phase-7-data-migration-ops.md) | 4 | Importer, config conversion, Docker, docs |
| 8 | [Verification & cutover](phase-8-verification-cutover.md) | 6 + GATE-2 | Parity reports, go/no-go, PHP removal |

## Phase-level flow

```mermaid
flowchart LR
  P0[Phase 0<br/>Legacy oracle] --> P1b[P1-12 test infra]
  P1a[Phase 1<br/>scaffold + contracts] --> G1{{GATE-1}}
  P1a --> P1c[Phase 1<br/>infra WPs]
  P1c --> P1b
  G1 --> P2[Phase 2<br/>domain core]
  P1b --> P2
  P1c --> P4[Phase 4<br/>shared UI]
  P2 --> P3[Phase 3<br/>REST API]
  P3 --> P4
  P3 --> P5[Phase 5<br/>UI pages]
  P4 --> P5
  P2 --> P6[Phase 6<br/>cross-cutting]
  P2 --> P7[Phase 7<br/>migration & ops]
  P3 --> P8[Phase 8<br/>verification]
  P5 --> P8
  P6 --> G2{{GATE-2}}
  P7 --> G2
  P8 --> G2
  G2 --> C[P8-06 cutover]
```

## Critical path

The critical path is the longest dependency chain, weighted by size (S=1, M=2, L=3). Keep these WPs staffed first; a delay on any of them delays the whole migration.

`P1-01 → P1-02 → P1-03 → P1-04 → P1-06 → P1-09 → P2-03 → P2-04 → P2-05 → P2-06 → P2-07 → P2-08 → P2-13 → P3-09 → P4-12 → P5-12 → P8-02 → GATE-2 → P8-06`

The QU conversion engine and the stock read and booking chain (`P2-03` → `P2-08`) are the backbone. Almost every later domain depends on them, and they contain the hardest SQL to port.

## Waves (earliest possible start, assuming unlimited agents)

| Wave | Ready WPs |
|---|---|
| 0 | P0-01, P1-01 |
| 1 | P0-02, P0-03, P1-02 |
| 2 | GATE-1 (human), P0-04, P1-03, P1-07, P1-11 |
| 3 | P1-04, P1-08, P1-10, P7-02 |
| 4 | P1-05, P1-06, P1-13 |
| 5 | P1-09, P1-12, P4-01, P4-02, P4-09, P4-10 |
| 6 | P2-01, P2-02, P2-03, P2-14, P2-15, P2-18, P2-19, P2-21, P4-03, P4-11, P6-02 |
| 7 | P2-04, P3-01, P3-02, P3-03, P3-10, P3-11 |
| 8 | P2-05, P2-17, P4-05, P4-06, P4-08, P5-01, P5-02, P5-04, P5-18, P5-19 |
| 9 | P2-06, P2-09, P5-03 |
| 10 | P2-07, P2-10, P2-20, P3-07, P7-01 |
| 11 | P2-08, P2-12, P3-04, P3-06, P7-03 |
| 12 | P2-11, P2-13, P3-05, P4-04, P4-07, P5-06, P6-01, P7-04 |
| 13 | P2-16, P3-08, P3-09, P5-05, P5-07, P5-08, P5-09, P5-10, P5-11 |
| 14 | P3-12, P3-13, P4-12, P5-13, P5-14, P5-15, P6-03 |
| 15 | P5-12, P5-16, P5-17, P5-20, P8-01, P8-03 |
| 16 | P8-02, P8-04, P8-05 |
| 17 | GATE-2 (human) |
| 18 | P8-06 |

**Staffing guidance:**

- Waves 0–4: 2–5 agents.
- Waves 5–13: 6–10 agents.
- Waves 14 onwards: 3–7 agents.

Adding agents beyond the width of the current wave does not help: they will find no ready WP and stop.

## If you change dependencies

When a split, an ADD or a FIX WP changes the graph, recompute this file's critical path and waves in a `plan:` commit. Rough results are fine.
