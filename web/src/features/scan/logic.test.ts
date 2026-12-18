import { describe, expect, it } from "vitest";

import {
  autoBookBlocker,
  availableModes,
  effectiveMode,
  incrementedAmount,
  isCameraRepeat,
  logReducer,
  newestUndoable,
  NOT_ENOUGH_STOCK,
  NOT_IN_STOCK,
  parseLog,
  parseScanInput,
  shortcutOf,
  type LogRow,
  type ReadinessInput,
} from "./logic";

describe("parseScanInput", () => {
  it.each([
    ["3*4006381333931", "4006381333931", 3],
    ["2.5*abc", "abc", 2.5],
    ["1,5*abc", "abc", 1.5],
    ["  4006381333931 ", "4006381333931", null],
    ["*123", "*123", null],
    ["12*", "12*", null],
    ["ab*12", "ab*12", null],
    ["0*123", "0*123", null],
    ["grcy:p:3:abc", "grcy:p:3:abc", null],
    ["2*grcy:p:3", "grcy:p:3", 2],
  ])("%s → %s, %s", (input, code, amount) => {
    expect(parseScanInput(input)).toEqual({ code, amount });
  });
});

describe("incrementedAmount", () => {
  it("adds the prefix, else the barcode amount, else 1", () => {
    expect(incrementedAmount(1, null, null)).toBe(2);
    expect(incrementedAmount(1, 3, 6)).toBe(4);
    expect(incrementedAmount(2, null, 6)).toBe(8);
    expect(incrementedAmount(null, null, 0)).toBe(1);
    expect(incrementedAmount(0.1, 0.2, null)).toBe(0.3);
  });
});

describe("availableModes / effectiveMode", () => {
  it("filters by permission; Transfer also needs location tracking", () => {
    const all = ["STOCK_PURCHASE", "STOCK_CONSUME", "STOCK_TRANSFER", "STOCK_INVENTORY"] as const;
    expect(availableModes(all, true)).toEqual(["purchase", "consume", "transfer", "inventory"]);
    expect(availableModes(new Set(all), false)).toEqual(["purchase", "consume", "inventory"]);
    expect(availableModes(["STOCK_CONSUME"], true)).toEqual(["consume"]);
    expect(availableModes([], true)).toEqual([]);
  });

  it("keeps a stored mode only while it is available", () => {
    expect(effectiveMode("consume", ["purchase", "consume"])).toBe("consume");
    expect(effectiveMode("transfer", ["purchase", "consume"])).toBe("purchase");
    expect(effectiveMode(null, ["inventory"])).toBe("inventory");
    expect(effectiveMode("purchase", [])).toBeNull();
  });
});

describe("autoBookBlocker", () => {
  const base: ReadinessInput = {
    mode: "purchase",
    amount: 1,
    stockAmount: 1,
    tareWeightHandling: false,
    bestBeforeTracking: true,
    bestBeforeDate: "2026-12-24",
    locationTracking: true,
    locationId: 2,
    toLocationId: 3,
    available: 5,
    hasChilds: false,
  };

  it("books a fully defaulted purchase", () => {
    expect(autoBookBlocker(base)).toBeNull();
  });

  it("asks for a due date, an amount, a weight", () => {
    expect(autoBookBlocker({ ...base, bestBeforeDate: "" })?.field).toBe("best_before_date");
    expect(autoBookBlocker({ ...base, bestBeforeDate: "", bestBeforeTracking: false })).toBeNull();
    expect(autoBookBlocker({ ...base, amount: null })?.field).toBe("amount");
    expect(autoBookBlocker({ ...base, tareWeightHandling: true })?.field).toBe("amount");
  });

  it("inventory always needs a count", () => {
    expect(autoBookBlocker({ ...base, mode: "inventory" })?.field).toBe("new_amount");
  });

  it("consume needs stock at the location", () => {
    const consume = { ...base, mode: "consume" as const, bestBeforeDate: "" };
    expect(autoBookBlocker(consume)).toBeNull();
    expect(autoBookBlocker({ ...consume, locationId: null })).toEqual({
      field: "location_id",
      message: NOT_IN_STOCK,
    });
    expect(autoBookBlocker({ ...consume, available: 0 })?.message).toBe(NOT_IN_STOCK);
    expect(autoBookBlocker({ ...consume, stockAmount: 6 })?.message).toBe(NOT_ENOUGH_STOCK);
    expect(autoBookBlocker({ ...consume, stockAmount: 6, hasChilds: true })).toBeNull();
    expect(autoBookBlocker({ ...consume, locationTracking: false, locationId: null })).toBeNull();
  });

  it("transfer needs a To location", () => {
    const transfer = { ...base, mode: "transfer" as const };
    expect(autoBookBlocker(transfer)).toBeNull();
    expect(autoBookBlocker({ ...transfer, toLocationId: null })?.field).toBe("location_id_to");
  });
});

