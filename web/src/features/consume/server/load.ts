// Owner WP: P5-09
import "server-only";

import type { PickerProduct } from "@/components/grocy/product-picker";
import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getFormatOptions } from "@/server/i18n";
import { getReadModel } from "@/server/readmodels";

import type { ConsumePageData, ConsumeQuery, NamedOption } from "../types";

type Row = Record<string, unknown>;
type SearchParams = Record<string, string | string[] | undefined>;

function fold(s: string): string {
  return s.replace(/[A-Z]/g, (c) => c.toLowerCase());
}

/** SQLite `ORDER BY name` (binary), ties by id. */
function byName(a: NamedOption, b: NamedOption): number {
  return a.name < b.name ? -1 : a.name > b.name ? 1 : a.id - b.id;
}

/** SQLite `ORDER BY name COLLATE NOCASE`, ties by id. */
function byNameNoCase(a: NamedOption, b: NamedOption): number {
  const x = fold(a.name);
  const y = fold(b.name);
  return x < y ? -1 : x > y ? 1 : a.id - b.id;
}

/**
 * Port of `StockController::Consume`: active products with stock (`products_view` where
 * `active = 1` and the id is in `stock_current` with `amount_aggregated > 0`), normal recipes.
 * Locations, units and conversions are loaded per product on the client.
 */
export async function loadConsumePageData(ctx: RequestContext): Promise<ConsumePageData> {
  const [products, stock, recipes, formatOptions] = await Promise.all([
    getReadModel("products_view").query(ctx) as Promise<Row[]>,
    getReadModel("stock_current").query(ctx) as Promise<Row[]>,
    createRepository(ctx).find("recipes", { type: "normal" }),
    getFormatOptions(ctx),
  ]);
  const inStock = new Set(
    stock.filter((s) => Number(s.amount_aggregated) > 0).map((s) => Number(s.product_id)),
  );
  const pickerProducts: PickerProduct[] = products
    .filter((p) => Number(p.active) === 1 && inStock.has(Number(p.id)))
    .map((p) => ({
      id: Number(p.id),
      name: String(p.name ?? ""),
      barcodes: typeof p.barcodes === "string" ? p.barcodes : null,
    }))
    .sort(byName);
  return {
    products: pickerProducts,
    recipes: recipes
      .map((r) => ({ id: Number(r.id), name: String(r.name ?? "") }))
      .sort(byNameNoCase),
    formatOptions,
  };
}

function param(sp: SearchParams, name: string): string | undefined {
  const value = sp[name];
  return Array.isArray(value) ? value.at(-1) : value;
}

/** The page's own query parameters (`embedded`, `locationId`, `stockId`). */
export function parseConsumeQuery(sp: SearchParams): ConsumeQuery {
  const location = param(sp, "locationId");
  const locationId = location !== undefined && /^\d+$/.test(location) ? Number(location) : null;
  const stockId = param(sp, "stockId");
  return {
    embedded: sp.embedded !== undefined,
    locationId,
    stockId: stockId ? stockId : null,
  };
}
