import type { NextConfig } from "next";

/**
 * Sub-path the app is served under, fixed at build time (ADR-009).
 * Legacy Grocy read BASE_PATH at runtime; Next.js inlines basePath into the client bundles,
 * so it comes from the build-time env GROCY_BASE_PATH instead. Empty or "/" means the root.
 */
export function normalizeBasePath(raw: string | undefined): string {
  const value = (raw ?? "").trim().replace(/\/+$/, "");
  if (value === "") {
    return "";
  }
  if (!value.startsWith("/") || /[\s?#]/.test(value)) {
    throw new Error(
      `GROCY_BASE_PATH must be empty or a path starting with "/" (got "${raw ?? ""}")`,
    );
  }
  return value;
}

/**
 * Hardening headers on every response (FIX-007, finding M3; legacy sent none): no framing by other
 * origins (clickjacking), no MIME sniffing, no referrer to other origins.
 */
export const SECURITY_HEADERS: ReadonlyArray<{ key: string; value: string }> = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  basePath: normalizeBasePath(process.env.GROCY_BASE_PATH),
  reactStrictMode: true,
  poweredByHeader: false,
  headers() {
    return Promise.resolve([{ source: "/:path*", headers: [...SECURITY_HEADERS] }]);
  },
  // forbidden() renders (app)/forbidden.tsx with status 403 (P1-13); still experimental in Next 16.5.
  experimental: { authInterrupts: true },
  // Native modules and packages that must be required at runtime instead of bundled.
  // Most are on Next.js' built-in list already; listed explicitly so the Docker build (P7-03) knows.
  serverExternalPackages: [
    "@node-rs/argon2",
    "better-sqlite3",
    "sharp",
    "mongodb",
    "mongoose",
    "mongodb-memory-server",
    "pino",
    "node-thermal-printer",
  ],
};

export default nextConfig;
