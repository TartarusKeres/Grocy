// Owner WP: P2-21 (adopted, unowned)
/**
 * Next.js server start hook: fresh-install bootstrap and the always-run checks (P2-21).
 * Node.js runtime only; skipped while `next build` collects pages.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  // FIX-007: the peer address for trusted-proxy checks and login throttling.
  const { installPeerAddressHeader } = await import("@/server/auth/peer-address");
  installPeerAddressHeader();
  const { startApp } = await import("@/server/services/system/startup");
  await startApp();
}
