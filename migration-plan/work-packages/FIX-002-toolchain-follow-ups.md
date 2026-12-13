# FIX-002 · Toolchain follow-ups: API type generation scripts, harness CI

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX for P1-01 / P1-11 / P0-03: the requests in `notes/HUMAN__P1-11__openapi-gaps-and-predev-hook.md` and `notes/HUMAN__P0-03__run-harness-tests-in-ci.md` (decided in the 2026-12-13 plan update) |

## Goal

Wire up two small things the done WPs could not do inside their Owns: the `gen:api` script hooks in `web/package.json`, and a CI job for the contract harness in `oracle/harness/`.

## Owns (exclusive write scope)

- `.github/workflows/web-ci.yml`
- `.github/workflows/oracle-harness-ci.yml`

(`web/package.json` is shared-append: adding scripts is allowed for every WP, PROTOCOL 6.)

## Read first

- `notes/HUMAN__P1-11__openapi-gaps-and-predev-hook.md`, `notes/HUMAN__P0-03__run-harness-tests-in-ci.md` (both in the brief's notes only if open; their requests are copied into the tasks below)
- `.github/workflows/web-ci.yml` (structure, pinned action majors: checkout v7, setup-node v7, pnpm/action-setup v6)

## Tasks

- [x] Add to `web/package.json` `scripts`: `"gen:api": "tsx scripts/gen-api-types.ts"`, `"predev": "pnpm gen:api"`, `"prebuild": "pnpm gen:api"`. Run `mp pnpm gen:api` and confirm `web/src/generated/openapi.d.ts` is unchanged (`git diff --exit-code`); if it changes, commit the regenerated file only if the change comes from the generator, not from the spec.
- [x] Add `.github/workflows/oracle-harness-ci.yml`: triggered on pull requests and pushes to `nextjs-migration` that touch `oracle/harness/**` or the workflow itself, plus `workflow_dispatch`; Node 26 (`setup-node` with `node-version: 26`), pnpm 12.29.0 (`pnpm/action-setup`), `pnpm -C oracle/harness install --frozen-lockfile`, `pnpm -C oracle/harness check`. Mirror the style of `web-ci.yml` (permissions `contents: read`, concurrency group).
- [x] If `web-ci.yml` runs `pnpm build`, make sure the new `prebuild` hook works there (it needs no network; `tsx` is a dev dependency). Change `web-ci.yml` only if needed.
- [x] Verify locally: `mp check` green; `mp setup --harness` then `mp exec --cwd harness -- pnpm check` green; `mp pnpm build` green.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Both notes get a Resolution pointing to this WP and `Status: resolved` (in the WP branch, committed by `mp done`).

## Notes & pitfalls

- Do not edit `grocy.openapi.json`: the generator fills the 5 dangling schema refs in memory (P1-11 handoff).

## Handoff notes

**What exists**
- `web/package.json` scripts: `gen:api` (`tsx scripts/gen-api-types.ts`), `predev` and `prebuild` (both `pnpm gen:api`). `pnpm dev`/`pnpm build` now regenerate `web/src/generated/openapi.d.ts` first; the output is byte-identical to the committed file (no network needed, `tsx` is a dev dependency).
- `.github/workflows/oracle-harness-ci.yml`: on PRs and pushes to `nextjs-migration` touching `oracle/harness/**` or the workflow, plus `workflow_dispatch`. Node 26, pnpm from `oracle/harness/package.json` (`packageManager: pnpm@12.29.0`, via `pnpm/action-setup@v6` `package_json_file`), `pnpm -C oracle/harness install --frozen-lockfile`, `pnpm -C oracle/harness check`. Permissions `contents: read`, concurrency group per ref.

**Deviations / decisions**
- `pnpm/action-setup` reads the version from `package_json_file` instead of `version: 12.29.0`: same pin, mirrors web-ci.yml, avoids the action's version/packageManager conflict check.
- `web-ci.yml` unchanged: its `pnpm run build` triggers `prebuild`, verified locally with `mp pnpm build`.

**Tips for dependants**
- Never edit `src/generated/openapi.d.ts` by hand; `pnpm gen:api` (or any build) overwrites it.
- Do not edit `grocy.openapi.json`; the generator fills the dangling ExposedEntity_* refs in memory.

## What exists
- `web/package.json` scripts: `gen:api` (`tsx scripts/gen-api-types.ts`), `predev` and `prebuild` (both `pnpm gen:api`). `pnpm dev`/`pnpm build` now regenerate `web/src/generated/openapi.d.ts` first; the output is byte-identical to the committed file (no network needed, `tsx` is a dev dependency).
- `.github/workflows/oracle-harness-ci.yml`: on PRs and pushes to `nextjs-migration` touching `oracle/harness/**` or the workflow, plus `workflow_dispatch`. Node 26, pnpm from `oracle/harness/package.json` (`packageManager: pnpm@12.29.0`, via `pnpm/action-setup@v6` `package_json_file`), `pnpm -C oracle/harness install --frozen-lockfile`, `pnpm -C oracle/harness check`. Permissions `contents: read`, concurrency group per ref.

## Deviations / decisions
- `pnpm/action-setup` reads the version from `package_json_file` instead of `version: 12.29.0`: same pin, mirrors web-ci.yml, avoids the action's version/packageManager conflict check.
- `web-ci.yml` unchanged: its `pnpm run build` triggers `prebuild`, verified locally with `mp pnpm build`.

## Tips for dependants
- Never edit `src/generated/openapi.d.ts` by hand; `pnpm gen:api` (or any build) overwrites it.
- Do not edit `grocy.openapi.json`; the generator fills the dangling ExposedEntity_* refs in memory.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-4ade · Added gen:api/predev/prebuild scripts and oracle-harness-ci.yml workflow; verified check, harness check and build
