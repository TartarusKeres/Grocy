import { describe, expect, it } from "vitest";

import { VIEW_NAMES, VIEW_SCHEMA } from "@/server/contracts";

import { getReadModel, readModels } from "./index";

describe("read model registry", () => {
  it("has exactly one entry per legacy view", () => {
    expect(Object.keys(readModels).sort()).toEqual([...VIEW_NAMES].sort());
  });

  it("every read model is named like its view and lists the legacy columns in order", () => {
    for (const view of VIEW_NAMES) {
      const model = getReadModel(view);
      expect(model.name).toBe(view);
      expect(model.columns).toEqual(VIEW_SCHEMA[view].map((c) => c.name));
    }
  });
});
