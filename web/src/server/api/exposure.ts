import "server-only";

// Owner WP: P1-08
/**
 * Entity exposure for `/api/objects/{entity}`: the `ExposedEntity*` enums of `grocy.openapi.json`
 * (read by `GenericEntityApiController::IsValidExposedEntity` and friends), without the entities
 * ADR-011 drops (batteries, battery charge cycles, tasks, task categories, equipment, userfields,
 * userentities, userobjects, api_keys). `exposure.test.ts` keeps this in step with the spec.
 */

/** Port of the `ExposedEntity` enum. */
export const EXPOSED_ENTITIES = [
  "products",
  "chores",
  "product_barcodes",
  "locations",
  "quantity_units",
  "quantity_unit_conversions",
  "shopping_list",
  "shopping_lists",
  "shopping_locations",
  "recipes",
  "recipes_pos",
  "recipes_nestings",
  "product_groups",
  "meal_plan",
  "stock_log",
  "stock",
  "stock_current_locations",
  "chores_log",
  "meal_plan_sections",
  "products_last_purchased",
  "products_average_price",
  "quantity_unit_conversions_resolved",
  "recipes_pos_resolved",
  "product_barcodes_view",
  "permission_hierarchy",
  "uihelper_shopping_list",
  "sessions",
] as const;

export type ExposedEntity = (typeof EXPOSED_ENTITIES)[number];

/** `ExposedEntityNoListing`: not readable through `/objects`. */
export const NO_LISTING_ENTITIES: ReadonlySet<ExposedEntity> = new Set(["sessions"]);

/** `ExposedEntityNoEdit`: no `POST`/`PUT`. */
export const NO_EDIT_ENTITIES: ReadonlySet<ExposedEntity> = new Set([
  "stock_log",
  "stock",
  "stock_current_locations",
  "chores_log",
  "products_last_purchased",
  "products_average_price",
  "quantity_unit_conversions_resolved",
  "recipes_pos_resolved",
  "product_barcodes_view",
  "permission_hierarchy",
  "uihelper_shopping_list",
  "sessions",
]);

/** `ExposedEntityNoDelete`: no `DELETE`. */
export const NO_DELETE_ENTITIES: ReadonlySet<ExposedEntity> = new Set([
  "stock_log",
  "stock",
  "stock_current_locations",
  "chores_log",
  "products_last_purchased",
  "products_average_price",
  "quantity_unit_conversions_resolved",
  "recipes_pos_resolved",
  "product_barcodes_view",
  "permission_hierarchy",
  "uihelper_shopping_list",
]);

/** `ExposedEntityEditRequiresAdmin`: editing needs `ADMIN` (empty in the legacy spec). */
export const EDIT_REQUIRES_ADMIN_ENTITIES: ReadonlySet<ExposedEntity> = new Set();

const EXPOSED: ReadonlySet<string> = new Set(EXPOSED_ENTITIES);

/** Port of `IsValidExposedEntity`. */
export function isExposedEntity(entity: string): entity is ExposedEntity {
  return EXPOSED.has(entity);
}

/** `GetObjects`/`GetObject`: exposed and listable. */
export function canListEntity(entity: string): entity is ExposedEntity {
  return isExposedEntity(entity) && !NO_LISTING_ENTITIES.has(entity);
}

/** `AddObject`/`EditObject`: exposed and editable. */
export function canEditEntity(entity: string): entity is ExposedEntity {
  return isExposedEntity(entity) && !NO_EDIT_ENTITIES.has(entity);
}

/** `DeleteObject`: exposed and deletable. */
export function canDeleteEntity(entity: string): entity is ExposedEntity {
  return isExposedEntity(entity) && !NO_DELETE_ENTITIES.has(entity);
}

/** Port of `IsEntityWithEditRequiresAdmin`. */
export function editRequiresAdmin(entity: ExposedEntity): boolean {
  return EDIT_REQUIRES_ADMIN_ENTITIES.has(entity);
}
