import "server-only";

import type { AnyTriggerHook, TriggerEvent, TriggerTiming, WriteTarget } from "@/server/contracts";

import { cascade_battery_removal } from "./batteries/cascade_battery_removal";
import { default_start_date_when_empty_INS } from "./chores/default_start_date_when_empty_INS";
import { default_start_date_when_empty_UPD } from "./chores/default_start_date_when_empty_UPD";
import { cascade_chore_removal } from "./chores/cascade_chore_removal";
import { create_internal_recipe } from "./meal_plan/create_internal_recipe";
import { update_internal_recipe } from "./meal_plan/update_internal_recipe";
import { remove_internal_recipe } from "./meal_plan/remove_internal_recipe";
import { prevent_internal_meal_plan_section_removal } from "./meal_plan_sections/prevent_internal_meal_plan_section_removal";
import { prevent_adding_barcodes_for_not_existing_products } from "./product_barcodes/prevent_adding_barcodes_for_not_existing_products";
import { default_qu_INS } from "./product_barcodes/default_qu_INS";
import { default_qu_UPD } from "./product_barcodes/default_qu_UPD";
import { cascade_change_qu_id_stock } from "./products/cascade_change_qu_id_stock";
import { enfore_product_nesting_level } from "./products/enfore_product_nesting_level";
import { prevent_self_referenced_parent_product_INS } from "./products/prevent_self_referenced_parent_product_INS";
import { products_default_qu_conversions_INS } from "./products/products_default_qu_conversions_INS";
import { products_INS } from "./products/products_INS";
import { default_qu_id_price } from "./products/default_qu_id_price";
import { default_qu_id_consume } from "./products/default_qu_id_consume";
import { enforce_min_stock_amount_for_cumulated_childs_INS } from "./products/enforce_min_stock_amount_for_cumulated_childs_INS";
import { enforce_parent_product_id_null_when_empty_INS } from "./products/enforce_parent_product_id_null_when_empty_INS";
import { prevent_self_referenced_parent_product_UPD } from "./products/prevent_self_referenced_parent_product_UPD";
import { products_default_qu_conversions_UPD } from "./products/products_default_qu_conversions_UPD";
import { products_UPD } from "./products/products_UPD";
import { cascade_change_qu_id_stock2 } from "./products/cascade_change_qu_id_stock2";
import { enforce_min_stock_amount_for_cumulated_childs_UPD } from "./products/enforce_min_stock_amount_for_cumulated_childs_UPD";
import { enforce_parent_product_id_null_when_empty_UPD } from "./products/enforce_parent_product_id_null_when_empty_UPD";
import { products_DELETE } from "./products/products_DELETE";
import { cascade_product_removal } from "./products/cascade_product_removal";
import { qu_conversions_custom_constraint_INS } from "./quantity_unit_conversions/qu_conversions_custom_constraint_INS";
import { qu_conversions_custom_constraint_UPD } from "./quantity_unit_conversions/qu_conversions_custom_constraint_UPD";
import { quantity_unit_conversions_INS } from "./quantity_unit_conversions/quantity_unit_conversions_INS";
import { quantity_unit_conversions_UPD } from "./quantity_unit_conversions/quantity_unit_conversions_UPD";
import { quantity_unit_conversions_DEL } from "./quantity_unit_conversions/quantity_unit_conversions_DEL";
import { remove_conversions } from "./quantity_units/remove_conversions";
import { recipes_desired_servings_default } from "./recipes/recipes_desired_servings_default";
import { cascade_recipe_removal } from "./recipes/cascade_recipe_removal";
import { remove_recipe_from_meal_plans } from "./recipes/remove_recipe_from_meal_plans";
import { prevent_infinite_nested_recipes_INS } from "./recipes_nestings/prevent_infinite_nested_recipes_INS";
import { prevent_self_nested_recipes_INS } from "./recipes_nestings/prevent_self_nested_recipes_INS";
import { prevent_infinite_nested_recipes_UPD } from "./recipes_nestings/prevent_infinite_nested_recipes_UPD";
import { prevent_self_nested_recipes_UPD } from "./recipes_nestings/prevent_self_nested_recipes_UPD";
import { recipes_pos_qu_id_default } from "./recipes_pos/recipes_pos_qu_id_default";
import { shopping_list_defaults_INS } from "./shopping_list/shopping_list_defaults_INS";
import { shopping_list_defaults_UPD } from "./shopping_list/shopping_list_defaults_UPD";
import { remove_items_from_deleted_shopping_list } from "./shopping_lists/remove_items_from_deleted_shopping_list";
import { prevent_adding_no_own_stock_products_to_stock } from "./stock/prevent_adding_no_own_stock_products_to_stock";
import { set_products_default_location_if_empty_stock } from "./stock/set_products_default_location_if_empty_stock";
import { stock_log_INS } from "./stock_log/stock_log_INS";
import { set_products_default_location_if_empty_stock_log } from "./stock_log/set_products_default_location_if_empty_stock_log";
import { stock_log_UPD } from "./stock_log/stock_log_UPD";
import { stock_log_DEL } from "./stock_log/stock_log_DEL";
import { stock_next_use_INS } from "./stock_next_use/stock_next_use_INS";
import { stock_next_use_UPD } from "./stock_next_use/stock_next_use_UPD";
import { stock_next_use_DEL } from "./stock_next_use/stock_next_use_DEL";
import { userfield_values_special_handling_INS } from "./userfield_values/userfield_values_special_handling_INS";
import { prevent_empty_userfields_INS } from "./userfield_values/prevent_empty_userfields_INS";
import { prevent_empty_userfields_UPD } from "./userfield_values/prevent_empty_userfields_UPD";
import { cascade_userfield_removal } from "./userfields/cascade_userfield_removal";

