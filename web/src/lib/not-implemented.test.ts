import { describe, expect, it } from "vitest";

import {
  isWorkPackageId,
  NOT_IMPLEMENTED_STATUS,
  notImplementedMessage,
  notImplementedResponse,
} from "./not-implemented";

describe("not-implemented helpers", () => {
  it("builds the stub marker text", () => {
    expect(notImplementedMessage("P9-91")).toBe("Not implemented (WP P9-91)");
  });

  it("answers 501 with the legacy error body shape", async () => {
    const response = notImplementedResponse("P9-92");
    expect(response.status).toBe(NOT_IMPLEMENTED_STATUS);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual({ error_message: "Not implemented (WP P9-92)" });
  });

  it("recognises work-package ids", () => {
    for (const id of ["P1-02", "P2-05a", "FIX-001", "ADD-012"]) {
      expect(isWorkPackageId(id)).toBe(true);
    }
    for (const id of ["P1-2", "GATE-1", "p1-02", "FIX-1"]) {
      expect(isWorkPackageId(id)).toBe(false);
    }
  });
});
