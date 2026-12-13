// Owner WP: P8-03
// Page load smoke check: loads pages in Chromium on the legacy app and on the Next.js app (both on
// the large dataset, both without login: legacy with GROCY_DISABLE_AUTH=true, Next.js with
// GROCY_DISABLE_AUTH=1) and reports p50/p95 of "fully loaded": the later of the load event and the
// end of the last network response (Next.js pages fetch their data from the API after hydration).
//   node --import tsx tests/perf/pages.ts --legacy http://127.0.0.1:8141 --next http://127.0.0.1:3100
//        [--runs 10] [--warmup 2]
import { parseArgs } from "node:util";

import { chromium, type Browser } from "@playwright/test";

export const PAGES: readonly string[] = [
  "/stockoverview",
  "/stockjournal",
  "/stockentries",
  "/products",
  "/recipes",
  "/shoppinglist",
  "/choresoverview",
];

async function loadOnce(browser: Browser, url: string): Promise<number> {
  const page = await browser.newPage();
  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
    return await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
      const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      return Math.max(nav.loadEventEnd, ...resources.map((r) => r.responseEnd));
    });
  } finally {
    await page.close();
  }
}

function percentile(sorted: readonly number[], p: number): number {
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)] ?? Number.NaN;
}

async function measure(browser: Browser, url: string, runs: number, warmup: number) {
  const times: number[] = [];
  for (let i = 0; i < warmup + runs; i++) {
    const ms = await loadOnce(browser, url);
    if (i >= warmup) times.push(ms);
  }
  times.sort((a, b) => a - b);
  return { p50: percentile(times, 50), p95: percentile(times, 95) };
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      legacy: { type: "string", default: "http://127.0.0.1:8141" },
      next: { type: "string", default: "http://127.0.0.1:3100" },
      runs: { type: "string", default: "10" },
      warmup: { type: "string", default: "2" },
    },
  });
  const runs = Number(values.runs);
  const warmup = Number(values.warmup);
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  const ms = (n: number) => n.toFixed(0);
  const lines = [
    `Runs per page: ${runs} (after ${warmup} warm-up), one at a time, browser cache warm.`,
    "",
    "| Page | Legacy p50 | Legacy p95 | Next p50 | Next p95 | p95 ratio |",
    "|---|---:|---:|---:|---:|---:|",
  ];
  try {
    for (const page of PAGES) {
      const legacy = await measure(browser, values.legacy + page, runs, warmup);
      const next = await measure(browser, values.next + page, runs, warmup);
      const ratio = next.p95 / legacy.p95;
      lines.push(
        `| \`${page}\` | ${ms(legacy.p50)} | ${ms(legacy.p95)} | ${ms(next.p50)} | ${ms(next.p95)} | ${ratio.toFixed(2)}${ratio > 1.5 ? " ⚠" : ""} |`,
      );
      process.stderr.write(
        `${page}: legacy p95 ${ms(legacy.p95)} ms, next p95 ${ms(next.p95)} ms\n`,
      );
    }
  } finally {
    await browser.close();
  }
  process.stdout.write(lines.join("\n") + "\n");
}

main().catch((error: unknown) => {
  process.stderr.write(`pages: ${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
});
