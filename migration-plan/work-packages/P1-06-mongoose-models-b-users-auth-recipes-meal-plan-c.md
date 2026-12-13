# P1-06 · Mongoose models B: users/auth, recipes, meal plan, chores

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-04](P1-04-mongodb-data-layer-core-connection-ids-transacti.md) |
| Unblocks | [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Exact MongoDB equivalents of the listed legacy tables.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Do not implement the models `api_keys`, `batteries`, `battery_charge_cycles`, `equipment`, `task_categories`, `tasks`, `userentities`, `userfield_values`, `userfields`, `userobjects`. Replace their stub bodies with the dropped marker (PROTOCOL section 7, item 4).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/db/models/api_keys.ts`
- `web/src/server/db/models/batteries.ts`
- `web/src/server/db/models/battery_charge_cycles.ts`
- `web/src/server/db/models/chores.ts`
- `web/src/server/db/models/chores_log.ts`
- `web/src/server/db/models/equipment.ts`
- `web/src/server/db/models/meal_plan.ts`
- `web/src/server/db/models/meal_plan_sections.ts`
- `web/src/server/db/models/permission_hierarchy.ts`
- `web/src/server/db/models/recipes.ts`
- `web/src/server/db/models/recipes_nestings.ts`
- `web/src/server/db/models/recipes_pos.ts`
- `web/src/server/db/models/sessions.ts`
- `web/src/server/db/models/task_categories.ts`
- `web/src/server/db/models/tasks.ts`
- `web/src/server/db/models/user_permissions.ts`
- `web/src/server/db/models/user_settings.ts`
- `web/src/server/db/models/userentities.ts`
- `web/src/server/db/models/userfield_values.ts`
- `web/src/server/db/models/userfields.ts`
- `web/src/server/db/models/userobjects.ts`
- `web/src/server/db/models/users.ts`
- `web/src/server/db/models/models-b.int.test.ts` (adopted from nobody: per-model tests (columns, defaults, NOT NULL, CHECK, unique, indexes, dropped stubs) for the P1-06 models)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-06
- `migration-plan/reference/legacy-schema.sql`
- `migration-plan/reference/db-tables.md`
- `migration-plan/architecture/data-model.md`

## Tasks

- [x] Same rules as P1-05.
- [x] `permission_hierarchy` and the internal meal plan section (id -1) are seed data, see P2-21; the model only defines structure.

## Out of scope

- Seed data (P2-21)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Same as P1-05 for this table list.

## Notes & pitfalls

- `sessions.token_hash` and `api_keys.api_key` need unique indexes; see P1-09 for semantics.

## Handoff notes

**What exists** (`web/src/server/db/models/`, all built with `legacySchema`/`legacyModel` from `../schema`):
- Implemented: `users`, `sessions`, `user_permissions`, `permission_hierarchy`, `user_settings`, `recipes`, `recipes_pos`, `recipes_nestings`, `meal_plan`, `meal_plan_sections`, `chores`, `chores_log`. Every legacy column 1:1 in legacy order; TEXT/DATE/DATETIME -> String, numeric -> Number; NOT NULL -> required ('' accepted); TABLE_SCHEMA defaults (e.g. `meal_plan.section_id` -1, `type` 'recipe', `chores.period_interval` 1, `active` 1).
- Dropped by ADR-011 (stubModel body kept, `// Dropped by ADR-011`): `api_keys`, `batteries`, `battery_charge_cycles`, `equipment`, `task_categories`, `tasks`, `userentities`, `userfield_values`, `userfields`, `userobjects`.
- Tests: `models-b.int.test.ts` (adopted): columns/affinity/NOT NULL, defaults, unique + legacy indexes, CHECK texts, UNIQUE/NOT NULL via repository, partial unique index on `sessions.token_hash`, dropped tables stay stubs.

**Indexes**
- Unique (partial on non-null, `ux_<table>_<cols>`): `users.username`, `sessions.token_hash`, `user_permissions(user_id, permission_id)`, `permission_hierarchy.name`, `user_settings(user_id, key)`, `recipes_nestings(recipe_id, includes_recipe_id)`, `meal_plan_sections.name`, `chores.name`.
- Legacy: `ix_chores_performance1` (_id, active), `ix_chores_log_performance1` (chore_id, undone, tracked_time), `ix_recipes` (name, type), `ix_sessions_performance1` (token_type, token_hash).

**CHECK constraints**: `checkIn` for active/undone/skipped/done/round_up; `chores.period_interval > 0` is a custom validator with message `CHECK constraint failed: period_interval > 0` (NULL passes).

**Decisions**: `p1-06-model-mapping` (period_interval validator, `id` -> `_id` in legacy indexes, dropped stubs). Adopted `models-b.int.test.ts`.

**Deviations**: none beyond P1-05's (no expression indexes needed here).

**Tips for dependants**
- **P2-21** seeds `permission_hierarchy` rows and the internal `meal_plan_sections` row id -1 (name stored as `''`); the models define structure only. `''` in `meal_plan_sections.name` is a UNIQUE value (a second `''` conflicts), NULL is not.
- **P1-09**: `sessions.token_hash` is unique; look sessions up by (token_type, token_hash) to use `ix_sessions_performance1`.
- `user_settings.row_updated_timestamp` is only defaulted on insert; updating it is a hook/service concern.
- Query with `modelFor(ctx.database, "<table>")` in read models; write via the repository.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-ee6e · Implemented 12 Mongoose models (users/auth, recipes, meal plan, chores) with unique/legacy indexes and CHECK validators; marked 10 ADR-011 dropped stubs; added models-b.int.test.ts
