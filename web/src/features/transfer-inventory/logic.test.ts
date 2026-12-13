// Owner WP: P5-10
import { describe, expect, it } from "vitest";

import { DEFAULT_FORMAT_OPTIONS } from "@/lib/format";

import {
  defaultDueDate,
  entriesAt,
  freezerHints,
  fromLocationOptions,
  inventoryChange,
  inventoryMessage,
  inventoryPostedPrice,
  inventoryPriceHint,
  inventoryPricePrefill,
  stockEntryLabel,
  toLocationOptions,
  transferMax,
  transferMessage,
  type StockEntryRow,
} from "./logic";

const fmt = { ...DEFAULT_FORMAT_OPTIONS, currency: "EUR" };
const pack = { name: "Pack", name_plural: "Packs" };

const locations = [
  { location_id: 2, location_name: "Fridge", location_is_freezer: 0 },
  { location_id: 4, location_name: "Freezer", location_is_freezer: 1 },
  { location_id: 3, location_name: "Pantry", location_is_freezer: 0 },
];

const entry = (over: Partial<StockEntryRow>): StockEntryRow => ({
  stock_id: "s1",
  amount: 1,
  location_id: 2,
  best_before_date: "2026-12-20",
  purchased_date: "2026-12-01",
  open: 0,
  note: null,
  ...over,
});

describe("transfer", () => {
  it("marks the default location and preselects it", () => {
    const { options, selected } = fromLocationOptions(locations, 4);
    expect(options.map((o) => o.label)).toEqual(["Fridge", "Freezer (Default location)", "Pantry"]);
    expect(options[1]?.isFreezer).toBe(true);
    expect(selected).toBe(4);
  });

  it("falls back to the last location without stock at the default one", () => {
    expect(fromLocationOptions(locations, 9).selected).toBe(3);
    expect(fromLocationOptions([], 9).selected).toBeNull();
  });

  it("hides the From location from the To options", () => {
    const all = [
      { id: 2, name: "Fridge", is_freezer: 0 },
      { id: 4, name: "Freezer", is_freezer: 1 },
    ];
    expect(toLocationOptions(all, 2).map((o) => o.value)).toEqual([4]);
    expect(toLocationOptions(all, null)).toHaveLength(2);
  });

  it("labels stock entries like legacy", () => {
    expect(stockEntryLabel(entry({}))).toBe(
      "Amount: 1; Due on 2026-12-20; Bought on 2026-12-01; Not opened",
    );
    expect(stockEntryLabel(entry({ open: 1, amount: 2, note: "top shelf" }))).toBe(
      "Amount: 2; Due on 2026-12-20; Bought on 2026-12-01; Opened top shelf",
    );
  });

  it("limits the amount to the stock at the From location or the chosen entry", () => {
    const entries = [
      entry({ stock_id: "a", amount: 2 }),
      entry({ stock_id: "b", amount: 3 }),
      entry({ stock_id: "c", amount: 5, location_id: 3 }),
    ];
    expect(entriesAt(entries, 2).map((e) => e.stock_id)).toEqual(["a", "b"]);
    expect(transferMax(entries, 2, null, 1, 4)).toBe(5);
    expect(transferMax(entries, 2, "b", 1, 4)).toBe(3);
    expect(transferMax(entries, 2, null, 6, 4)).toBe(30);
    expect(transferMax(entries, 9, null, 1, 4)).toBe(0);
    expect(transferMax(entries, null, null, 1, 4)).toBeNull();
  });

  it("builds the legacy success message", () => {
    expect(
      transferMessage({
        amount: 2,
        unit: pack,
        productName: "Milk",
        fromName: "Fridge (Default location)",
        toName: "Freezer",
        formatOptions: fmt,
      }),
    ).toBe("Transfered 2 Packs of Milk from Fridge (Default location) to Freezer");
  });

  it("hints freezing and thawing", () => {
    expect(freezerHints(false, true, false)).toEqual([{ tone: "info", text: "Frozen" }]);
    expect(freezerHints(false, true, true)[1]).toEqual({
      tone: "warning",
      text: "This product shouldn't be frozen",
    });
    expect(freezerHints(true, false, false)).toEqual([{ tone: "info", text: "Thawed" }]);
    expect(freezerHints(true, true, true)).toEqual([]);
  });
});

describe("inventory", () => {
  const base = { stockAmount: 3, tareWeight: null, unit: pack, formatOptions: fmt };

  it("previews the booked difference", () => {
    expect(inventoryChange({ ...base, newAmount: 5 })).toEqual({
      kind: "add",
      text: "This means 2 Packs will be added to stock",
    });
    expect(inventoryChange({ ...base, newAmount: 2 })).toEqual({
      kind: "remove",
      text: "This means 1 Pack will be removed from stock",
    });
    expect(inventoryChange({ ...base, newAmount: 3 }).kind).toBeNull();
    expect(inventoryChange({ ...base, newAmount: null }).text).toBeNull();
  });

  it("subtracts the container with tare weight handling", () => {
    const tare = { ...base, tareWeight: 100 };
    expect(inventoryChange({ ...tare, newAmount: 50 }).kind).toBeNull();
    expect(inventoryChange({ ...tare, newAmount: 110 }).text).toBe(
      "This means 7 Packs will be added to stock",
    );
    expect(inventoryChange({ ...tare, newAmount: 101 }).kind).toBe("remove");
  });

  it("prefills the due date from default_best_before_days", () => {
    const today = new Date(2026, 11, 30);
    expect(defaultDueDate(0, today)).toBeNull();
    expect(defaultDueDate(-1, today)).toBe("2999-12-31");
    expect(defaultDueDate(5, today)).toBe("2027-01-04");
  });

  it("converts the price between the selected unit and the stock unit", () => {
    expect(inventoryPricePrefill(2.5, 1, fmt)).toBe(2.5);
    expect(inventoryPricePrefill(6, 6, fmt)).toBe(1);
    expect(inventoryPricePrefill(null, 1, fmt)).toBeNull();
    expect(inventoryPostedPrice(1, 6, fmt)).toBe("6.00");
    expect(inventoryPostedPrice(null, 6, fmt)).toBe("");
    const hint = { amount: 6, price: 1, factor: 6, stockUnitName: "Pack", formatOptions: fmt };
    expect(inventoryPriceHint({ ...hint, selectedUnitName: "Piece" })).toBe("means €6.00 per Pack");
    expect(inventoryPriceHint({ ...hint, selectedUnitName: "Pack" })).toBeNull();
  });

  it("builds the legacy success message", () => {
    expect(
      inventoryMessage({ productName: "Milk", stockAmount: 1, unit: pack, formatOptions: fmt }),
    ).toBe("Stock amount of Milk is now 1 Pack");
  });
});
