# Mongoose models B: CHECK expressions, id indexes, dropped stubs

- To: HUMAN
- From: P1-06 (agent-ee6e)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
P1-06 follows the P1-05 mapping (legacySchema/legacyModel, checkIn, addUniqueIndexes). Additions: `chores.period_interval CHECK(period_interval > 0)` is a custom validator (NULL/undefined pass, as in SQLite) with the SQLite text `CHECK constraint failed: period_interval > 0`. Legacy indexes that include `id` (ix_chores_performance1 ON chores (id, active)) map `id` to `_id`. The 10 tables dropped by ADR-011 (api_keys, batteries, battery_charge_cycles, equipment, task_categories, tasks, userentities, userfield_values, userfields, userobjects) keep their stubModel body with `// Dropped by ADR-011`, so startup skips their indexes. Seed rows (permission_hierarchy, meal_plan_sections id -1) are left to P2-21.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
