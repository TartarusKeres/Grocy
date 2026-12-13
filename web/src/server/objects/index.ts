import "server-only";

// Owner WP: P3-02
/**
 * The generic entity service behind `/api/objects/{entity}[/{objectId}]`: port of
 * `GenericEntityApiController` (controllers/Api/GenericEntityApiController.php) and of the query
 * parsing in `BaseApiController::QueryData`/`FilterData`.
 *
 * - Tables are read and written through the repository (hooks run). Listing filters in memory with
 *   P1-07's executor on the raw rows (`''` kept, so SQLite comparison rules hold), then returns `''`
 *   as `null`.
 * - Views exposed as entities are served by their read models (`query` option).
 * - ADR-011: no userfields are embedded (legacy added `userfields`); dropped entities are not
 *   exposed (P1-08's `exposure.ts`).
 */
import {
  GrocyError,
  HttpError,
  PERMISSION,
  PermissionMissingError,
  TABLE_NAMES,
  VIEW_NAMES,
  type PermissionName,
  type QueryAst,
  type QueryCondition,
  type QueryOperator,
  type RequestContext,
  type TableName,
  type ViewName,
} from "@/server/contracts";
import {
  canDeleteEntity,
  canEditEntity,
  canListEntity,
  editRequiresAdmin,
  type ExposedEntity,
} from "@/server/api/exposure";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";
import { applyInMemory, fromLegacyAst, parseOrder, schemaInfoForTable } from "@/server/query";
import { getReadModel } from "@/server/readmodels";
import { addMissingProductsToShoppingList, phpBool } from "@/server/services/shopping-list";

type Row = Record<string, unknown>;

/** Legacy error texts (GenericEntityApiController). */
export const NOT_EXPOSED = "Entity does not exist or is not exposed";
export const INVALID_ENTITY = "Invalid entity";
export const OBJECT_NOT_FOUND = "Object not found";

/** An error the route answers as `{"error_message"}` with `status` (legacy `GenericErrorResponse`). */
export class ObjectsError extends HttpError {}

const TABLES: ReadonlySet<string> = new Set(TABLE_NAMES);
const VIEWS: ReadonlySet<string> = new Set(VIEW_NAMES);

function isTable(entity: string): entity is TableName {
  return TABLES.has(entity);
}

function isView(entity: string): entity is ViewName {
  return VIEWS.has(entity);
}

// ---------------------------------------------------------------------------------------------
// Permissions

type WriteAction = "add" | "edit" | "delete";

/**
 * The permission `AddObject`/`EditObject`/`DeleteObject` check before anything else, or `null`
 * (`api_keys` on delete: always allowed; the entity itself is dropped by ADR-011).
 */
export function writePermission(entity: string, action: WriteAction): PermissionName | null {
  if (entity === "shopping_list" || entity === "shopping_lists") {
    return action === "delete"
      ? PERMISSION.SHOPPINGLIST_ITEMS_DELETE
      : PERMISSION.SHOPPINGLIST_ITEMS_ADD;
  }
  if (entity === "recipes" || entity === "recipes_pos" || entity === "recipes_nestings") {
    return PERMISSION.RECIPES;
  }
  if (entity === "meal_plan") return PERMISSION.RECIPES_MEALPLAN;
  if (entity === "equipment") return PERMISSION.EQUIPMENT;
  if (entity === "api_keys" && action === "delete") return null;
  return PERMISSION.MASTER_DATA_EDIT;
}

function checkPermission(ctx: RequestContext, permission: PermissionName | null): void {
  if (permission && !ctx.permissions.has(permission)) {
    throw new PermissionMissingError(permission);
  }
}

function checkWriteAccess(ctx: RequestContext, entity: string, action: WriteAction): ExposedEntity {
  checkPermission(ctx, writePermission(entity, action));
  const allowed = action === "delete" ? canDeleteEntity(entity) : canEditEntity(entity);
  if (!allowed) {
    throw new ObjectsError(400, action === "delete" ? INVALID_ENTITY : NOT_EXPOSED);
  }
  const exposed = entity as ExposedEntity;
  if (editRequiresAdmin(exposed)) checkPermission(ctx, PERMISSION.ADMIN);
  return exposed;
}

function writableTable(entity: ExposedEntity): TableName {
  // Every editable/deletable exposed entity is a table (the exposed views are all NoEdit/NoDelete).
  if (!isTable(entity)) throw new ObjectsError(400, NOT_EXPOSED);
  return entity;
}

// ---------------------------------------------------------------------------------------------
// Query parameters

const PATTERN_FIELD = "[A-Za-z_][A-Za-z0-9_]+";
const PATTERN_OPERATOR = "!?((>=)|(<=)|=|~|<|>|(§))";
// PHP: '[A-Za-z\p{L}\p{M}0-9*_.$#^| -\\\]+' = the class [A-Za-z\p{L}\p{M}0-9*_.$#^| -\\] (a range
// from space to backslash), one or more.
const PATTERN_VALUE = "[A-Za-z\\p{L}\\p{M}0-9*_.$#^| -\\\\]+";
const CONDITION = new RegExp(
  `(?<field>${PATTERN_FIELD})(?<op>${PATTERN_OPERATOR})(?<value>${PATTERN_VALUE})`,
  "u",
);

/** Port of the `preg_match` in `FilterData`: an unanchored search, like legacy. */
export function parseCondition(text: string): QueryCondition {
  const groups = CONDITION.exec(text)?.groups;
  if (!groups?.field || !groups.op || groups.value === undefined) {
    throw new GrocyError("Invalid query");
  }
  return {
    field: groups.field,
    operator: groups.op as QueryOperator,
    value: groups.value,
    orNull: groups.value.toLowerCase() === "null",
  };
}

