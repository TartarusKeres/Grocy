// Owner WP: P5-16
// Legacy route (reference/ui-routes.md):
//   GET /chores -> ChoresController::ChoresList (views/chores.blade.php, public/viewjs/chores.js)
import type { Metadata } from "next";

import { ChoresList } from "@/features/chores/components/chores-list";
import { loadChoresList } from "@/features/chores/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Chores" };

export default async function Page({ searchParams }: PageProps<"/chores">) {
  const ctx = await getPageRequestContext();
  const includeDisabled = (await searchParams).include_disabled !== undefined;
  const rows = await loadChoresList(ctx, includeDisabled);
  return <ChoresList rows={rows} includeDisabled={includeDisabled} />;
}
