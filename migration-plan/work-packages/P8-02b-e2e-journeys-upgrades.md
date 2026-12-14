# P8-02b · E2E journeys: upgrades

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | [P8-02a](P8-02a-e2e-journeys-base.md), all P5 |
| Unblocks | [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P8-02 (ADR-011) |

## Goal

End-to-end journeys for the upgrade releases.

## Owns (exclusive write scope)

- `web/tests/e2e/journeys/upgrades/**`

## Read first

- `mp brief P8-02b` (includes PROTOCOL rules, dependency handoffs and notes)
- [P8-02](P8-02-cross-domain-e2e-journeys.md) (parent)

## Tasks

- [x] Journeys: recipe with nested recipe → meal plan → consume; chore with product consumption; product picture upload; camera/external lookup flow (mocked).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] All journeys green in CI.

## Notes & pitfalls

## Handoff notes

**What exists**
- `web/tests/e2e/journeys/upgrades/upgrade-journeys.spec.ts` (edge fixture, real login, serial, one DB state through all tests, fake camera via Chromium launch args like P4-10's barcode-scanner spec):
  1. Recipe "E2E Salsa" (2 Tomatoes) included in "E2E Shakshuka" (2 Eggs) via the recipe form → recipes overview shows the included tab → meal plan entry on 2026-01-15 → "Consume all ingredients needed by this recipe" → entry done, Tomatoes 3→1 and Eggs 12→10 on the stock overview.
  2. Chore "E2E Feed the sourdough" (no assignment, consumes 1 Yogurt) created on /chore/new → tracked on /choretracking → Yogurt 3→2, journal row.
  3. /purchase camera scan of EAN 4006381333931 (unknown) → "Create or assign product" → External barcode lookup (mocked with page.route: the handler creates the product + barcode through the real objects API, like the plugin with add=true) → product form in the lookup flow → picture upload → Save & continue returns to /purchase with the product → product card shows the picture (naturalWidth 2) → purchase 2 → barcode resolves on /consume.
- Run: `mp e2e tests/e2e/journeys/upgrades/upgrade-journeys.spec.ts` with a replica-set mongod (GROCY_MONGODB_URI). 3 passed, three runs in a row locally.

**Decisions**: none needed. The external lookup is mocked in the browser because the server-side plugin (OpenFoodFacts by default) needs the network and the config is cached per process.

**Findings (no change)**
- A product without default amounts on its barcode opens the purchase form with amount 0 (user default purchase amount), not 1.

**Tips**: the mocked-lookup pattern (page.route + page.request against /api/objects) is reusable for other plugin flows.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-14 · agent-2271 · Upgrade E2E journeys: nested recipe → meal plan → consume, chore product consumption, camera + mocked external lookup + picture upload + purchase; 3 passed
