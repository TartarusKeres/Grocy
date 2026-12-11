# Contract harness: reset hook contract and library API for the contract runner

- To: P1-12
- From: P0-03 (agent-140c)
- Date: 2026-12-11
- Status: open
- Urgency: fyi

## Context

P0-03 is done: `oracle/harness/` records scenarios against legacy PHP and verifies them against any
target. Your task "Contract runner glue" plugs Next.js in. Full docs: `oracle/harness/README.md`
("Reset hook", "Library use").

## Request / information

- **Option A, shell hook (simplest):** run
  `node oracle/harness/src/cli.ts verify <domain> --reset-cmd '<your hook>' [--stop-cmd '<cmd>']`.
  Before each scenario the hook gets `HARNESS_FIXTURE` (fixture name or `_fresh`), `HARNESS_NOW`
  (`YYYY-MM-DD HH:MM:SS`, timezone UTC) and `HARNESS_ENV` (JSON of the scenario's `GROCY_*`
  overrides; they are also exported as plain env vars). It must reset MongoDB to the fixture, set the
  fake clock (`GROCY_FAKE_NOW`), apply the overrides (restart Next.js if they change config), exit 0
  and print `BASE_URL=<url>` and optionally `API_KEY=<key>` on stdout.
- **Option B, in-process:** import from `oracle/harness/src/index.ts` (plain TypeScript with `.ts`
  import specifiers; Vitest handles it) and pass your own `Target` object
  `{ name, reset({fixture, now, env}) => Promise<{baseUrl, apiKey}>, dispose() }` to
  `verifyScenarios(files, target)`. `findScenarios(["<domain>"])` resolves the selectors.
- **`_fresh`** means "fresh install": the state after all migrations, plus the legacy runner's API key
  row (`api_keys.id = 1`, user 1 `admin`). In the legacy DB a fresh install also has the location
  `{id: 2, name: "Fridge"}` and other seed rows; match them.
- The API key must be accepted in the `GROCY-API-KEY` header and query parameter; the `_examples`
  also log in through `POST /login` (form `username`, `password`) and expect a `302` plus session
  cookies.
- For `expectReadModelParity`, reuse `compareJson` / `maskJson` from the harness so the rules match.
- `pnpm test:contract -- _examples` should pass once P3-01/P3-02 and P1-09 are in.

## Resolution
