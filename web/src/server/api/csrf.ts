import "server-only";

// Owner WP: FIX-006 (finding H1 of migration-plan/reports/security-base.md)

/** Methods that change data and so must come from Grocy's own origin. */
const UNSAFE_METHODS: ReadonlySet<string> = new Set(["POST", "PUT", "DELETE", "PATCH"]);

/** `Sec-Fetch-Site` values of a request started by another origin. */
const FOREIGN_FETCH_SITES: ReadonlySet<string> = new Set(["cross-site", "same-site"]);

/** The error text of the 403 answer to a blocked request. */
export const CROSS_ORIGIN_BLOCKED = "Cross-origin request blocked";

/** Lower-cased `host[:port]` of an `Origin` header, or `undefined` for `null`/garbage. */
function originHost(origin: string): string | undefined {
  try {
    const url = new URL(origin);
    return url.protocol === "http:" || url.protocol === "https:" ? url.host : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Hosts the request may legitimately come from: `Host`, plus every `X-Forwarded-Host` entry. Trusting
 * `X-Forwarded-Host` needs no proxy setting: a page on another origin cannot add that header without
 * a CORS preflight, which the API never grants (decision `fix-006-forwarded-host`).
 */
function requestHosts(headers: Headers): Set<string> {
  const hosts = new Set<string>();
  const add = (value: string | null) => {
    for (const part of value?.split(",") ?? []) {
      const host = part.trim().toLowerCase();
      if (host) hosts.add(host);
    }
  };
  add(headers.get("host"));
  add(headers.get("x-forwarded-host"));
  return hosts;
}

/**
 * True when a browser on another origin (cross-site, or same-site such as a sibling subdomain or
 * another port of the host) sent the request. Uses `Sec-Fetch-Site` when present, else compares the
 * `Origin` host with the request host. Requests with neither header (curl, server-side fetch, tests)
 * are not foreign.
 */
export function isForeignOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null) return FOREIGN_FETCH_SITES.has(site.trim().toLowerCase());
  const origin = request.headers.get("origin");
  if (origin === null) return false;
  const host = originHost(origin);
  return host === undefined || !requestHosts(request.headers).has(host);
}

/** True when the request would change data and comes from another origin (CSRF guard). */
export function isCrossOriginWrite(request: Request): boolean {
  return UNSAFE_METHODS.has(request.method.toUpperCase()) && isForeignOrigin(request);
}
