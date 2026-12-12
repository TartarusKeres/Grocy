// Legacy UI screenshot capture (P0-04a; reused by P0-04b).
//
// Logs into a running legacy runner (oracle/legacy-runner) and saves one PNG per route.
//
// Usage:
//   node --experimental-strip-types oracle/ui-capture/capture.ts <out-dir> <route> [<route>...]
//   ORACLE_BASE_URL=http://127.0.0.1:8111 ORACLE_USER=admin ORACLE_PASSWORD=admin \
//     node --experimental-strip-types oracle/ui-capture/capture.ts oracle/ui-capture/base/screens /stockoverview
//
// Routes are legacy paths (with query strings if needed). Desktop only: 1440 px wide.
// Output file name = route with "/" replaced by "_", e.g. /stockoverview -> stockoverview.png.
// Runs against chromium from the sandbox (see the environment docs); no playwright install.

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const baseUrl = (process.env.ORACLE_BASE_URL || "http://127.0.0.1:8111").replace(/\/$/, "");
const user = process.env.ORACLE_USER || "admin";
const password = process.env.ORACLE_PASSWORD || "admin";
const [outDir, ...routes] = process.argv.slice(2);

if (!outDir || routes.length === 0) {
	console.error("usage: capture.ts <out-dir> <route> [<route>...]");
	process.exit(2);
}

function fileName(route: string): string {
	const slug = route.replace(/^\/+/, "").replace(/[?&=]/g, "-").replace(/\/+/g, "_") || "root";
	return `${slug}.png`;
}

async function main(): Promise<void> {
	fs.mkdirSync(outDir, { recursive: true });
	const executablePath = fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
	const browser = await chromium.launch({
		executablePath,
		args: ["--no-sandbox"],
	});
	const context = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		deviceScaleFactor: 1,
		locale: "en-US",
	});
	const page = await context.newPage();

	// Log in once; the session cookie is kept for all routes.
	await page.goto(`${baseUrl}/login`, { waitUntil: "networkidle" });
	await page.fill("#username", user);
	await page.fill("#password_input", password);
	await page.click("#login-button");
	// Wait for the redirect away from /login; a failed login stays on it.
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
