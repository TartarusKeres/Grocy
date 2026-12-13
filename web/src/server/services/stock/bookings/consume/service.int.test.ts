// Owner WP: P2-08
import { afterEach, describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";

import { expectTriggerParity, setupFixtureDatabase } from "../../../../../../tests/helpers";
import { sequentialIds } from "../common";
import { BOOKING_TABLES } from "../common/testing";
import { consumeProduct } from "./service";
import { legacyConsumeEntry } from "./testing";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};
const ids = () => ({ newId: sequentialIds() });

describe("consumeProduct: legacy parity (edge)", () => {
  it("default order: the opened entry first, then the first due one is split", () =>
    // Milk (1): entry 2 (opened, 750) whole, then entry 22 (1000, due 2026-01-17) split
    parity(
      "edge",
      (oracle) => {
        legacyConsumeEntry(oracle, 2, 750, { transaction_id: "id0001" });
        legacyConsumeEntry(oracle, 22, 750, { transaction_id: "id0001" });
      },
      (_repo, ctx) => consumeProduct(ctx, 1, { amount: 1500 }, ids()),
      BOOKING_TABLES,
    ));

  it("default consume location first; spoiled, recipe id, location filter", () =>
    // Beer (10) at the Fridge (2, its default consume location): entry 12 (opened) then 24
    parity(
      "edge",
      (oracle) => {
        legacyConsumeEntry(oracle, 12, 1, { transaction_id: "id0001", spoiled: 1, recipe_id: 1 });
        legacyConsumeEntry(oracle, 24, 2, { transaction_id: "id0001", spoiled: 1, recipe_id: 1 });
      },
      (_repo, ctx) =>
        consumeProduct(ctx, 10, { amount: 3, spoiled: true, recipeId: 1, locationId: 2 }, ids()),
      BOOKING_TABLES,
    ));

  it("specific stock entry, inventory-correction, given transaction id", () =>
    parity(
      "edge",
      (oracle) =>
        legacyConsumeEntry(oracle, 3, 400, {
          transaction_id: "tx",
          transaction_type: "inventory-correction",
        }),
      (_repo, ctx) =>
        consumeProduct(
          ctx,
          1,
          {
            amount: 400,
            specificStockEntryId: "6968d6c007faa",
            transactionType: "inventory-correction",
            transactionId: "tx",
          },
          ids(),
        ),
      BOOKING_TABLES,
    ));

  it("tare weight: the amount is the new gross amount", () =>
    // Sugar jar (9): 900 net + 350 tare; gross 1100 consumes 150
    parity(
      "edge",
      (oracle) => legacyConsumeEntry(oracle, 10, 150, { transaction_id: "id0001" }),
      (_repo, ctx) => consumeProduct(ctx, 9, { amount: 1100 }, ids()),
      BOOKING_TABLES,
    ));

  it("tare weight with consumeExactAmount: the amount is net", () =>
    parity(
      "edge",
      (oracle) => legacyConsumeEntry(oracle, 10, 150, { transaction_id: "id0001" }),
      (_repo, ctx) => consumeProduct(ctx, 9, { amount: 150, consumeExactAmount: true }, ids()),
      BOOKING_TABLES,
    ));

  it("sub-product substitution: a child's entry is used first when it is next in line", () => {
    // Pasta (5): own entry 6 made later than Spaghetti (6) entry 7 (3); Penne entries removed
    const setup =
      "UPDATE stock SET amount = 3, best_before_date = '2999-12-31', purchased_date = '2026-01-16' WHERE id = 6";
    return parity(
      "edge",
      (oracle) => {
        oracle.exec(setup);
        oracle.exec("DELETE FROM stock WHERE id IN (28, 29)");
        legacyConsumeEntry(oracle, 7, 3, { transaction_id: "id0001" });
      },
      async (repo, ctx) => {
        await repo.update(
          "stock",
          { id: 6 },
          {
            amount: 3,
            best_before_date: "2999-12-31",
            purchased_date: "2026-01-16",
          },
        );
        await repo.delete("stock", { id: { $in: [28, 29] } });
        return consumeProduct(ctx, 5, { amount: 3, allowSubproductSubstitution: true }, ids());
      },
      BOOKING_TABLES,
    );
  });
});

describe("consumeProduct: behaviour (edge)", () => {
  const fx = setupFixtureDatabase("edge");
  afterEach(() => fx.reseed());

  it.each([
    ["unknown product", 999, { amount: 1 }, "Product does not exist or is inactive"],
    ["inactive product", 19, { amount: 1 }, "Product does not exist or is inactive"],
    ["amount 0", 1, { amount: 0 }, "Amount can't be <= 0"],
    ["inactive location", 1, { amount: 1, locationId: 6 }, "Location does not exist"],
    [
      "tare weight below the container",
      9,
      { amount: 300 },
      "The amount cannot be lower than the defined tare weight",
    ],
    [
      "invalid transaction type",
      1,
      { amount: 1, transactionType: "purchase" },
      "Transaction type purchase is not valid (StockService.ConsumeProduct)",
    ],
    [
      "more than in stock",
      1,
      { amount: 5000 },
      "Amount to be consumed cannot be > current unopened stock amount (if supplied, at the desired location)",
    ],
    [
      "more than at the location",
      10,
      { amount: 7, locationId: 2 },
      "Amount to be consumed cannot be > current unopened stock amount (if supplied, at the desired location)",
    ],
    [
      "parent without own stock (legacy sums only the parent's own stock)",
      2,
      { amount: 1, allowSubproductSubstitution: true },
      "Amount to be consumed cannot be > current unopened stock amount (if supplied, at the desired location)",
    ],
  ] as const)("error: %s", async (_name, productId, input, message) => {
    const before = await createRepository(fx.context()).count("stock_log");
    await expect(consumeProduct(fx.context(), productId, input)).rejects.toThrow(message);
    expect(await createRepository(fx.context()).count("stock_log")).toBe(before);
  });

  it("auto-adds missing products to the configured shopping list when the setting is on", async () => {
    const ctx = fx.context();
    const repo = createRepository(ctx);
    await repo.insert("user_settings", {
      user_id: 1,
      key: "shopping_list_auto_add_below_min_stock_amount",
      value: "1",
    } as never);
    const before = await repo.count("shopping_list");
    // Milk (1): consume everything; its min stock amount puts it on the list
    await consumeProduct(ctx, 1, { amount: 3750 });
    expect(await repo.count("shopping_list")).toBeGreaterThanOrEqual(before);
    expect(await repo.findOne("shopping_list", { product_id: 1 })).not.toBeNull();
  });
});
