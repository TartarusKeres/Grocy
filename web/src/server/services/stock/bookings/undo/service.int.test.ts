// Owner WP: P2-08
import { afterEach, describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";

import {
  expectTriggerParity,
  setupFixtureDatabase,
  type SqliteOracle,
} from "../../../../../../tests/helpers";
import { sequentialIds } from "../common";
import { BOOKING_TABLES, sqlInsert, type SqlValues } from "../common/testing";
import { addProduct } from "../add";
import { consumeProduct } from "../consume";
import { legacyConsumeEntry, legacyOpenEntry, legacyTransferEntry } from "../consume/testing";
import { editStockEntry } from "../edit";
import { openProduct } from "../open";
import { transferProduct } from "../transfer";
import { undoBooking, undoTransaction } from "./service";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};
const ids = () => ({ newId: sequentialIds() });
const NOW = "2026-01-15 12:00:00";

const logRows = (oracle: SqliteOracle, where: string): SqlValues[] =>
  oracle.all(`SELECT * FROM stock_log WHERE ${where} ORDER BY id DESC`) as SqlValues[];

const markUndone = (oracle: SqliteOracle, id: unknown) =>
  oracle.exec(
    `UPDATE stock_log SET undone = '1', undone_timestamp = '${NOW}' WHERE id = ${String(id)}`,
  );

/** UndoBooking of a consume row: the amount goes back into a new entry. */
function legacyUndoConsume(oracle: SqliteOracle, log: SqlValues): void {
  oracle.exec(
    sqlInsert("stock", {
      product_id: log.product_id!,
      amount: Number(log.amount) * -1,
      best_before_date: log.best_before_date ?? null,
      purchased_date: log.purchased_date ?? null,
      stock_id: log.stock_id!,
      price: log.price ?? null,
      opened_date: log.opened_date ?? null,
      open: log.opened_date !== null ? 1 : 0,
      location_id: log.location_id ?? null,
      note: log.note ?? null,
      shopping_location_id: log.shopping_location_id ?? null,
    }),
  );
  markUndone(oracle, log.id);
}

describe("undo: legacy parity (edge)", () => {
  it("undoTransaction of a consume: one new entry per booking, newest first", () =>
    parity(
      "edge",
      (oracle) => {
        legacyConsumeEntry(oracle, 2, 750, { transaction_id: "id0001" });
        legacyConsumeEntry(oracle, 22, 750, { transaction_id: "id0001" });
        for (const log of logRows(oracle, "transaction_id = 'id0001'"))
          legacyUndoConsume(oracle, log);
      },
      async (_repo, ctx) => {
        const tx = await consumeProduct(ctx, 1, { amount: 1500 }, ids());
        await undoTransaction(ctx, tx);
      },
      BOOKING_TABLES,
    ));

  it("undoBooking of a transfer undoes its correlated pair (legacy re-creates the source entry without a location)", () =>
    parity(
      "edge",
      (oracle) => {
        legacyTransferEntry(oracle, 2, 750, {
          transaction_id: "id0001",
          correlation_id: "id0002",
          to: 4,
          best_before_date: "2026-01-17",
        });
        const [to, from] = logRows(oracle, "correlation_id = 'id0002'");
        // transfer_to: the moved entry (750 at the Pantry) goes away
        oracle.exec(
          `DELETE FROM stock WHERE stock_id = '${String(to!.stock_id)}' AND location_id = 4`,
        );
        markUndone(oracle, to!.id);
        // transfer_from: no entry left at the Fridge → new one without location_id/open
        oracle.exec(
          sqlInsert("stock", {
            product_id: from!.product_id!,
            amount: 750,
            best_before_date: from!.best_before_date ?? null,
            purchased_date: from!.purchased_date ?? null,
            stock_id: from!.stock_id!,
            price: from!.price ?? null,
            opened_date: from!.opened_date ?? null,
            note: from!.note ?? null,
            shopping_location_id: from!.shopping_location_id ?? null,
          }),
        );
        markUndone(oracle, from!.id);
      },
      async (repo, ctx) => {
        const tx = await transferProduct(
          ctx,
          1,
          { amount: 750, locationIdFrom: 2, locationIdTo: 4 },
          ids(),
        );
        const [from] = await repo.find("stock_log", { transaction_id: tx });
        await undoBooking(ctx, from!.id);
      },
      BOOKING_TABLES,
    ));

  it("undo of a split transfer takes the first entry with the stock_id at the destination", () =>
    parity(
      "edge",
      (oracle) => {
        legacyTransferEntry(oracle, 13, 100, {
          transaction_id: "id0001",
          correlation_id: "id0002",
          to: 2,
          best_before_date: "2026-01-16",
        });
        const [to, from] = logRows(oracle, "correlation_id = 'id0002'");
        // LessQL `->fetch()`: the first entry with that stock_id at the Fridge is entry 25 (same
        // stock_id as entry 13), not the moved one
        oracle.exec("UPDATE stock SET amount = '150' WHERE id = 25");
        markUndone(oracle, to!.id);
        oracle.exec("UPDATE stock SET amount = '750' WHERE id = 13");
        markUndone(oracle, from!.id);
      },
      async (_repo, ctx) => {
        const tx = await transferProduct(
          ctx,
          11,
          { amount: 100, locationIdFrom: 3, locationIdTo: 2 },
          ids(),
        );
        await undoTransaction(ctx, tx);
      },
      BOOKING_TABLES,
    ));

  it("undo of an open: the entry is closed and gets its due date back", () =>
    parity(
      "edge",
      (oracle) => {
        legacyOpenEntry(oracle, 1, 1000, {
          transaction_id: "id0001",
          best_before_date: "2026-01-18",
        });
        const [log] = logRows(oracle, "transaction_id = 'id0001'");
        oracle.exec(
          "UPDATE stock SET open = '0', opened_date = NULL, best_before_date = '2026-01-25' WHERE id = 1",
        );
        markUndone(oracle, log!.id);
      },
      async (_repo, ctx) => {
        const tx = await openProduct(
          ctx,
          1,
          { amount: 1000, specificStockEntryId: "6968d6c007d82" },
          ids(),
        );
        await undoTransaction(ctx, tx);
      },
      BOOKING_TABLES,
    ));
});

