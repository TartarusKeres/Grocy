// Owner WP: P8-04b
/**
 * Full security review (P8-04b), finding M1 of migration-plan/reports/security.md: `returnto`
 * targets must stay on Grocy's origin. Prefix checks (`/` but not `//`) are not enough: browsers
 * read `\` as `/` and drop tabs and newlines, so `/\evil.example` and `/<TAB>/evil.example` leave
 * the app. Every reader of `returnto` goes through `safeReturnPath` (`@/lib/return-path`).
 */
import { describe, expect, it } from "vitest";

import { safeReturnPath } from "@/lib/return-path";

const SOURCES = import.meta.glob<string>("../../../src/**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
});
const rel = (key: string) => key.replace("../../../src/", "");
const isTest = (key: string) => /\.test\.tsx?$/.test(key);

describe("safeReturnPath", () => {
  it.each([
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r\n/evil.example",
    "\\\\evil.example",
    "https://evil.example/",
    "javascript:alert(1)",
    " /x",
    "",
    null,
    undefined,
  ])("rejects %j", (value) => {
    expect(safeReturnPath(value)).toBeNull();
  });

  it.each([
    ["/stockoverview", "/stockoverview"],
    ["/purchase?embedded", "/purchase?embedded"],
    ["/product/5?flow=x&returnto=%2Fpurchase#top", "/product/5?flow=x&returnto=%2Fpurchase#top"],
    ["/a/../stockentries", "/stockentries"],
  ])("keeps %j", (value, expected) => {
    expect(safeReturnPath(value)).toBe(expected);
  });

  // Each target must also stay on the origin when the browser resolves it.
  it.each(["/\\evil.example", "/\t/evil.example", "/ok"])("%j resolves to the app", (value) => {
    const kept = safeReturnPath(value);
    if (kept !== null) expect(new URL(kept, "https://grocy.home/").host).toBe("grocy.home");
  });
});

/** Files that only pass on a value a page already checked. */
const CHECKED_UPSTREAM: Record<string, string> = {
  "features/product-form/components/product-form.tsx":
    "query.returnto comes from product/[productId]/page.tsx (safeReturnPath)",
};

describe("returnto readers", () => {
  it("never check a return path with a bare prefix test", () => {
    const offenders = Object.entries(SOURCES)
      .filter(([key]) => !isTest(key))
      .filter(([, source]) => /startsWith\(\s*["']\/\/["']\s*\)/.test(source))
      .map(([key]) => rel(key));
    expect(offenders).toEqual([]);
  });

  it("read `returnto` only next to safeReturnPath", () => {
    const readers = Object.entries(SOURCES)
      .filter(([key]) => !isTest(key))
      .filter(([, source]) =>
        /param\([^)]*["']returnto["']\)|\.returnto\b(?!\s*:)|get\(\s*["']returnto["']\s*\)/.test(
          source,
        ),
      );
    expect(readers.length).toBeGreaterThan(0);
    const unsafe = readers
      .filter(([, source]) => !/safeReturnPath|returnTo\(|localPath\(/.test(source))
      .map(([key]) => rel(key))
      .filter((file) => !(file in CHECKED_UPSTREAM));
    expect(unsafe).toEqual([]);
  });
});
