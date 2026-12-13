// Owner WP: P2-17
import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

/** A recorded HTTP exchange (`__fixtures__/*.json`). */
export interface RecordedExchange {
  readonly request: { readonly method: string; readonly url: string };
  readonly response: {
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
    /** JSON body, or a base64 string when `bodyBase64` is set. */
    readonly body: unknown;
    readonly bodyBase64?: boolean;
  };
}

/** Loads `__fixtures__/<name>.json`. Test-only. */
export function recordedExchange(name: string): RecordedExchange {
  const file = path.join(import.meta.dirname, "__fixtures__", `${name}.json`);
  return JSON.parse(readFileSync(file, "utf8")) as RecordedExchange;
}

/**
 * A `fetch` that answers only the given recorded exchanges (matched on method and URL) and fails
 * every other request, so tests never hit the network. `calls` records the requests made.
 */
export function replayFetch(exchanges: readonly RecordedExchange[]): typeof fetch & {
  calls: { url: string; headers: Headers }[];
} {
  const calls: { url: string; headers: Headers }[] = [];
  const fn = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = input instanceof Request ? input.url : String(input);
    const method = init?.method ?? "GET";
    calls.push({ url, headers: new Headers(init?.headers) });
    const hit = exchanges.find((e) => e.request.url === url && e.request.method === method);
    if (!hit)
      return Promise.reject(new TypeError(`fetch failed: no recording for ${method} ${url}`));
    const { status, headers, body, bodyBase64 } = hit.response;
    const payload =
      bodyBase64 === true ? Buffer.from(body as string, "base64") : JSON.stringify(body);
    return Promise.resolve(new Response(payload, { status, headers }));
  };
  return Object.assign(fn as typeof fetch, { calls });
}
