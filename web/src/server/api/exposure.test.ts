import { describe, expect, it } from "vitest";

import spec from "../../../../grocy.openapi.json";
import {
  EDIT_REQUIRES_ADMIN_ENTITIES,
  EXPOSED_ENTITIES,
  NO_DELETE_ENTITIES,
  NO_EDIT_ENTITIES,
  NO_LISTING_ENTITIES,
  canDeleteEntity,
  canEditEntity,
  canListEntity,
  isExposedEntity,
} from "./exposure";

/** ADR-011 drops these entities from the API. */
const DROPPED = new Set([
  "batteries",
  "battery_charge_cycles",
  "tasks",
  "task_categories",
  "equipment",
  "api_keys",
  "userfields",
  "userentities",
  "userobjects",
]);

const schemas = spec.components.schemas as Record<string, { enum?: string[] }>;
const specEnum = (name: string) => (schemas[name]?.enum ?? []).filter((e) => !DROPPED.has(e));

describe("entity exposure", () => {
  it.each([
    ["ExposedEntity", [...EXPOSED_ENTITIES]],
    ["ExposedEntityNoListing", [...NO_LISTING_ENTITIES]],
    ["ExposedEntityNoEdit", [...NO_EDIT_ENTITIES]],
    ["ExposedEntityNoDelete", [...NO_DELETE_ENTITIES]],
    ["ExposedEntityEditRequiresAdmin", [...EDIT_REQUIRES_ADMIN_ENTITIES]],
  ])("%s equals the spec minus dropped entities", (name, list) => {
    expect([...list].sort()).toEqual(specEnum(name).sort());
  });

  it("answers the legacy checks", () => {
    expect(isExposedEntity("products")).toBe(true);
    expect(isExposedEntity("batteries")).toBe(false);
    expect(isExposedEntity("users")).toBe(false);
    expect(canListEntity("sessions")).toBe(false);
    expect(canEditEntity("stock")).toBe(false);
    expect(canEditEntity("products")).toBe(true);
    expect(canDeleteEntity("sessions")).toBe(true);
    expect(canDeleteEntity("stock_log")).toBe(false);
  });
});