/** PHP `intval` of a query-string value: leading integer, else 0. */
function intval(text: string): number {
  const match = /^\s*[+-]?\d+/.exec(text);
  return match ? Number.parseInt(match[0], 10) : 0;
}

/**
 * Port of `QueryData`'s input handling: `query[]=<field><op><value>` (also `query[0]=…`), `order`,
 * `limit`, `offset`, as a {@link QueryAst}.
 */
export function parseObjectsQuery(params: URLSearchParams): QueryAst {
  const conditions: QueryCondition[] = [];
  for (const [key, value] of params) {
    if (/^query\[\d*\]$/.test(key)) conditions.push(parseCondition(value));
  }
  const limit = params.get("limit");
  const offset = params.get("offset");
  const order = params.get("order");
  return {
    conditions,
    ...(order !== null ? { order: parseOrder(order) } : {}),
    ...(limit !== null ? { limit: intval(limit) } : {}),
    ...(offset !== null ? { offset: intval(offset) } : {}),
  };
}

// ---------------------------------------------------------------------------------------------
// Reads

function emptyAsNull(row: Row): Row {
  const out: Row = {};
  for (const [key, value] of Object.entries(row)) out[key] = value === "" ? null : value;
  return out;
}

/** SQLite `id = '<objectId>'` on an INTEGER column: the id, or `null` when nothing can match. */
function objectIdOf(objectId: string): number | null {
  const trimmed = objectId.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  return Number.isInteger(n) ? n : null;
}

/** Port of `GetObjects` (without userfields, ADR-011). */
export async function listObjects(
  ctx: RequestContext,
  entity: string,
  query: QueryAst,
): Promise<Row[]> {
  if (!canListEntity(entity)) throw new ObjectsError(400, NOT_EXPOSED);
  if (isView(entity)) {
    return (await getReadModel(entity).query(ctx, { query })) as Row[];
  }
  const table = entity as TableName;
  const rows = (await createRepository(ctx, { raw: true }).find(table)) as unknown as Row[];
  return applyInMemory(rows, fromLegacyAst(query), schemaInfoForTable(table)).map(emptyAsNull);
}

/** Port of `GetObject` (without userfields, ADR-011). */
export async function getObject(
  ctx: RequestContext,
  entity: string,
  objectId: string,
): Promise<Row> {
  if (!canListEntity(entity)) throw new ObjectsError(400, NOT_EXPOSED);
  const id = objectIdOf(objectId);
  let row: Row | undefined;
  if (id !== null) {
    if (isView(entity)) {
      const rows = await getReadModel(entity).query(ctx, { where: { id } as never, limit: 1 });
      row = rows[0] as Row | undefined;
    } else {
      row = ((await createRepository(ctx).findById(entity as TableName, id)) ?? undefined) as
        Row | undefined;
    }
  }
  if (!row) throw new ObjectsError(404, OBJECT_NOT_FOUND);
  return row;
}

// ---------------------------------------------------------------------------------------------
// Writes

/** Legacy controllers catch every exception of the write and answer 400 with its message. */
async function asGenericError<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof GrocyError && !(error instanceof HttpError)) {
      throw new ObjectsError(400, error.message, { cause: error });
    }
    throw error;
  }
}

/**
 * Port of `AddObject`: inserts `body` (already parsed and filtered) into the entity's table and
 * returns the new id.
 *
 * Like legacy, it then runs `StockService::AddMissingProductsToShoppingList` for `products` when
 * the user setting `shopping_list_auto_add_below_min_stock_amount` is on (P2-09).
 */
export async function addObject(ctx: RequestContext, entity: string, body: Row): Promise<number> {
  const table = writableTable(checkWriteAccess(ctx, entity, "add"));
  return asGenericError(() =>
    withTransaction(async () => {
      const id = await createRepository(ctx).insert(table, body as never);
      await autoAddMissingProducts(ctx, table);
      return id;
    }),
  );
}

/**
 * The products auto-add of `AddObject`/`EditObject` (GenericEntityApiController.php): after a
 * `products` write, add the products below their minimum stock amount to the user's list.
 */
async function autoAddMissingProducts(ctx: RequestContext, table: TableName): Promise<void> {
  if (table !== "products") return;
  if (!phpBool(await ctx.userSettings.get("shopping_list_auto_add_below_min_stock_amount"))) return;
  const listId = await ctx.userSettings.get(
    "shopping_list_auto_add_below_min_stock_amount_list_id",
  );
  await addMissingProductsToShoppingList(ctx, Number(listId));
}

/** Port of `EditObject` (see {@link addObject} for the products auto-add). */
export async function editObject(
  ctx: RequestContext,
  entity: string,
  objectId: string,
  body: Row,
): Promise<void> {
  const table = writableTable(checkWriteAccess(ctx, entity, "edit"));
  await asGenericError(() =>
    withTransaction(async () => {
      const repo = createRepository(ctx);
      const id = objectIdOf(objectId);
      if (id === null || (await repo.findById(table, id)) === null) {
        throw new ObjectsError(400, OBJECT_NOT_FOUND);
      }
      await repo.update(table, { id } as never, body as never);
      await autoAddMissingProducts(ctx, table);
    }),
  );
}

/** Port of `DeleteObject`. */
export async function deleteObject(
  ctx: RequestContext,
  entity: string,
  objectId: string,
): Promise<void> {
  const table = writableTable(checkWriteAccess(ctx, entity, "delete"));
  const repo = createRepository(ctx);
  const id = objectIdOf(objectId);
  if (id === null || (await repo.findById(table, id)) === null) {
    throw new ObjectsError(400, OBJECT_NOT_FOUND);
  }
  await repo.delete(table, { id } as never);
}
