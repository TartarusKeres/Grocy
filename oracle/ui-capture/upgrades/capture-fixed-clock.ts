// Legacy UI screenshot capture with the browser clock pinned to the runner's fake instant (P0-04b).
//
// Same usage and output names as ../capture.ts (P0-04a), plus a fixed browser clock. The legacy runner
// freezes the server clock at ORACLE_NOW, but the browser keeps the real date, so pages that compute
// dates in the browser (meal plan week, "3 days ago" relative times, due-soon thresholds) look wrong
// without this.
//
// Usage:
//   ORACLE_BASE_URL=http://127.0.0.1:8111 ORACLE_USER="Demo User" ORACLE_PASSWORD=admin \
//     node --experimental-strip-types oracle/ui-capture/upgrades/capture-fixed-clock.ts <out-dir> <route> [<route>...]
//
// ORACLE_NOW ("YYYY-MM-DD HH:MM:SS", default "2026-01-15 12:00:00") and ORACLE_TZ (IANA name, default "UTC")
// must match the runner's settings (oracle/legacy-runner/README.md). Desktop only: 1440 px wide.

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const baseUrl = (process.env.ORACLE_BASE_URL || "http://127.0.0.1:8111").replace(/\/$/, "");
const user = process.env.ORACLE_USER || "admin";
const password = process.env.ORACLE_PASSWORD || "admin";
const now = process.env.ORACLE_NOW || "2026-01-15 12:00:00";
const timezoneId = process.env.ORACLE_TZ || "UTC";
const [outDir, ...routes] = process.argv.slice(2);

if (!outDir || routes.length === 0) {
	console.error("usage: capture-fixed-clock.ts <out-dir> <route> [<route>...]");
	process.exit(2);
}
if (timezoneId !== "UTC") {
	// The fixed instant below is built as UTC; other zones would need an offset.
	console.error("capture-fixed-clock.ts: only ORACLE_TZ=UTC is supported");
	process.exit(2);
}

function fileName(route: string): string {
	const slug = route.replace(/^\/+/, "").replace(/[?&=]/g, "-").replace(/\/+/g, "_") || "root";
	return `${slug}.png`;
}

async function main(): Promise<void> {
	fs.mkdirSync(outDir, { recursive: true });
	const executablePath = fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
	const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
	const context = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		deviceScaleFactor: 1,
		locale: "en-US",
		timezoneId,
	});
	const page = await context.newPage();
	await page.clock.setFixedTime(new Date(now.replace(" ", "T") + "Z"));

	await page.goto(`${baseUrl}/login`, { waitUntil: "networkidle" });
	await page.fill("#username", user);
	await page.fill("#password_input", password);
	await page.click("#login-button");
	await page.waitForURL((url: URL) => !url.pathname.startsWith("/login"), { timeout: 30000 });
	await page.waitForLoadState("networkidle");

	for (const route of routes) {
		const target = `${baseUrl}${route.startsWith("/") ? route : "/" + route}`;
		await page.goto(target, { waitUntil: "networkidle" });
		const file = path.join(outDir, fileName(route));
		await page.screenshot({ path: file, fullPage: false });
		const size = fs.statSync(file).size;
		const note = size > 150 * 1024 ? "  (over 150 KB)" : "";
		process.stdout.write(`${route} -> ${file} (${Math.round(size / 1024)} KB)${note}\n`);
	}

	await browser.close();
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
