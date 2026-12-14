/**
 * A `returnto`-style target that stays inside the app: the path, query and hash of `value` when it
 * resolves to Grocy's own origin, else `null`. Browsers (and `new URL`) read `\` as `/` and drop
 * tabs and newlines, so a prefix check alone lets `/\evil.example` or `/<TAB>/evil.example` through
 * as `//evil.example` (finding M1 of migration-plan/reports/security.md, P8-04b).
 */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/")) return null;
  const base = "http://grocy.invalid";
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return null;
  }
  return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : null;
}
