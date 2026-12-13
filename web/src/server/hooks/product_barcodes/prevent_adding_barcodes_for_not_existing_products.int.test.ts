// Owner WP: P2-04
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const MESSAGE = "product_id doesn't reference a existing product";

/** `expectTriggerParity` that also requires the legacy RAISE on both sides. */
const rejects = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toContain(MESSAGE);
};

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const TABLES = ["product_barcodes"];

describe("prevent_adding_barcodes_for_not_existing_products trigger parity", () => {
  it("rejects an unknown product", () =>
    rejects(
      "edge",
      "INSERT INTO product_barcodes (barcode, product_id) VALUES ('P2-04-BC', 999)",
      (repo) => repo.insert("product_barcodes", { barcode: "P2-04-BC", product_id: 999 }),
      TABLES,
    ));

  it("fails on the NOT NULL product_id before the trigger", () =>
    parity(
      "edge",
      "INSERT INTO product_barcodes (barcode) VALUES ('P2-04-BC')",
      (repo) => repo.insert("product_barcodes", { barcode: "P2-04-BC" } as never),
      TABLES,
    ));

  it("accepts an existing product", () =>
    parity(
      "edge",
      "INSERT INTO product_barcodes (barcode, product_id) VALUES ('P2-04-BC', 8)",
      (repo) => repo.insert("product_barcodes", { barcode: "P2-04-BC", product_id: 8 }),
      TABLES,
    ));
});
