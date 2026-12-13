// Owner WP: P7-03
// Docker HEALTHCHECK: the app answers on its base path without a server error. "/" redirects to
// the entry page (or the login page) after reading the shell data, so it also proves MongoDB is
// reachable and the startup migrations ran.
//
// With reverse-proxy authentication (GROCY_AUTH_CLASS=reverse-proxy or the legacy class name),
// every request without the auth header answers 500, like legacy. The check cannot sign in
// without creating a user, so in that mode any HTTP answer counts as healthy (decision
// healthcheck-reverse-proxy-auth; adopted by P7-04a).
const port = process.env.PORT || "8080";
const basePath = (process.env.GROCY_BASE_PATH || "").replace(/\/+$/, "");
const url = `http://127.0.0.1:${port}${basePath || "/"}`;
const reverseProxyAuth = /(^|\\)(reverse-proxy|ReverseProxyAuthMiddleware)$/.test(
  process.env.GROCY_AUTH_CLASS || "",
);

try {
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) });
  if (response.status >= 500 && !reverseProxyAuth) {
    console.error(`unhealthy: ${url} answered ${response.status}`);
    process.exit(1);
  }
} catch (error) {
  console.error(`unhealthy: ${url}: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
