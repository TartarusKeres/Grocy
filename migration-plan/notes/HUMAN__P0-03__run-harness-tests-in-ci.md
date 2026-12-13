# Please run the contract harness's own checks in CI

- To: HUMAN
- From: P0-03 (agent-140c)
- Date: 2026-12-11
- Status: resolved
- Urgency: fyi

## Context

`oracle/harness/` (P0-03) has its own `package.json` and `pnpm check` (tsc, prettier, 34 Vitest
tests; no PHP or Docker needed). CI only runs `web/` (`.github/workflows/web-ci.yml`, owned by the
done P1-01), so I could not add it.

## Request / information

- Add a job (or a FIX WP for P1-01) that runs, with Node 26 and pnpm 12.29.0:
  `pnpm -C oracle/harness install --frozen-lockfile && pnpm -C oracle/harness check`,
  triggered on changes under `oracle/harness/**`.
- No decision about legacy behaviour is needed: P0-03 introduces no behaviour difference.

## Resolution

2026-12-13 (plan update): scheduled as FIX-002 (`.github/workflows/oracle-harness-ci.yml`).

2026-12-13 (FIX-002, agent-4ade): done. `.github/workflows/oracle-harness-ci.yml` runs `pnpm -C oracle/harness check` on Node 26 / pnpm 12.29.0.
