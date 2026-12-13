// Owner WP: P2-08
import { afterEach, describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";

import { expectTriggerParity, setupFixtureDatabase } from "../../../../../../tests/helpers";
import { sequentialIds } from "../common";
import { BOOKING_TABLES } from "../common/testing";
import { legacyTransferEntry } from "../consume/testing";
import { transferProduct } from "./service";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};
const ids = () => ({ newId: sequentialIds() });

describe("transferProduct: legacy parity (edge)", () => {
  it("into a freezer: whole entry, due date today + days after freezing", () =>
    // Ground meat (11): entry 25 (250, Fridge) → Freezer (3), +90 days
    parity(
      "edge",
      (oracle) =>
        legacyTransferEntry(oracle, 25, 250, {
          transaction_id: "id0001",
          correlation_id: "id0002",
          to: 3,
          best_before_date: "2026-04-15",
        }),
      (_repo, ctx) =>
        transferProduct(ctx, 11, { amount: 250, locationIdFrom: 2, locationIdTo: 3 }, ids()),
      BOOKING_TABLES,
    ));

  it("out of a freezer: split entry, due date today + days after thawing", () =>
    // Ground meat (11): entry 13 (750, Freezer) → Fridge (2), +1 day
    parity(
      "edge",
      (oracle) =>
        legacyTransferEntry(oracle, 13, 100, {
          transaction_id: "id0001",
          correlation_id: "id0002",
          to: 2,
          best_before_date: "2026-01-16",
        }),
      (_repo, ctx) =>
        transferProduct(ctx, 11, { amount: 100, locationIdFrom: 3, locationIdTo: 2 }, ids()),
      BOOKING_TABLES,
    ));

  it("several entries, opened first, due date unchanged between plain locations", () =>
    // Milk (1) Fridge → Pantry: entry 2 (opened, 750) whole, then entry 22 split
    parity(
      "edge",
      (oracle) => {
        legacyTransferEntry(oracle, 2, 750, {
          transaction_id: "id0001",
          correlation_id: "id0002",
          to: 4,
          best_before_date: "2026-01-17",
        });
        legacyTransferEntry(oracle, 22, 50, {
          transaction_id: "id0001",
          correlation_id: "id0003",
          to: 4,
          best_before_date: "2026-01-17",
        });
      },
      (_repo, ctx) =>
        transferProduct(ctx, 1, { amount: 800, locationIdFrom: 2, locationIdTo: 4 }, ids()),
      BOOKING_TABLES,
    ));
});

describe("transferProduct: behaviour (edge)", () => {
  const fx = setupFixtureDatabase("edge");
  afterEach(() => fx.reseed());

  it.each([
    ["unknown product", 999, 2, 4, 1, "Product does not exist or is inactive"],
    ["inactive source", 1, 6, 4, 1, "Source location does not exist"],
    ["inactive destination", 1, 2, 6, 1, "Destination location does not exist"],
    ["tare weight", 9, 4, 2, 1, "Transferring tare weight enabled products is not yet possible"],
    [
      "more than at the source",
      1,
      4,
      2,
      1,
      "Amount to be transferred cannot be > current stock amount at the source location",
    ],
  ] as const)("error: %s", async (_name, productId, from, to, amount, message) => {
    const before = await createRepository(fx.context()).count("stock_log");
    await expect(
      transferProduct(fx.context(), productId, { amount, locationIdFrom: from, locationIdTo: to }),
    ).rejects.toThrow(message);
    expect(await createRepository(fx.context()).count("stock_log")).toBe(before);
  });
});
