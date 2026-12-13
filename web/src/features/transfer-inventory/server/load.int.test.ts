// Owner WP: P5-10
import { describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";
import { getReadModel } from "@/server/readmodels";

import { setupFixtureDatabase } from "../../../../tests/helpers";

import { loadInventoryData, loadTransferData } from "./load";

const fx = setupFixtureDatabase("edge");

type Row = Record<string, unknown>;

const sortedNoCase = (names: string[]) =>
  [...names].sort((a, b) =>
    a.toLowerCase() < b.toLowerCase() ? -1 : a.toLowerCase() > b.toLowerCase() ? 1 : 0,
  );

describe("transfer and inventory page data (StockController::Transfer / Inventory)", () => {
  it("offers active own-stock products, in stock only for transfer", async () => {
    const ctx = fx.context();
    const view = (await getReadModel("products_view").query(ctx)) as Row[];
    const bookable = new Set(
      view
        .filter((r) => Number(r.active) === 1 && Number(r.no_own_stock) === 0)
        .map((r) => Number(r.id)),
    );
    const stock = (await getReadModel("stock_current").query(ctx)) as Row[];
    const inStock = new Set(
      stock.filter((r) => Number(r.amount_aggregated) > 0).map((r) => Number(r.product_id)),
    );

    const inventory = await loadInventoryData(ctx);
    expect(new Set(inventory.products.map((p) => p.id))).toEqual(bookable);
    const names = inventory.products.map((p) => p.name);
    expect(names).toEqual(sortedNoCase(names));

    const transfer = await loadTransferData(ctx);
    const ids = transfer.products.map((p) => p.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.length).toBeLessThan(inventory.products.length);
    for (const id of ids) {
      expect(bookable.has(id)).toBe(true);
      expect(inStock.has(id)).toBe(true);
    }
    expect(transfer.defaultTransferAmount).toBe(1);
  });

  it("lists active locations and stores with the freezer flag and the feature flags", async () => {
    const ctx = fx.context();
    const data = await loadInventoryData(ctx);
    const active = (
      (await createRepository(ctx).find("locations", { active: 1 })) as unknown as Row[]
    ).map((r) => Number(r.id));
    expect(data.locations.map((l) => l.id).sort((a, b) => a - b)).toEqual(
      active.sort((a, b) => a - b),
    );
    expect(data.locations.some((l) => l.is_freezer === 1)).toBe(true);
    expect(data.shoppingLocations.length).toBeGreaterThan(0);
    expect(data.flags).toEqual({
      locationTracking: true,
      priceTracking: true,
      bestBeforeTracking: true,
    });
    expect(data.showPurchasedDate).toBe(false);
    expect(data.formatOptions.decimalPlacesAmounts).toBeGreaterThanOrEqual(0);
  });
});
