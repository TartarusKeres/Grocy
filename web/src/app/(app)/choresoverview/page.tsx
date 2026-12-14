// Owner WP: P5-16
// Legacy route (reference/ui-routes.md):
//   GET /choresoverview -> ChoresController::Overview (views/choresoverview.blade.php, public/viewjs/choresoverview.js)
import type { Metadata } from "next";

import { ChoresOverview } from "@/features/chores/components/chores-overview";
import { loadChoresOverview } from "@/features/chores/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Chores overview" };

export default async function Page({ searchParams }: PageProps<"/choresoverview">) {
  const ctx = await getPageRequestContext();
  return <ChoresOverview data={await loadChoresOverview(ctx, await searchParams)} />;
}
