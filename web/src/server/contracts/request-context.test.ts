import { describe, expect, it } from "vitest";

import { getRequestContext, runWithRequestContext, tryGetRequestContext } from "./request-context";
import { createTestRequestContext } from "./testing";

describe("request context propagation", () => {
  it("is absent outside runWithRequestContext", () => {
    expect(tryGetRequestContext()).toBeUndefined();
    expect(() => getRequestContext()).toThrow(/No request context/);
  });

  it("propagates across awaits and nests", async () => {
    const outer = createTestRequestContext({ locale: "de" });
    const inner = createTestRequestContext({ locale: "fr" });
    await runWithRequestContext(outer, async () => {
      await Promise.resolve();
      expect(getRequestContext().locale).toBe("de");
      await runWithRequestContext(inner, async () => {
        await new Promise((resolve) => setTimeout(resolve, 1));
        expect(getRequestContext().locale).toBe("fr");
      });
      expect(getRequestContext()).toBe(outer);
    });
  });
});
