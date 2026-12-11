/** HTTP helpers: URL building, a tiny cookie jar, and the request call. */

export const USER_AGENT = "grocy-oracle-harness/1";

export type QueryValue = string | number | boolean;
export type Query = Record<string, QueryValue | QueryValue[]>;

/**
 * Appends query parameters to a path that may already carry a query string. Array values become
 * repeated parameters with the key exactly as written, e.g. `{"query[]": ["a=1", "b=2"]}`.
 */
export function buildUrl(baseUrl: string, path: string, query?: Query): string {
  const url = baseUrl.replace(/\/+$/, "") + path;
  if (!query || Object.keys(query).length === 0) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const v of Array.isArray(value) ? value : [value]) params.append(key, String(v));
  }
  return url + (url.includes("?") ? "&" : "?") + params.toString();
}

export class CookieJar {
  private readonly cookies = new Map<string, string>();

  store(setCookieHeaders: string[]): void {
    for (const header of setCookieHeaders) {
      const [pair, ...attrs] = header.split(";");
      const eq = pair!.indexOf("=");
      if (eq <= 0) continue;
      const name = pair!.slice(0, eq).trim();
      const value = pair!.slice(eq + 1).trim();
      const expired = attrs.some((a) => /^\s*max-age\s*=\s*(0|-\d+)\s*$/i.test(a));
      if (expired || value === "" || value === "deleted") this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }

  header(): string | null {
    if (this.cookies.size === 0) return null;
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
}

export interface RawResponse {
  status: number;
  /** Lower-cased header names; repeated headers joined with ", " (set-cookie kept separately). */
  headers: Record<string, string>;
  setCookies: string[];
  bytes: Uint8Array;
}

export interface RawRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string | Uint8Array;
  timeoutMs?: number;
}

export async function send(req: RawRequest): Promise<RawResponse> {
  const headers = new Headers(req.headers);
  if (!headers.has("user-agent")) headers.set("user-agent", USER_AGENT);
  const res = await fetch(req.url, {
    method: req.method,
    headers,
    body: req.body === undefined ? undefined : (req.body as RequestInit["body"]),
    redirect: "manual",
    signal: AbortSignal.timeout(req.timeoutMs ?? 60_000),
  });
  const out: Record<string, string> = {};
  res.headers.forEach((value, key) => {
    if (key !== "set-cookie") out[key.toLowerCase()] = value;
  });
  return {
    status: res.status,
    headers: out,
    setCookies: res.headers.getSetCookie(),
    bytes: new Uint8Array(await res.arrayBuffer()),
  };
}
