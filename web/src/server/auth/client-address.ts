// Owner WP: FIX-007
import "server-only";

import { BlockList, isIP } from "node:net";

import { GrocyError } from "@/server/contracts";

/**
 * Network address helpers for auth hardening (FIX-007): the TCP peer address, the
 * `REVERSE_PROXY_AUTH_TRUSTED_PROXIES` list and the client address behind trusted proxies.
 *
 * Next.js route handlers and Server Functions cannot see the socket, and the `X-Forwarded-For` it
 * passes on is the client's own when one is sent. So `instrumentation.ts` stamps every incoming
 * request with {@link PEER_ADDRESS_HEADER}, overwriting any value the client sent.
 */
export const PEER_ADDRESS_HEADER = "x-grocy-peer-address";

/** A parsed trusted-proxy list. */
export interface TrustedProxies {
  readonly entries: readonly string[];
  contains(address: string): boolean;
}

/**
 * Canonical form of an IP address: IPv4-mapped IPv6 (`::ffff:10.0.0.1`) becomes IPv4, brackets and
 * an IPv6 zone (`%eth0`) are removed. `null` when it is not an IP address.
 */
export function normalizeAddress(raw: string | null | undefined): string | null {
  let value = (raw ?? "").trim();
  if (value.startsWith("[") && value.endsWith("]")) value = value.slice(1, -1);
  const zone = value.indexOf("%");
  if (zone >= 0) value = value.slice(0, zone);
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(value);
  if (mapped?.[1] !== undefined) value = mapped[1];
  return isIP(value) === 0 ? null : value.toLowerCase();
}

/**
 * Parses the `REVERSE_PROXY_AUTH_TRUSTED_PROXIES` setting: addresses or CIDR ranges, IPv4 or IPv6,
 * separated by commas or whitespace (a JSON array from `config.json` works too). `null` when the
 * setting is empty (= no restriction, legacy behaviour). Throws on an invalid entry.
 */
export function parseTrustedProxies(setting: unknown): TrustedProxies | null {
  if (setting === false || setting === null || setting === undefined) return null;
  const raw = (Array.isArray(setting) ? setting.map(String) : [String(setting)]).flatMap((entry) =>
    entry.split(/[\s,]+/),
  );
  const entries = raw.map((entry) => entry.trim()).filter((entry) => entry !== "");
  if (entries.length === 0) return null;
  const list = new BlockList();
  for (const entry of entries) {
    const [address, prefixText, ...rest] = entry.split("/");
    const normalized = normalizeAddress(address);
    const family = normalized === null ? 0 : isIP(normalized);
    const maxPrefix = family === 4 ? 32 : 128;
    const prefix = prefixText === undefined ? maxPrefix : Number(prefixText);
    if (
      normalized === null ||
      rest.length > 0 ||
      !Number.isInteger(prefix) ||
      prefix < 0 ||
      prefix > maxPrefix ||
      (prefixText !== undefined && !/^\d+$/.test(prefixText))
    ) {
      throw new GrocyError(
        `REVERSE_PROXY_AUTH_TRUSTED_PROXIES: "${entry}" is not an IP address or CIDR range`,
      );
    }
    list.addSubnet(normalized, prefix, family === 4 ? "ipv4" : "ipv6");
  }
  return {
    entries,
    contains(address) {
      const normalized = normalizeAddress(address);
      if (normalized === null) return false;
      return list.check(normalized, isIP(normalized) === 4 ? "ipv4" : "ipv6");
    },
  };
}

/** The TCP peer address of the request (stamped by `instrumentation.ts`), or `null`. */
export function peerAddress(headers: Headers): string | null {
  return normalizeAddress(headers.get(PEER_ADDRESS_HEADER));
}

/**
 * The client address: the peer address, or, when the peer is a trusted proxy, the last
 * `X-Forwarded-For` entry that is not a trusted proxy itself. Without a trusted-proxy list,
 * `X-Forwarded-For` is ignored (anyone could send it). `null` when unknown.
 */
export function clientAddress(headers: Headers, trusted: TrustedProxies | null): string | null {
  const peer = peerAddress(headers);
  if (peer === null || trusted === null || !trusted.contains(peer)) return peer;
  const forwarded = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
  let client = peer;
  for (let i = forwarded.length - 1; i >= 0; i--) {
    const address = normalizeAddress(forwarded[i]);
    if (address === null) break;
    client = address;
    if (!trusted.contains(address)) break;
  }
  return client;
}
