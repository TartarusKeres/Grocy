// Owner WP: P6-01
// Legacy route (reference/ui-routes.md):
//   GET /manifest -> SystemController::Manifest
import type { NextRequest } from "next/server";

import { buildWebManifest } from "@/components/runtime/manifest";
import { getPageRequestContext } from "@/server/auth";

/**
 * Port of `SystemController::Manifest`: the PWA manifest of the current page. `data` is base64 of
 * `<page title>#<start URL>`. Needs a session like every UI route (redirects to /login).
 */
export async function GET(request: NextRequest): Promise<Response> {
  await getPageRequestContext();
  const manifest = buildWebManifest(request.nextUrl.searchParams.get("data"));
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/json" },
  });
}
