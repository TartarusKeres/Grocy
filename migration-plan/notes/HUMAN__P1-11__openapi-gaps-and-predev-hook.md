# OpenAPI dangling refs; predev/prebuild hook needs package.json

- To: HUMAN
- From: P1-11
- Date: 2026-12-12
- Status: open
- Urgency: fyi

## Context

P1-11 generator (`web/scripts/gen-api-types.ts`).

## Request / information

1. `grocy.openapi.json` references 5 undefined schemas (`ExposedEntity_IncludingUserEntities`, `..._IncludingUserEntities_NotIncludingNotEditable`, `..._NotIncludingNotDeletable`, `..._NotIncludingNotEditable`, `..._NotIncludingNotListable`). openapi-typescript fails on them. The generator fills them in memory as `string` (entity name); the spec is untouched.
2. Please add to `web/package.json` (P1-01's file): `"gen:api": "tsx scripts/gen-api-types.ts"`, `"predev": "pnpm gen:api"`, `"prebuild": "pnpm gen:api"`. `src/generated/openapi.d.ts` is committed, so it works without it.

## Resolution
