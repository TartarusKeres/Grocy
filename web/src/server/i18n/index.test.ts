import { describe, expect, it } from "vitest";

import { createTestRequestContext } from "@/server/contracts/testing";
import { getFormatOptions, getTranslator } from "@/server/i18n";

describe("server i18n", () => {
  it("returns the English translator", () => {
    const t = getTranslator();
    expect(t.locale).toBe("en");
    expect(t.__t("Added %s", "Milk")).toBe("Added Milk");
  });

  it("builds format options from config and user settings", async () => {
    const options = await getFormatOptions(createTestRequestContext());
    expect(options).toMatchObject({ currency: "USD", energyUnit: "kcal", decimalPlacesAmounts: 4 });
  });
});
