import "server-only";

import type { ModelRegistry, TableName } from "@/server/contracts";

import { api_keys } from "./api_keys";
import { batteries } from "./batteries";
import { battery_charge_cycles } from "./battery_charge_cycles";
import { cache__products_average_price } from "./cache__products_average_price";
import { cache__products_last_purchased } from "./cache__products_last_purchased";
import { cache__quantity_unit_conversions_resolved } from "./cache__quantity_unit_conversions_resolved";
import { chores } from "./chores";
import { chores_log } from "./chores_log";
import { equipment } from "./equipment";
import { locations } from "./locations";
import { meal_plan } from "./meal_plan";
import { meal_plan_sections } from "./meal_plan_sections";
import { permission_hierarchy } from "./permission_hierarchy";
import { product_barcodes } from "./product_barcodes";
import { product_groups } from "./product_groups";
import { products } from "./products";
import { quantity_unit_conversions } from "./quantity_unit_conversions";
import { quantity_units } from "./quantity_units";
import { recipes } from "./recipes";
import { recipes_nestings } from "./recipes_nestings";
import { recipes_pos } from "./recipes_pos";
import { sessions } from "./sessions";
import { shopping_list } from "./shopping_list";
import { shopping_lists } from "./shopping_lists";
import { shopping_locations } from "./shopping_locations";
import { stock } from "./stock";
import { stock_log } from "./stock_log";
import { task_categories } from "./task_categories";
import { tasks } from "./tasks";
import { user_permissions } from "./user_permissions";
import { user_settings } from "./user_settings";
import { userentities } from "./userentities";
import { userfield_values } from "./userfield_values";
import { userfields } from "./userfields";
import { userobjects } from "./userobjects";
import { users } from "./users";

/**
 * All 36 legacy tables → Mongoose models (P1-05, P1-06). Only `src/server/db/**`,
 * `readmodels/**` and `hooks/**` may import models (lint rule); everything else goes through the
 * repository.
 */
export const models: ModelRegistry = {
  api_keys,
  batteries,
  battery_charge_cycles,
  cache__products_average_price,
  cache__products_last_purchased,
  cache__quantity_unit_conversions_resolved,
  chores,
  chores_log,
  equipment,
  locations,
  meal_plan,
  meal_plan_sections,
  permission_hierarchy,
  product_barcodes,
  product_groups,
  products,
  quantity_unit_conversions,
  quantity_units,
  recipes,
  recipes_nestings,
  recipes_pos,
  sessions,
  shopping_list,
  shopping_lists,
  shopping_locations,
  stock,
  stock_log,
  task_categories,
  tasks,
  user_permissions,
  user_settings,
  userentities,
  userfield_values,
  userfields,
  userobjects,
  users,
};

/** The model of `table`. */
export function getModel<T extends TableName>(table: T): ModelRegistry[T] {
  return models[table];
}
