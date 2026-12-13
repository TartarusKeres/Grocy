// Owner WP: P8-03
// Performance smoke check: times key API endpoints and pages on the legacy PHP app and on the
// Next.js app, both loaded with the large dataset, and prints p50/p95 per target as Markdown.
//   node --import tsx tests/perf/bench.ts --legacy http://127.0.0.1:8141 --next http://127.0.0.1:3100
//        [--runs 40] [--warmup 5] [--json out.json]
// Requests run one at a time (no concurrency): this is a latency smoke test, not a load test.
// Legacy calls send the oracle API key; the Next.js server is expected to run with
// GROCY_DISABLE_AUTH=1 (pages and API without login). Writes book on both apps alike (each add is
// followed by a consume of the same amount), so both datasets grow the same way.
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

interface Endpoint {
  readonly name: string;
  readonly method: "GET" | "POST";
  /** Path below the app root, e.g. `/api/stock`. */
  readonly path: string;
  readonly body?: unknown;
}

export const ENDPOINTS: readonly Endpoint[] = [
  { name: "system info (baseline)", method: "GET", path: "/api/system/info" },
  { name: "stock overview", method: "GET", path: "/api/stock" },
  { name: "stock volatile", method: "GET", path: "/api/stock/volatile" },
  { name: "product details", method: "GET", path: "/api/stock/products/5" },
  { name: "product entries", method: "GET", path: "/api/stock/products/5/entries" },
  { name: "product price history", method: "GET", path: "/api/stock/products/5/price-history" },
  { name: "objects products", method: "GET", path: "/api/objects/products" },
  { name: "objects stock_log (all)", method: "GET", path: "/api/objects/stock_log" },
  {
    name: "objects stock_log (filtered)",
    method: "GET",
    path: "/api/objects/stock_log?query%5B%5D=product_id%3D5&order=row_created_timestamp%3Adesc&limit=50",
  },
  { name: "objects recipes", method: "GET", path: "/api/objects/recipes" },
  { name: "objects recipes_pos", method: "GET", path: "/api/objects/recipes_pos" },
  { name: "recipes fulfillment", method: "GET", path: "/api/recipes/fulfillment" },
  { name: "chores", method: "GET", path: "/api/chores" },
  {
    name: "purchase (add)",
    method: "POST",
    path: "/api/stock/products/5/add",
    body: { amount: 1 },
  },
  {
    name: "consume",
    method: "POST",
    path: "/api/stock/products/5/consume",
    body: { amount: 1 },
  },
  { name: "page /stockoverview", method: "GET", path: "/stockoverview" },
  { name: "page /stockjournal", method: "GET", path: "/stockjournal" },
  { name: "page /recipes", method: "GET", path: "/recipes" },
  { name: "page /products", method: "GET", path: "/products" },
];

const API_KEY = process.env.ORACLE_API_KEY ?? "oracle-legacy-runner-api-key";

interface Stats {
  readonly status: number;
  readonly bytes: number;
  readonly p50: number;
  readonly p95: number;
}

function percentile(sorted: readonly number[], p: number): number {
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)] ?? Number.NaN;
}

async function call(base: string, e: Endpoint, legacy: boolean): Promise<[number, number, number]> {
  const headers: Record<string, string> = { Accept: "application/json, text/html" };
  if (legacy) headers["GROCY-API-KEY"] = API_KEY;
  if (e.body !== undefined) headers["Content-Type"] = "application/json";
  const start = performance.now();
  const res = await fetch(base + e.path, {
    method: e.method,
    headers,
    redirect: "manual",
    ...(e.body !== undefined ? { body: JSON.stringify(e.body) } : {}),
  });
  const bytes = (await res.arrayBuffer()).byteLength;
  return [performance.now() - start, res.status, bytes];
}

async function measure(base: string, e: Endpoint, legacy: boolean, runs: number, warmup: number) {
  const times: number[] = [];
  let status = 0;
  let bytes = 0;
  for (let i = 0; i < warmup + runs; i++) {
    const [ms, s, b] = await call(base, e, legacy);
    status = s;
    bytes = b;
    if (i >= warmup) times.push(ms);
  }
  times.sort((a, b) => a - b);
  return { status, bytes, p50: percentile(times, 50), p95: percentile(times, 95) } satisfies Stats;
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      legacy: { type: "string", default: "http://127.0.0.1:8141" },
      next: { type: "string", default: "http://127.0.0.1:3100" },
      runs: { type: "string", default: "40" },
      warmup: { type: "string", default: "5" },
      json: { type: "string" },
    },
  });
  const runs = Number(values.runs);
  const warmup = Number(values.warmup);
  const results: { endpoint: Endpoint; legacy: Stats; next: Stats; ratio: number }[] = [];
  for (const endpoint of ENDPOINTS) {
    const legacy = await measure(values.legacy, endpoint, true, runs, warmup);
    const next = await measure(values.next, endpoint, false, runs, warmup);
    results.push({ endpoint, legacy, next, ratio: next.p95 / legacy.p95 });
    process.stderr.write(
      `${endpoint.name}: legacy p95 ${legacy.p95.toFixed(1)} ms, next p95 ${next.p95.toFixed(1)} ms\n`,
    );
  }
  if (values.json) writeFileSync(values.json, JSON.stringify(results, null, 2) + "\n");

  const ms = (n: number) => n.toFixed(1);
  const lines = [
    `Runs per endpoint: ${runs} (after ${warmup} warm-up), sequential.`,
    "",
    "| Endpoint | Legacy p50 | Legacy p95 | Next p50 | Next p95 | p95 ratio | Status L/N | Bytes L/N |",
    "|---|---:|---:|---:|---:|---:|---|---|",
    ...results.map(
      ({ endpoint, legacy, next, ratio }) =>
        `| ${endpoint.method} \`${endpoint.path.split("?")[0]}\`${endpoint.path.includes("?") ? " (query)" : ""} | ${ms(legacy.p50)} | ${ms(legacy.p95)} | ${ms(next.p50)} | ${ms(next.p95)} | ${ratio.toFixed(2)}${ratio > 1.5 ? " ⚠" : ""} | ${legacy.status}/${next.status} | ${legacy.bytes}/${next.bytes} |`,
    ),
  ];
  process.stdout.write(lines.join("\n") + "\n");
}

main().catch((error: unknown) => {
  process.stderr.write(`bench: ${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
});
