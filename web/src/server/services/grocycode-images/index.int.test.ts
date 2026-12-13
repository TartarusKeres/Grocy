import { describe, expect, it } from "vitest";

import { NotFoundError } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

import { setupFixtureDatabase } from "../../../../tests/helpers";

import { getStockEntryGrocycode, getStockEntryLabel } from "./index";

const fx = setupFixtureDatabase("edge");

describe("getStockEntryGrocycode", () => {
  it("is grcy:p:<product_id>:<stock_id> of the stock row (legacy StockEntryGrocycodeImage)", async () => {
    // edge stock id 1: product 1, stock_id 6968d6c007d82 (legacy runner image decodes to the same).
    expect(await getStockEntryGrocycode(fx.context(), "1")).toBe("grcy:p:1:6968d6c007d82");
    expect(await getStockEntryGrocycode(fx.context(), "4")).toBe("grcy:p:3:6968d6c0080bd");
  });

  it.each(["99999", "abc"])("throws NotFoundError for unknown entry %s", async (id) => {
    await expect(getStockEntryGrocycode(fx.context(), id)).rejects.toThrow(NotFoundError);
  });
});

describe("getStockEntryLabel", () => {
  it("returns the product name and due date of the entry", async () => {
    const product = await createRepository(fx.context()).findOne("products", { id: 1 });
    expect(await getStockEntryLabel(fx.context(), "1")).toEqual({
      entry_id: 1,
      product_name: product?.name,
      best_before_date: "2026-01-25",
    });
  });

  it("throws NotFoundError for an unknown entry", async () => {
    await expect(getStockEntryLabel(fx.context(), "99999")).rejects.toThrow(
      "Stock entry does not exist",
    );
  });
});