describe("undo: behaviour (edge)", () => {
  const fx = setupFixtureDatabase("edge");
  afterEach(() => fx.reseed());

  it("undoes a purchase: its entry is removed", async () => {
    const ctx = fx.context();
    const repo = createRepository(ctx);
    const before = await repo.count("stock", { product_id: 20 });
    const tx = await addProduct(ctx, 20, { amount: 2, bestBeforeDate: "2026-02-01" });
    expect(await repo.count("stock", { product_id: 20 })).toBe(before + 1);
    await undoTransaction(ctx, tx);
    expect(await repo.count("stock", { product_id: 20 })).toBe(before);
    const [log] = await repo.find("stock_log", { transaction_id: tx });
    expect(log).toMatchObject({ undone: 1, undone_timestamp: NOW });
  });

  it("a purchase with a later transfer cannot be undone", async () => {
    const ctx = fx.context();
    const repo = createRepository(ctx);
    const tx = await addProduct(ctx, 20, {
      amount: 2,
      bestBeforeDate: "2026-02-01",
      locationId: 4,
    });
    await transferProduct(ctx, 20, { amount: 1, locationIdFrom: 4, locationIdTo: 2 });
    const [purchase] = await repo.find("stock_log", { transaction_id: tx });
    await expect(undoBooking(ctx, purchase!.id)).rejects.toThrow(
      "Booking has subsequent dependent bookings, undo not possible",
    );
  });

  it("undoes a stock edit (old values back)", async () => {
    const ctx = fx.context();
    const repo = createRepository(ctx);
    const original = await repo.findById("stock", 6);
    const tx = await editStockEntry(ctx, 6, {
      amount: 5,
      bestBeforeDate: "2027-01-01",
      locationId: 2,
      shoppingLocationId: null,
      price: 1,
      open: true,
      purchasedDate: "2026-01-10",
      note: "x",
    });
    await undoTransaction(ctx, tx);
    const restored = await repo.findById("stock", 6);
    expect(restored).toMatchObject({
      amount: original!.amount,
      best_before_date: original!.best_before_date,
      location_id: original!.location_id,
      open: 0,
      opened_date: null,
    });
  });

  it.each([
    [
      "unknown booking",
      () => undoBooking(fx.context(), 99999),
      "Booking does not exist or was already undone",
    ],
    [
      "already undone (fixture row 45)",
      () => undoBooking(fx.context(), 45),
      "Booking does not exist or was already undone",
    ],
    [
      "self-production (fixture row 46)",
      () => undoBooking(fx.context(), 46),
      "This booking cannot be undone",
    ],
    [
      "unknown transaction",
      () => undoTransaction(fx.context(), "nope"),
      "This transaction was not found or already undone",
    ],
  ] as const)("error: %s", async (_name, run, message) => {
    await expect(run()).rejects.toThrow(message);
  });
});
