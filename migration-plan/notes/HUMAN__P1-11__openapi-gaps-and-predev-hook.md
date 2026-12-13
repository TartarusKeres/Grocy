# OpenAPI dangling refs; predev/prebuild hook needs package.json

- To: HUMAN
- From: P1-11
- Date: 2026-12-12
- Status: resolved
- Urgency: fyi

## Context

P1-11 generator (`web/scripts/gen-api-types.ts`).

## Request / information

1. `grocy.openapi.json` references 5 undefined schemas (`ExposedEntity_IncludingUserEntities`, `..._IncludingUserEntities_NotIncludingNotEditable`, `..._NotIncludingNotDeletable`, `..._NotIncludingNotEditable`, `..._NotIncludingNotListable`). openapi-typescript fails on them. The generator fills them in memory as `string` (entity name); the spec is untouched.
2. Please add to `web/package.json` (P1-01's file): `"gen:api": "tsx scripts/gen-api-types.ts"`, `"predev": "pnpm gen:api"`, `"prebuild": "pnpm gen:api"`. `src/generated/openapi.d.ts` is committed, so it works without it.

## Resolution

2026-12-13 (plan update): 1. accepted as is (the spec stays untouched). 2. scheduled as FIX-002, which adds the three scripts; adding scripts to `web/package.json` is now shared-append for every WP (PROTOCOL 6).

2026-12-13 (FIX-002, agent-4ade): done. `gen:api`, `predev` and `prebuild` are in `web/package.json`; the regenerated `openapi.d.ts` is byte-identical.
