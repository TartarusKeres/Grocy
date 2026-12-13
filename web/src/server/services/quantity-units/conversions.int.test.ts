// Owner WP: P2-03
import { describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";

import { setupFixtureDatabase } from "../../../../tests/helpers";

import { computeResolvedConversions, findConversion, getConversionFactor } from "./conversions";

describe("conversion service (edge)", () => {
  const fx = setupFixtureDatabase("edge");

  it("reads factors from the cache like legacy services", async () => {
    const ctx = fx.context();
    expect(await getConversionFactor(ctx, 10, 3, 6)).toBe(3000);
    expect(await getConversionFactor(ctx, 8, 5, 11)).toBe(80);
    expect(await getConversionFactor(ctx, 8, 4, 4)).toBe(1);
    expect(await getConversionFactor(ctx, 8, 4, 6)).toBeNull();
    expect(await findConversion(ctx, 12, 10, 13)).toMatchObject({
      product_id: 12,
      factor: 0.00416666666666667, // cached as text with 15 digits by legacy SQLite 3.46
      path: "/10/2/13/",
    });
  });

  it("the seeded cache equals the live view", async () => {
    const ctx = fx.context();
    const live = await computeResolvedConversions(createRepository(ctx, { raw: true }));
    const cached = await createRepository(ctx, { raw: true }).find(
      "cache__quantity_unit_conversions_resolved",
    );
    const key = (r: { product_id: unknown; from_qu_id: unknown; to_qu_id: unknown }) =>
      `${String(r.product_id)}|${String(r.from_qu_id)}|${String(r.to_qu_id)}`;
    expect(new Set(cached.map(key))).toEqual(new Set(live.map(key)));
  });
});
