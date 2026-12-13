// Owner WP: P2-04
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const TABLES = ["product_barcodes"];

describe("default_qu_INS trigger parity", () => {
  it("defaults the unit to the product's stock unit", () =>
    parity(
      "edge",
      "INSERT INTO product_barcodes (barcode, product_id) VALUES ('P2-04-BC', 1)",
      (repo) => repo.insert("product_barcodes", { barcode: "P2-04-BC", product_id: 1 }),
      TABLES,
    ));

  it("defaults a unit of 0", () =>
    parity(
      "edge",
      "INSERT INTO product_barcodes (barcode, product_id, qu_id) VALUES ('P2-04-BC', 10, 0)",
      (repo) => repo.insert("product_barcodes", { barcode: "P2-04-BC", product_id: 10, qu_id: 0 }),
      TABLES,
    ));

  it("keeps a unit", () =>
    parity(
      "edge",
      "INSERT INTO product_barcodes (barcode, product_id, qu_id) VALUES ('P2-04-BC', 10, 9)",
      (repo) => repo.insert("product_barcodes", { barcode: "P2-04-BC", product_id: 10, qu_id: 9 }),
      TABLES,
    ));

});
