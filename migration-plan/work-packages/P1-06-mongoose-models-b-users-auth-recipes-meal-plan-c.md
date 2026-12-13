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

- [ ] Same rules as P1-05.
- [ ] `permission_hierarchy` and the internal meal plan section (id -1) are seed data, see P2-21; the model only defines structure.

## Out of scope

- Seed data (P2-21)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Same as P1-05 for this table list.

## Notes & pitfalls

- `sessions.token_hash` and `api_keys.api_key` need unique indexes; see P1-09 for semantics.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
