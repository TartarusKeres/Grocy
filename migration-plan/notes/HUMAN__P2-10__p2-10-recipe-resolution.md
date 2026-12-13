# Recipe resolution: SQLite order, cycle guard and nesting quirks

- To: HUMAN
- From: P2-10 (agent-4708)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- The four recipe views are computed in TypeScript from raw values (services/recipes/resolution/views.ts), with SQLite semantics ('' is not NULL, NULL arithmetic, CEIL/ROUND/ABS, left-associative float math as written in the SQL).
- recipes_nestings_resolved replays SQLite's recursive CTE as a FIFO queue (recipes by id, nestings by rowid). Legacy loops forever on a nesting cycle; we stop expanding rows deeper than the number of nestings (only reachable through a cycle). Deliberate difference: no hang.
- recipes_pos_resolved rows come in legacy plan order (recipes_pos by id, then nesting rows, part 2 UNION ALL after part 1).
- recipes_resolved.product_names_comma_separated: legacy reads recipes_pos_resolved through an automatic covering index (recipe_id, need_fulfilled, need_fulfilled_with_shopping_list, costs, calories, due_score, product_name), so GROUP_CONCAT order is that sort order; we sort the same way (stable). Matches edge and demo.
- prevent_self_nested_recipes_INS keeps the legacy quirk: the subquery reads FROM recipes_nestings, so a self nesting is accepted while the table is empty (parity-tested on the empty fixture). The cycle guard keeps the views finite.
- cascade_recipe_removal: the userfield_values delete is dropped (ADR-011).
- remove_recipe_from_meal_plans parity compares meal_plan only until P2-12's meal_plan hooks land (note P2-12 recipe-delete-parity).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
