// Owner WP: P2-04
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const TABLES = ["product_barcodes"];

describe("default_qu_UPD trigger parity", () => {
  it("defaults a cleared unit", () =>
    parity(
      "edge",
      "UPDATE product_barcodes SET qu_id = NULL WHERE id = 3",
      (repo) => repo.update("product_barcodes", { id: 3 }, { qu_id: null }),
      TABLES,
    ));

  it("defaults a unit of 0 on every barcode", () =>
    parity(
      "edge",
      "UPDATE product_barcodes SET qu_id = 0",
      (repo) => repo.update("product_barcodes", {}, { qu_id: 0 }),
      TABLES,
    ));

  it("keeps a unit", () =>
    parity(
      "edge",
      "UPDATE product_barcodes SET note = 'x' WHERE id = 1",
      (repo) => repo.update("product_barcodes", { id: 1 }, { note: "x" }),
      TABLES,
    ));

});
