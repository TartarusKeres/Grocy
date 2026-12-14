import { describe, expect, it } from "vitest";

import { isCrossOriginWrite, isForeignOrigin } from "./csrf";

const req = (method: string, headers: Record<string, string>, url = "http://grocy.home/api/x") =>
  new Request(url, { method, headers });

describe("isForeignOrigin", () => {
  it.each([
    ["same-origin", false],
    ["none", false],
    ["same-site", true],
    ["cross-site", true],
    ["Cross-Site", true],
  ])("Sec-Fetch-Site %s → %s", (site, foreign) => {
    expect(isForeignOrigin(req("POST", { "Sec-Fetch-Site": site }))).toBe(foreign);
  });

  it("trusts Sec-Fetch-Site over a mismatched Origin", () => {
    const r = req("POST", {
      "Sec-Fetch-Site": "same-origin",
      Origin: "http://other.home",
      Host: "grocy.home",
    });
    expect(isForeignOrigin(r)).toBe(false);
  });

  it("passes requests with neither header (curl, server-side fetch)", () => {
    expect(isForeignOrigin(req("POST", { Host: "grocy.home" }))).toBe(false);
  });

  it("without Sec-Fetch-Site compares Origin with Host, port included", () => {
    expect(isForeignOrigin(req("POST", { Origin: "http://grocy.home", Host: "grocy.home" }))).toBe(
      false,
    );
    expect(
      isForeignOrigin(req("POST", { Origin: "https://GROCY.home:8443", Host: "grocy.home:8443" })),
    ).toBe(false);
    expect(
      isForeignOrigin(req("POST", { Origin: "http://grocy.home:9000", Host: "grocy.home:8080" })),
    ).toBe(true);
    expect(
      isForeignOrigin(req("POST", { Origin: "http://other.grocy.home", Host: "grocy.home" })),
    ).toBe(true);
  });

  it("blocks an opaque or malformed Origin", () => {
    expect(isForeignOrigin(req("POST", { Origin: "null", Host: "grocy.home" }))).toBe(true);
    expect(isForeignOrigin(req("POST", { Origin: "file:///x", Host: "grocy.home" }))).toBe(true);
  });

  it("accepts the X-Forwarded-Host of a reverse proxy that rewrites Host", () => {
    const r = req("POST", {
      Origin: "https://grocy.example.org",
      Host: "grocy:8080",
      "X-Forwarded-Host": "grocy.example.org, inner.proxy",
    });
    expect(isForeignOrigin(r)).toBe(false);
  });
});

describe("isCrossOriginWrite", () => {
  it.each(["POST", "PUT", "DELETE", "PATCH"])("guards %s", (method) => {
    expect(isCrossOriginWrite(req(method, { "Sec-Fetch-Site": "same-site" }))).toBe(true);
  });

  it.each(["GET", "HEAD", "OPTIONS"])("leaves %s alone", (method) => {
    expect(isCrossOriginWrite(req(method, { "Sec-Fetch-Site": "cross-site" }))).toBe(false);
  });
});
