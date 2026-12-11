import { describe, expect, it } from "vitest";
import {
  BASE_URL_MASK,
  CREATED_MASK,
  MASK,
  maskJson,
  maskString,
  type MaskContext,
} from "./normalize.ts";

const ctx: MaskContext = {
  now: "2026-01-15 12:00:00",
  origins: ["http://127.0.0.1:8111"],
  secrets: ["the-key"],
  paths: [],
};

describe("masking", () => {
  it("masks row_created_timestamp of rows created during the scenario only", () => {
    const rows = [
      { id: 1, row_created_timestamp: "2025-12-31 10:00:00" },
      { id: 2, row_created_timestamp: "2026-01-15 12:00:00" },
      { id: 3, row_created_timestamp: "2026-01-15T12:00:03.123Z" },
    ];
    expect(maskJson(rows, ctx)).toEqual([
      { id: 1, row_created_timestamp: "2025-12-31 10:00:00" },
      { id: 2, row_created_timestamp: CREATED_MASK },
      { id: 3, row_created_timestamp: CREATED_MASK },
    ]);
  });

  it("masks secrets and error details by key, but keeps null", () => {
    expect(
      maskJson(
        { api_key: "abc", error_details: { line: 1 }, token: null, error_message: "x" },
        ctx,
      ),
    ).toEqual({ api_key: MASK, error_details: MASK, token: null, error_message: "x" });
  });

  it("replaces the target origin, known secrets and secret= parameters in strings", () => {
    expect(maskString("http://127.0.0.1:8111/api/calendar/ical?secret=abc123&x=1", ctx)).toBe(
      `${BASE_URL_MASK}/api/calendar/ical?secret=${MASK}&x=1`,
    );
    expect(maskString("key the-key used", ctx)).toBe(`key ${MASK} used`);
  });

  it("applies JSONPath masks", () => {
    expect(maskJson({ a: [{ v: 1 }, { v: 2 }], b: 1 }, { ...ctx, paths: ["$.a[*].v"] })).toEqual({
      a: [{ v: MASK }, { v: MASK }],
      b: 1,
    });
    expect(maskJson(5, { ...ctx, paths: ["$"] })).toBe(MASK);
  });
});
