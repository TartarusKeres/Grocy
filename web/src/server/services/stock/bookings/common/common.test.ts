// Owner WP: P2-07
import { describe, expect, it } from "vitest";

import { addDays } from "./dates";
import { createUniqid, sequentialIds } from "./ids";
import { phpFloat } from "./php";

const frozen = (iso: string) => {
  const now = new Date(iso);
  return { now: () => now, nowLocalString: () => "", today: () => "" };
};

describe("bookings/common", () => {
  it("addDays crosses months, years and leap days", () => {
    expect(addDays("2026-01-15", 60)).toBe("2026-03-16");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-01-15", 0)).toBe("2026-01-15");
  });

  it("createUniqid: uniqid() format, strictly increasing on a frozen clock", () => {
    const newId = createUniqid(frozen("2026-01-15T12:00:00Z"));
    const ids = [newId(), newId(), newId("x")];
    expect(ids[0]).toMatch(/^[0-9a-f]{13}$/);
    expect(ids[0]!.slice(0, 8)).toBe(Math.floor(Date.UTC(2026, 0, 15, 12) / 1000).toString(16));
    expect(ids[2]).toMatch(/^x[0-9a-f]{13}$/);
    expect(new Set(ids).size).toBe(3);
    expect(ids[1]! > ids[0]!).toBe(true);
  });

  it("sequentialIds", () => {
    const newId = sequentialIds();
    expect([newId(), newId("x")]).toEqual(["id0001", "xid0002"]);
  });

  it("phpFloat: 14 significant digits like PHP's float to string", () => {
    expect(phpFloat(0.1 + 0.2)).toBe(0.3);
    expect(phpFloat(1250)).toBe(1250);
  });
});
