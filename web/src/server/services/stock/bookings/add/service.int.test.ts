// Owner WP: P2-07
import { afterEach, describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";

import { expectTriggerParity, setupFixtureDatabase } from "../../../../../../tests/helpers";
import { sequentialIds } from "../common";
import {
  BOOKING_TABLES,
  FIXTURE_TODAY,
  legacyBooking,
  legacyCompact,
  type SqlValues,
} from "../common/testing";
import { addProduct } from "./service";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("addProduct: legacy parity (edge)", () => {
  it("purchase: one stock entry and its log row", () =>
    parity(
      "edge",
      (oracle) => {
        legacyBooking(oracle, {
          product_id: 10,
          amount: 2,
          best_before_date: "2026-03-01",
          purchased_date: "2026-01-14",
          stock_id: "id0002",
          transaction_type: "purchase",
          price: 1.5,
          location_id: 5,
          transaction_id: "id0001",
          shopping_location_id: 1,
          user_id: 1,
          note: "six-pack",
        });
        legacyCompact(oracle, 10);
      },
      (_repo, ctx) =>
        addProduct(
          ctx,
          10,
          {
            amount: 2,
            bestBeforeDate: "2026-03-01",
            purchasedDate: "2026-01-14",
            price: 1.5,
            locationId: 5,
            shoppingLocationId: 1,
            note: "six-pack",
          },
          { newId: sequentialIds() },
        ),
      BOOKING_TABLES,
    ));

  it("purchase equal to an existing entry: compacted into it", () => {
    // Same columns as stock row 24 (product 10): merged, the older stock_id kept
    const values: SqlValues = {
      product_id: 10,
      amount: 3,
      best_before_date: "2026-01-20",
      purchased_date: "2026-01-15",
      price: 0.85,
      location_id: 2,
      shopping_location_id: null,
      note: null,
    };
    return parity(
      "edge",
      (oracle) => {
        legacyBooking(oracle, {
          ...values,
          stock_id: "id0002",
          transaction_type: "purchase",
          transaction_id: "id0001",
          user_id: 1,
        });
        legacyCompact(oracle, 10);
      },
      (_repo, ctx) =>
        addProduct(
          ctx,
          10,
          {
            amount: 3,
            bestBeforeDate: "2026-01-20",
            purchasedDate: "2026-01-15",
            price: 0.85,
            locationId: 2,
          },
          { newId: sequentialIds() },
        ),
      BOOKING_TABLES,
    );
  });

  it("label per unit: one entry per whole unit, x-prefixed stock ids, not compacted", () =>
    parity(
      "edge",
      (oracle) => {
        for (const stockId of ["xid0002", "xid0003"]) {
          legacyBooking(oracle, {
            product_id: 13,
            amount: 1,
            best_before_date: "2026-02-05",
            purchased_date: FIXTURE_TODAY,
            stock_id: stockId,
            transaction_type: "self-production",
            price: null,
            location_id: null,
            transaction_id: "id0001",
            shopping_location_id: null,
            user_id: 1,
            note: null,
          });
        }
        legacyCompact(oracle, 13);
      },
      (_repo, ctx) =>
        addProduct(
          ctx,
          13,
          {
            amount: 2.5,
            transactionType: "self-production",
            purchasedDate: FIXTURE_TODAY,
            stockLabelType: 2,
          },
          { newId: sequentialIds() },
        ),
      BOOKING_TABLES,
    ));

  it("tare weight: books the gross amount minus stock and container", () =>
    parity(
      "edge",
      (oracle) => {
        legacyBooking(oracle, {
          product_id: 9,
          amount: 50,
          best_before_date: "2999-12-31",
          purchased_date: FIXTURE_TODAY,
          stock_id: "id0002",
          transaction_type: "purchase",
          price: 2.5,
          location_id: 4,
          transaction_id: "id0001",
          shopping_location_id: null,
          user_id: 1,
          note: null,
        });
        legacyCompact(oracle, 9);
      },
      (_repo, ctx) =>
        addProduct(
          ctx,
          9,
          { amount: 1300, purchasedDate: FIXTURE_TODAY, price: 2.5, locationId: 4 },
          { newId: sequentialIds() },
        ),
      BOOKING_TABLES,
    ));
});

describe("addProduct: behaviour (edge)", () => {
  const fx = setupFixtureDatabase("edge");
  afterEach(() => fx.reseed());

  const lastStock = async (productId: number) => {
    const rows = await createRepository(fx.context()).find("stock", { product_id: productId });
    return rows.at(-1)!;
  };

  it.each([
    ["default days", 1, null, {}, "2026-01-25"],
    ["no default days: today", 5, null, {}, FIXTURE_TODAY],
    ["never overdue", 6, null, {}, "2999-12-31"],
    ["freezer: days after freezing", 1, 3, {}, "2026-03-16"],
    ["freezer: after-freezing 0 = today", 3, 3, {}, FIXTURE_TODAY],
    [
      "freezing disabled: default days",
      1,
      3,
      { FEATURE_FLAG_STOCK_PRODUCT_FREEZING: false },
      "2026-01-25",
    ],
    ["non-freezer location: default days", 11, 2, {}, "2026-01-17"],
  ] as const)("default due date: %s", async (_name, productId, locationId, settings, expected) => {
    await addProduct(fx.context({ settings }), productId, {
      amount: 1,
      locationId,
      bestBeforeDate: "",
      purchasedDate: FIXTURE_TODAY,
    });
    expect((await lastStock(productId)).best_before_date).toBe(expected);
  });

  it("returns a uniqid() transaction id and reuses a given one", async () => {
    const id = await addProduct(fx.context(), 5, { amount: 1, purchasedDate: FIXTURE_TODAY });
    expect(id).toMatch(/^[0-9a-f]{13}$/);
    const given = await addProduct(fx.context(), 5, {
      amount: 1,
      purchasedDate: "2026-01-01",
      transactionId: "my-tx",
    });
    expect(given).toBe("my-tx");
    const log = await createRepository(fx.context()).find("stock_log", { transaction_id: "my-tx" });
    expect(log).toHaveLength(1);
  });

  it("addExactAmount on a tare weight product adds the given net amount", async () => {
    await addProduct(fx.context(), 9, { amount: 40, addExactAmount: true, locationId: 4 });
    const log = await createRepository(fx.context()).find("stock_log", { product_id: 9 });
    expect(log.at(-1)!.amount).toBe(40);
  });

  it("the location is checked only when the due date is defaulted", async () => {
    await addProduct(fx.context(), 5, { amount: 1, locationId: 6, bestBeforeDate: "2026-05-01" });
    expect((await lastStock(5)).location_id).toBe(6);
  });

  it.each([
    ["unknown product", 999, { amount: 1 }, "Product does not exist or is inactive"],
    ["inactive product", 19, { amount: 1 }, "Product does not exist or is inactive"],
    ["amount 0", 5, { amount: 0 }, "Amount can't be <= 0"],
    ["negative amount", 5, { amount: -1 }, "Amount can't be <= 0"],
    [
      "tare weight: gross not above container + stock",
      9,
      { amount: 1250 },
      "The amount cannot be lower or equal than the defined tare weight + current stock amount",
    ],
    ["inactive location", 5, { amount: 1, locationId: 6 }, "Location does not exist"],
    ["unknown location", 5, { amount: 1, locationId: 99 }, "Location does not exist"],
    [
      "no own stock (trigger)",
      2,
      { amount: 1 },
      "no_own_stock = 1 products can't be added to stock",
    ],
    [
      "invalid transaction type",
      5,
      { amount: 1, transactionType: "consume" },
      "Transaction type consume is not valid (StockService.AddProduct)",
    ],
  ] as const)("error: %s", async (_name, productId, input, message) => {
    const before = await createRepository(fx.context()).count("stock_log");
    await expect(addProduct(fx.context(), productId, input)).rejects.toThrow(message);
    expect(await createRepository(fx.context()).count("stock_log")).toBe(before);
  });
});
