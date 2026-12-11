import "server-only";

import type { ReadModel, ViewName } from "@/server/contracts";

import { batteries_current } from "./batteries_current";
import { chores_assigned_users_resolved } from "./chores_assigned_users_resolved";
import { chores_current } from "./chores_current";
import { chores_execution_average_frequency } from "./chores_execution_average_frequency";
import { chores_execution_timeline } from "./chores_execution_timeline";
import { chores_execution_users_statistics } from "./chores_execution_users_statistics";
import { meal_plan_internal_recipe_relation } from "./meal_plan_internal_recipe_relation";
import { permission_tree } from "./permission_tree";
import { product_barcodes_comma_separated } from "./product_barcodes_comma_separated";
import { product_barcodes_view } from "./product_barcodes_view";
import { product_qu_relations } from "./product_qu_relations";
import { products_average_price } from "./products_average_price";
import { products_current_price } from "./products_current_price";
import { products_current_substitutions } from "./products_current_substitutions";
import { products_last_purchased } from "./products_last_purchased";
import { products_price_history } from "./products_price_history";
import { products_resolved } from "./products_resolved";
import { products_view } from "./products_view";
import { products_volatile_status } from "./products_volatile_status";
import { quantity_unit_conversions_resolved } from "./quantity_unit_conversions_resolved";
import { quantity_units_resolved } from "./quantity_units_resolved";
import { recipes_missing_product_counts } from "./recipes_missing_product_counts";
import { recipes_nestings_resolved } from "./recipes_nestings_resolved";
import { recipes_pos_resolved } from "./recipes_pos_resolved";
import { recipes_resolved } from "./recipes_resolved";
import { shopping_lists_view } from "./shopping_lists_view";
import { stock_average_product_shelf_life } from "./stock_average_product_shelf_life";
import { stock_current } from "./stock_current";
import { stock_current_location_content } from "./stock_current_location_content";
import { stock_current_locations } from "./stock_current_locations";
import { stock_edited_entries } from "./stock_edited_entries";
import { stock_missing_products } from "./stock_missing_products";
import { stock_next_use } from "./stock_next_use";
import { stock_splits } from "./stock_splits";
import { tasks_current } from "./tasks_current";
import { uihelper_product_details } from "./uihelper_product_details";
import { uihelper_shopping_list } from "./uihelper_shopping_list";
import { uihelper_stock_current_overview } from "./uihelper_stock_current_overview";
import { uihelper_stock_entries } from "./uihelper_stock_entries";
import { uihelper_stock_journal } from "./uihelper_stock_journal";
import { uihelper_stock_journal_summary } from "./uihelper_stock_journal_summary";
import { uihelper_user_permissions } from "./uihelper_user_permissions";
import { user_permissions_resolved } from "./user_permissions_resolved";
import { userfield_values_resolved } from "./userfield_values_resolved";
import { users_dto } from "./users_dto";

/** All 45 legacy views → read models (ADR-004), keyed by view name. */
export const readModels = {
  batteries_current,
  chores_assigned_users_resolved,
  chores_current,
  chores_execution_average_frequency,
  chores_execution_timeline,
  chores_execution_users_statistics,
  meal_plan_internal_recipe_relation,
  permission_tree,
  product_barcodes_comma_separated,
  product_barcodes_view,
  product_qu_relations,
  products_average_price,
  products_current_price,
  products_current_substitutions,
  products_last_purchased,
  products_price_history,
  products_resolved,
  products_view,
  products_volatile_status,
  quantity_unit_conversions_resolved,
  quantity_units_resolved,
  recipes_missing_product_counts,
  recipes_nestings_resolved,
  recipes_pos_resolved,
  recipes_resolved,
  shopping_lists_view,
  stock_average_product_shelf_life,
  stock_current,
  stock_current_location_content,
  stock_current_locations,
  stock_edited_entries,
  stock_missing_products,
  stock_next_use,
  stock_splits,
  tasks_current,
  uihelper_product_details,
  uihelper_shopping_list,
  uihelper_stock_current_overview,
  uihelper_stock_entries,
  uihelper_stock_journal,
  uihelper_stock_journal_summary,
  uihelper_user_permissions,
  user_permissions_resolved,
  userfield_values_resolved,
  users_dto,
} as const satisfies { readonly [V in ViewName]: ReadModel<object> };

/** The read model of `view`, for generic consumers (`/api/objects`, parity tests). */
export function getReadModel(view: ViewName): ReadModel<object> {
  return readModels[view];
}
