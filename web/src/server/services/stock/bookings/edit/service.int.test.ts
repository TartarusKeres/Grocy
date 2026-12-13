// Owner WP: P2-07
import { afterEach, describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";

import {
  expectTriggerParity,
  setupFixtureDatabase,
  type SqliteOracle,
} from "../../../../../../tests/helpers";
import { sequentialIds } from "../common";
import {
  BOOKING_TABLES,
  FIXTURE_TODAY,
  legacyCompact,
  sqlInsert,
  type SqlValues,
} from "../common/testing";
import { editStockEntry, type EditStockEntryInput } from "./service";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

/** The legacy statements of EditStockEntry for stock row `id` (ids id0001/id0002). */
function legacyEdit(oracle: SqliteOracle, id: number, input: SqlValues & { open: number }): void {
  const [row] = oracle.all("SELECT * FROM stock WHERE id = ?", [id]) as SqlValues[];
  const log = (type: string, values: SqlValues) =>
    oracle.exec(
      sqlInsert("stock_log", {
        product_id: row!.product_id!,
        amount: values.amount!,
        best_before_date: values.best_before_date!,
        purchased_date: values.purchased_date!,
        stock_id: row!.stock_id!,
        transaction_type: type,
        price: values.price!,
        opened_date: values.opened_date!,
        location_id: values.location_id!,
        shopping_location_id: values.shopping_location_id!,
        correlation_id: "id0001",
        transaction_id: "id0002",
        stock_row_id: id,
        user_id: 1,
        note: values.note!,
      }),
    );
  log("stock-edit-old", row!);
  const openedDate = input.open ? (row!.opened_date ?? FIXTURE_TODAY) : null;
  const changes: SqlValues = { ...input, opened_date: openedDate };
  const set = Object.entries(changes)
    .map(([k, v]) => `${k} = ${v === null ? "NULL" : typeof v === "number" ? v : `'${v}'`}`)
    .join(", ");
  oracle.exec(`UPDATE stock SET ${set} WHERE id = ${id}`);
  log("stock-edit-new", changes);
  legacyCompact(oracle, Number(row!.product_id));
}

const toInput = (v: SqlValues & { open: number }): EditStockEntryInput => ({
  amount: Number(v.amount),
  bestBeforeDate: v.best_before_date ?? null,
  locationId: v.location_id ?? null,
  shoppingLocationId: v.shopping_location_id ?? null,
  price: v.price ?? null,
  open: v.open === 1,
  purchasedDate: v.purchased_date ?? null,
  note: v.note ?? null,
});

describe("editStockEntry: legacy parity (edge)", () => {
  it("changes an entry, opens it today and logs old/new", () => {
    const input = {
      amount: 4,
      best_before_date: "2026-02-01",
      location_id: 5,
      shopping_location_id: 1,
      price: 0.9,
      open: 1,
      purchased_date: "2026-01-10",
      note: "edited",
    };
    return parity(
      "edge",
      (oracle) => legacyEdit(oracle, 24, input),
      (_repo, ctx) => editStockEntry(ctx, 24, toInput(input), { newId: sequentialIds() }),
      BOOKING_TABLES,
    );
  });

  it("an opened entry keeps its opened date; closing clears it", () => {
    const input = {
      amount: 1,
      best_before_date: "2026-01-20",
      location_id: 2,
      shopping_location_id: null,
      price: 0.85,
      open: 0,
      purchased_date: FIXTURE_TODAY,
      note: null,
    };
    return parity(
      "edge",
      (oracle) => legacyEdit(oracle, 12, input),
      (_repo, ctx) => editStockEntry(ctx, 12, toInput(input), { newId: sequentialIds() }),
      BOOKING_TABLES,
    );
  });

  it("an edit that makes two entries equal compacts them", () => {
    // Stock row 12 (opened) becomes identical to row 24 once closed with the same note
    const input = {
      amount: 2,
      best_before_date: "2026-01-20",
      location_id: 2,
      shopping_location_id: null,
      price: 0.85,
      open: 0,
      purchased_date: FIXTURE_TODAY,
      note: null,
    };
    return parity(
      "edge",
      (oracle) => legacyEdit(oracle, 12, input),
      (_repo, ctx) => editStockEntry(ctx, 12, toInput(input), { newId: sequentialIds() }),
      BOOKING_TABLES,
    );
  });
});

describe("editStockEntry: behaviour (edge)", () => {
  const fx = setupFixtureDatabase("edge");
  afterEach(() => fx.reseed());

  it("unknown stock row", async () => {
    await expect(
      editStockEntry(fx.context(), 9999, {
        amount: 1,
        bestBeforeDate: null,
        locationId: null,
        shoppingLocationId: null,
        price: null,
        open: false,
        purchasedDate: null,
      }),
    ).rejects.toThrow("Stock does not exist");
    expect(await createRepository(fx.context()).count("stock_log", { stock_row_id: 9999 })).toBe(0);
  });

  it("returns the transaction id shared by both log rows", async () => {
    const id = await editStockEntry(fx.context(), 11, {
      amount: 17,
      bestBeforeDate: "2026-08-03",
      locationId: 5,
      shoppingLocationId: null,
      price: 0.75,
      open: "0",
      purchasedDate: "2025-12-26",
    });
    const rows = await createRepository(fx.context()).find("stock_log", { transaction_id: id });
    expect(rows.map((r) => r.transaction_type)).toEqual(["stock-edit-old", "stock-edit-new"]);
    expect(rows[0]!.correlation_id).toBe(rows[1]!.correlation_id);
    expect(rows[0]!.correlation_id).not.toBe(id);
  });
});
