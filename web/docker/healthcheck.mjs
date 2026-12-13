// Owner WP: P7-03
// Docker HEALTHCHECK: the app answers on its base path without a server error. "/" redirects to
// the entry page (or the login page) after reading the shell data, so it also proves MongoDB is
// reachable and the startup migrations ran.
const port = process.env.PORT || "8080";
const basePath = (process.env.GROCY_BASE_PATH || "").replace(/\/+$/, "");
const url = `http://127.0.0.1:${port}${basePath || "/"}`;

try {
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) });
  if (response.status >= 500) {
    console.error(`unhealthy: ${url} answered ${response.status}`);
    process.exit(1);
  }
} catch (error) {
  console.error(`unhealthy: ${url}: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