describe("session log", () => {
  const row = (id: string, transactionId = `t${id}`): LogRow => ({
    id,
    at: "2026-12-18T10:00:00.000Z",
    mode: "consume",
    productId: 1,
    productName: "Milk",
    amount: "1 Pack",
    location: "Fridge",
    transactionId,
    undone: false,
  });

  it("adds newest first, strikes undone rows, clears", () => {
    let rows = logReducer([], { type: "add", row: row("1") });
    rows = logReducer(rows, { type: "add", row: row("2") });
    rows = logReducer(rows, { type: "add", row: row("3") });
    expect(rows.map((r) => r.id)).toEqual(["3", "2", "1"]);
    rows = logReducer(rows, { type: "undone", transactionId: "t2" });
    expect(rows.map((r) => r.undone)).toEqual([false, true, false]);
    expect(newestUndoable(logReducer(rows, { type: "undone", transactionId: "t3" }))?.id).toBe("1");
    expect(logReducer(rows, { type: "clear" })).toEqual([]);
  });

  it("parses the stored log defensively", () => {
    expect(parseLog(null)).toEqual([]);
    expect(parseLog("{oops")).toEqual([]);
    expect(parseLog('{"a":1}')).toEqual([]);
    expect(parseLog(JSON.stringify([row("1"), { id: 2 }]))).toEqual([row("1")]);
  });
});

describe("shortcutOf", () => {
  const key = (k: Partial<Parameters<typeof shortcutOf>[0]>) => ({
    key: "",
    code: "",
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    ...k,
  });

  it("maps Alt shortcuts by physical key", () => {
    expect(shortcutOf(key({ altKey: true, code: "Digit3", key: "£" }), true)).toEqual({
      type: "mode",
      mode: "transfer",
    });
    expect(shortcutOf(key({ altKey: true, code: "KeyA" }), true)).toEqual({ type: "auto" });
    expect(shortcutOf(key({ altKey: true, code: "KeyZ" }), true)).toEqual({ type: "undo" });
    expect(shortcutOf(key({ altKey: true, code: "Digit5" }), true)).toBeNull();
    expect(shortcutOf(key({ ctrlKey: true, altKey: true, code: "KeyZ" }), false)).toBeNull();
  });

  it("O marks opened only outside text fields", () => {
    expect(shortcutOf(key({ key: "o" }), false)).toEqual({ type: "open" });
    expect(shortcutOf(key({ key: "o" }), true)).toBeNull();
  });
});

describe("isCameraRepeat", () => {
  it("ignores the same code for 2 s", () => {
    expect(isCameraRepeat(null, "1", 0)).toBe(false);
    expect(isCameraRepeat({ code: "1", at: 1000 }, "1", 2999)).toBe(true);
    expect(isCameraRepeat({ code: "1", at: 1000 }, "1", 3000)).toBe(false);
    expect(isCameraRepeat({ code: "1", at: 1000 }, "2", 1500)).toBe(false);
  });
});
