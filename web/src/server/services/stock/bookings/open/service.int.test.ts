// Owner WP: P2-08
import { afterEach, describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";

import { expectTriggerParity, setupFixtureDatabase } from "../../../../../../tests/helpers";
import { sequentialIds } from "../common";
import { BOOKING_TABLES } from "../common/testing";
import { legacyOpenEntry, legacyTransferEntry } from "../consume/testing";
import { openProduct } from "./service";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};
const ids = () => ({ newId: sequentialIds() });

describe("openProduct: legacy parity (edge)", () => {
  it("splits the next unopened entry; the due date never moves later", () =>
    // Milk (1): entry 22 (1000, due 2026-01-17); +3 days after open = 2026-01-18 > 01-17
    parity(
      "edge",
      (oracle) =>
        legacyOpenEntry(oracle, 22, 1, {
          transaction_id: "id0001",
          best_before_date: "2026-01-17",
          restStockId: "id0002",
        }),
      (_repo, ctx) => openProduct(ctx, 1, { amount: 1 }, ids()),
      BOOKING_TABLES,
    ));

  it("specific entry, opened whole: due date today + days after open", () =>
    // Milk (1): entry 1 (1000, due 2026-01-25) → 2026-01-18
    parity(
      "edge",
      (oracle) =>
        legacyOpenEntry(oracle, 1, 1000, {
          transaction_id: "id0001",
          best_before_date: "2026-01-18",
        }),
      (_repo, ctx) =>
        openProduct(ctx, 1, { amount: 1000, specificStockEntryId: "6968d6c007d82" }, ids()),
      BOOKING_TABLES,
    ));

  it("move on open: the opened part moves to the default consume location", () =>
    // Beer (10, default consume location Fridge 2): entry 24 (5, Fridge) whole, then entry 11
    // (18, Cellar) split: 1 opened and transferred to the Fridge
    parity(
      "edge",
      (oracle) => {
        legacyOpenEntry(oracle, 24, 5, {
          transaction_id: "id0001",
          best_before_date: "2026-01-20",
        });
        legacyOpenEntry(oracle, 11, 1, {
          transaction_id: "id0001",
          best_before_date: "2026-08-03",
          restStockId: "id0002",
        });
        legacyTransferEntry(oracle, 11, 1, {
          transaction_id: "id0001",
          correlation_id: "id0003",
          to: 2,
          best_before_date: "2026-08-03",
        });
      },
      (_repo, ctx) => openProduct(ctx, 10, { amount: 6 }, ids()),
      BOOKING_TABLES,
    ));
});

describe("openProduct: behaviour (edge)", () => {
  const fx = setupFixtureDatabase("edge");
  afterEach(() => fx.reseed());

  it.each([
    ["unknown product", 999, { amount: 1 }, "Product does not exist or is inactive"],
    ["open disabled", 13, { amount: 1 }, "Product can't be opened"],
    [
      "tare weight",
      9,
      { amount: 1 },
      "Opening tare weight handling enabled products is not supported",
    ],
    [
      "more than unopened",
      3,
      { amount: 101 },
      "Amount to be opened cannot be > current unopened stock amount (if supplied, at the desired location)",
    ],
    [
      "more than unopened at the location",
      10,
      { amount: 6, locationId: 2 },
      "Amount to be opened cannot be > current unopened stock amount (if supplied, at the desired location)",
    ],
  ] as const)("error: %s", async (_name, productId, input, message) => {
    const before = await createRepository(fx.context()).count("stock_log");
    await expect(openProduct(fx.context(), productId, input)).rejects.toThrow(message);
    expect(await createRepository(fx.context()).count("stock_log")).toBe(before);
  });
});