/**
 * All 58 hooks in SQLite firing order (reference/db-triggers.md, `TRIGGER_SCHEMA`): grouped by
 * table, timing and event; within a group the most recently created legacy trigger comes first.
 * The repository (P1-04) runs them in this order.
 */
export const hooks: readonly AnyTriggerHook[] = [
  cascade_battery_removal,
  default_start_date_when_empty_INS,
  default_start_date_when_empty_UPD,
  cascade_chore_removal,
  create_internal_recipe,
  update_internal_recipe,
  remove_internal_recipe,
  prevent_internal_meal_plan_section_removal,
  prevent_adding_barcodes_for_not_existing_products,
  default_qu_INS,
  default_qu_UPD,
  cascade_change_qu_id_stock,
  enfore_product_nesting_level,
  prevent_self_referenced_parent_product_INS,
  products_default_qu_conversions_INS,
  products_INS,
  default_qu_id_price,
  default_qu_id_consume,
  enforce_min_stock_amount_for_cumulated_childs_INS,
  enforce_parent_product_id_null_when_empty_INS,
  prevent_self_referenced_parent_product_UPD,
  products_default_qu_conversions_UPD,
  products_UPD,
  cascade_change_qu_id_stock2,
  enforce_min_stock_amount_for_cumulated_childs_UPD,
  enforce_parent_product_id_null_when_empty_UPD,
  products_DELETE,
  cascade_product_removal,
  qu_conversions_custom_constraint_INS,
  qu_conversions_custom_constraint_UPD,
  quantity_unit_conversions_INS,
  quantity_unit_conversions_UPD,
  quantity_unit_conversions_DEL,
  remove_conversions,
  recipes_desired_servings_default,
  cascade_recipe_removal,
  remove_recipe_from_meal_plans,
  prevent_infinite_nested_recipes_INS,
  prevent_self_nested_recipes_INS,
  prevent_infinite_nested_recipes_UPD,
  prevent_self_nested_recipes_UPD,
  recipes_pos_qu_id_default,
  shopping_list_defaults_INS,
  shopping_list_defaults_UPD,
  remove_items_from_deleted_shopping_list,
  prevent_adding_no_own_stock_products_to_stock,
  set_products_default_location_if_empty_stock,
  stock_log_INS,
  set_products_default_location_if_empty_stock_log,
  stock_log_UPD,
  stock_log_DEL,
  stock_next_use_INS,
  stock_next_use_UPD,
  stock_next_use_DEL,
  userfield_values_special_handling_INS,
  prevent_empty_userfields_INS,
  prevent_empty_userfields_UPD,
  cascade_userfield_removal,
];

const byKey = new Map<string, AnyTriggerHook[]>();
for (const hook of hooks) {
  const key = `${hook.table}|${hook.timing}|${hook.event}`;
  const list = byKey.get(key) ?? [];
  list.push(hook);
  byKey.set(key, list);
}

/** The hooks of one table, timing and event, in firing order (empty if there are none). */
export function hooksFor(
  table: WriteTarget,
  timing: TriggerTiming,
  event: TriggerEvent,
): readonly AnyTriggerHook[] {
  return byKey.get(`${table}|${timing}|${event}`) ?? [];
}
