// Owner WP: P2-07
import { afterEach, describe, expect, it, vi } from "vitest";

import { NotImplementedError } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

import { expectTriggerParity, setupFixtureDatabase } from "../../../../../../tests/helpers";
import { sequentialIds } from "../common";
import { BOOKING_TABLES, FIXTURE_TODAY, legacyBooking, legacyCompact } from "../common/testing";
import { inventoryProduct } from "./service";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("inventoryProduct: legacy parity (edge)", () => {
  it("more than in stock: inventory-correction purchase with the last price and store", () =>
    // Product 10: 24 in stock, last purchase price 0.85, no store; default due date +365 days
    parity(
      "edge",
      (oracle) => {
        legacyBooking(oracle, {
          product_id: 10,
          amount: 6,
          best_before_date: "2027-01-15",
          purchased_date: FIXTURE_TODAY,
          stock_id: "id0002",
          transaction_type: "inventory-correction",
          price: 0.85,
          location_id: null,
          transaction_id: "id0001",
          shopping_location_id: null,
          user_id: 1,
          note: null,
        });
        legacyCompact(oracle, 10);
      },
      (_repo, ctx) => inventoryProduct(ctx, 10, { newAmount: 30 }, { newId: sequentialIds() }),
      BOOKING_TABLES,
    ));

  it("tare weight: the new gross amount is passed to AddProduct", () =>
    // Product 9: 900 in stock, tare 350 → gross 1250; new gross 1300 books 50
    parity(
      "edge",
      (oracle) => {
        legacyBooking(oracle, {
          product_id: 9,
          amount: 50,
          best_before_date: "2999-12-31",
          purchased_date: "2026-01-10",
          stock_id: "id0002",
          transaction_type: "inventory-correction",
          price: 3,
          location_id: 4,
          transaction_id: "id0001",
          shopping_location_id: 2,
          user_id: 1,
          note: "jar",
        });
        legacyCompact(oracle, 9);
      },
      (_repo, ctx) =>
        inventoryProduct(
          ctx,
          9,
          {
            newAmount: 1300,
            locationId: 4,
            price: 3,
            shoppingLocationId: 2,
            purchasedDate: "2026-01-10",
            note: "jar",
          },
          { newId: sequentialIds() },
        ),
      BOOKING_TABLES,
    ));
});

describe("inventoryProduct: behaviour (edge)", () => {
  const fx = setupFixtureDatabase("edge");
  afterEach(() => fx.reseed());

  it.each([
    ["unknown product", 999, 1, "Product does not exist or is inactive"],
    ["inactive product", 19, 1, "Product does not exist or is inactive"],
    ["same amount", 10, 24, "The new amount cannot equal the current stock amount"],
    [
      "tare weight: same gross amount",
      9,
      1250,
      "The new amount cannot equal the current stock amount",
    ],
  ] as const)("error: %s", async (_name, productId, newAmount, message) => {
    await expect(inventoryProduct(fx.context(), productId, { newAmount })).rejects.toThrow(message);
  });

  it("less than in stock: consumes the difference (inventory-correction)", async () => {
    const consume = vi.fn(() => Promise.resolve("tx-consume"));
    const ctx = fx.context();
    await expect(inventoryProduct(ctx, 10, { newAmount: 20 }, { consume })).resolves.toBe(
      "tx-consume",
    );
    expect(consume).toHaveBeenCalledWith(ctx, 10, 4, expect.anything());
  });

  it("tare weight, less: consumes with the new gross amount (ConsumeProduct handles tare)", async () => {
    const consume = vi.fn(() => Promise.resolve("tx"));
    await inventoryProduct(fx.context(), 9, { newAmount: 1000 }, { consume });
    expect(consume).toHaveBeenCalledWith(expect.anything(), 9, 1000, expect.anything());
  });

  it("less than in stock without consumeProduct (P2-08): not implemented, nothing written", async () => {
    const before = await createRepository(fx.context()).count("stock_log");
    await expect(inventoryProduct(fx.context(), 10, { newAmount: 20 })).rejects.toThrow(
      NotImplementedError,
    );
    expect(await createRepository(fx.context()).count("stock_log")).toBe(before);
  });

  it("explicit price, store and purchased date override the defaults", async () => {
    const id = await inventoryProduct(fx.context(), 10, {
      newAmount: 25,
      price: 1.1,
      shoppingLocationId: 1,
      purchasedDate: "2026-01-01",
      bestBeforeDate: "2026-06-01",
      locationId: 5,
    });
    const [row] = await createRepository(fx.context()).find("stock_log", { transaction_id: id });
    expect(row).toMatchObject({
      amount: 1,
      price: 1.1,
      shopping_location_id: 1,
      purchased_date: "2026-01-01",
      best_before_date: "2026-06-01",
      location_id: 5,
      transaction_type: "inventory-correction",
    });
  });
});
