import { describe, expect, it } from "vitest";

import { TABLE_NAMES } from "@/server/contracts";

import { getModel, models } from "./index";

describe("model registry", () => {
  it("has exactly one entry per legacy table", () => {
    expect(Object.keys(models).sort()).toEqual([...TABLE_NAMES].sort());
  });

  it("getModel returns the registered model", () => {
    for (const table of TABLE_NAMES) {
      expect(getModel(table)).toBe(models[table]);
    }
  });
});
