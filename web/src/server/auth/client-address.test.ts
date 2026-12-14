// Owner WP: FIX-007
import { describe, expect, it } from "vitest";

import {
  PEER_ADDRESS_HEADER,
  clientAddress,
  normalizeAddress,
  parseTrustedProxies,
  peerAddress,
} from "./client-address";

function headers(peer: string | null, forwardedFor?: string): Headers {
  const result = new Headers();
  if (peer !== null) result.set(PEER_ADDRESS_HEADER, peer);
  if (forwardedFor !== undefined) result.set("x-forwarded-for", forwardedFor);
  return result;
}

describe("normalizeAddress", () => {
  it.each([
    ["127.0.0.1", "127.0.0.1"],
    ["::ffff:10.1.2.3", "10.1.2.3"],
    ["[::1]", "::1"],
    ["fe80::1%eth0", "fe80::1"],
    ["FD00::A", "fd00::a"],
    ["", null],
    ["unknown", null],
    [null, null],
  ])("%j -> %j", (raw, expected) => {
    expect(normalizeAddress(raw)).toBe(expected);
  });
});

describe("parseTrustedProxies", () => {
  it("is null (no restriction) when empty", () => {
    for (const value of ["", [], " , ", false, undefined]) {
      expect(parseTrustedProxies(value)).toBeNull();
    }
  });

  it("matches addresses and CIDR ranges, IPv4 and IPv6", () => {
    const list = parseTrustedProxies("10.0.0.0/8, 192.168.1.5 fd00::/8,::1")!;
    expect(list.entries).toEqual(["10.0.0.0/8", "192.168.1.5", "fd00::/8", "::1"]);
    for (const ok of ["10.200.3.4", "::ffff:10.0.0.1", "192.168.1.5", "fd12::3", "::1"]) {
      expect(list.contains(ok)).toBe(true);
    }
    for (const no of ["11.0.0.1", "192.168.1.6", "fe80::1", "127.0.0.1", "", "junk"]) {
      expect(list.contains(no)).toBe(false);
    }
  });

  it("accepts the array form of config.json and env (comma-split)", () => {
    const list = parseTrustedProxies(["172.16.0.0/12", "127.0.0.1 ::1"])!;
    expect(list.contains("172.20.0.3")).toBe(true);
    expect(list.contains("::1")).toBe(true);
  });

  it.each(["proxy.local", "10.0.0.0/33", "10.0.0.0/", "10.0.0.0/8/1", "::1/129", "10.0.0.0/x"])(
    "rejects %j",
    (entry) => {
      expect(() => parseTrustedProxies(entry)).toThrow(/REVERSE_PROXY_AUTH_TRUSTED_PROXIES/);
    },
  );
});

describe("clientAddress", () => {
  const trusted = parseTrustedProxies("10.0.0.0/8")!;

  it("is the peer address without a trusted list (X-Forwarded-For ignored)", () => {
    expect(clientAddress(headers("::ffff:203.0.113.9", "1.2.3.4"), null)).toBe("203.0.113.9");
    expect(peerAddress(headers(null))).toBeNull();
    expect(clientAddress(headers(null, "1.2.3.4"), trusted)).toBeNull();
  });

  it("ignores X-Forwarded-For from untrusted peers", () => {
    expect(clientAddress(headers("203.0.113.9", "1.2.3.4"), trusted)).toBe("203.0.113.9");
  });

  it("takes the last untrusted X-Forwarded-For entry behind trusted proxies", () => {
    expect(clientAddress(headers("10.0.0.2", "6.6.6.6, 198.51.100.7, 10.0.0.3"), trusted)).toBe(
      "198.51.100.7",
    );
    expect(clientAddress(headers("10.0.0.2"), trusted)).toBe("10.0.0.2");
    expect(clientAddress(headers("10.0.0.2", "10.1.1.1"), trusted)).toBe("10.1.1.1");
    expect(clientAddress(headers("10.0.0.2", "garbage, 10.1.1.1"), trusted)).toBe("10.1.1.1");
  });
});
