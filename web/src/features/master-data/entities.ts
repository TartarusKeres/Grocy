// Owner WP: P5-04
/**
 * The three "simple" master data entities (legacy `locations`, `shoppinglocations` and
 * `productgroups` lists and their forms): same list layout (Name, Description), same form (Name,
 * Active, Description) plus the entity's extras. Strings are the legacy English wording.
 */

export type SimpleEntityKind = "location" | "shopping-location" | "product-group";

export type SimpleEntityTable = "locations" | "shopping_locations" | "product_groups";

export interface SimpleEntityConfig {
  readonly kind: SimpleEntityKind;
  /** `/api/objects/{entity}`. */
  readonly entity: SimpleEntityTable;
  /** List title. */
  readonly listTitle: string;
  /** Legacy DataTable id (user setting key of the table state). */
  readonly tableId: string;
  readonly listPath: string;
  /** Edit page path: `${editPath}/${id}` or `${editPath}/new`. */
  readonly editPath: string;
  readonly createTitle: string;
  readonly editTitle: string;
  /** Delete confirm, `%s` = name. */
  readonly deleteConfirm: string;
  readonly emptyTitle: string;
}

export const SIMPLE_ENTITIES: Readonly<Record<SimpleEntityKind, SimpleEntityConfig>> = {
  location: {
    kind: "location",
    entity: "locations",
    listTitle: "Locations",
    tableId: "locations-table",
    listPath: "/locations",
    editPath: "/location",
    createTitle: "Create location",
    editTitle: "Edit location",
    deleteConfirm: 'Are you sure you want to delete location "%s"?',
    emptyTitle: "No locations yet",
  },
  "shopping-location": {
    kind: "shopping-location",
    entity: "shopping_locations",
    listTitle: "Stores",
    tableId: "shoppinglocations-table",
    listPath: "/shoppinglocations",
    editPath: "/shoppinglocation",
    createTitle: "Create store",
    editTitle: "Edit store",
    deleteConfirm: 'Are you sure you want to delete store "%s"?',
    emptyTitle: "No stores yet",
  },
  "product-group": {
    kind: "product-group",
    entity: "product_groups",
    listTitle: "Product groups",
    tableId: "productgroups-table",
    listPath: "/productgroups",
    editPath: "/productgroup",
    createTitle: "Create product group",
    editTitle: "Edit product group",
    deleteConfirm: 'Are you sure you want to delete product group "%s"?',
    emptyTitle: "No product groups yet",
  },
};

/** Tooltip of the location form's "Is freezer" checkbox (legacy wording). */
export const IS_FREEZER_HINT =
  "When moving products from/to a freezer location, the products due date is automatically adjusted according to the product settings";

/** Legacy list quirk: the search value `all` clears the filter. */
export function effectiveSearch(search: string): string {
  return search.trim().toLowerCase() === "all" ? "" : search;
}

/** Case-insensitive name order (legacy `ORDER BY name COLLATE NOCASE`). */
export function byNameNoCase<T extends { readonly name: string }>(a: T, b: T): number {
  const x = a.name.toLowerCase();
  const y = b.name.toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
}
