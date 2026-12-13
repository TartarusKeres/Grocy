// Owner WP: P5-01
// Legacy route (reference/ui-routes.md):
//   GET /about -> SystemController::About (views/about.blade.php, public/viewjs/about.js)
import type { Metadata } from "next";
import { headers } from "next/headers";

import { About } from "@/features/system/about";
import { getPageRequestContext } from "@/server/auth";
import { getChangelog, getSystemInfo } from "@/server/services/system";

export const metadata: Metadata = { title: "About Grocy" };

/** Port of `SystemController::About`: system info and changelog (`?tab=changelog`). */
export default async function Page({ searchParams }: PageProps<"/about">) {
  const ctx = await getPageRequestContext();
  const [{ tab }, headerList] = await Promise.all([searchParams, headers()]);
  const [info, changelog] = await Promise.all([
    getSystemInfo(ctx, headerList.get("user-agent")),
    getChangelog(),
  ]);
  return (
    <About
      systemInfo={{
        version: info.grocy_version.Version,
        release_date: info.grocy_version.ReleaseDate,
        node_version: info.php_version,
        mongodb_version: info.sqlite_version,
        db_version: info.db_version,
        os: info.os,
        client: info.client,
      }}
      changelog={changelog.changelog_items}
      newestReleaseNumber={changelog.newest_release_number}
      now={ctx.clock.now()}
      tab={tab === "changelog" ? "changelog" : "system-info"}
    />
  );
}
