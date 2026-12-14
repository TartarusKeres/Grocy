// Owner WP: P5-16
// Legacy route (reference/ui-routes.md):
//   GET /choresjournal -> ChoresController::Journal (views/choresjournal.blade.php, public/viewjs/choresjournal.js)
import type { Metadata } from "next";

import { ChoresJournal } from "@/features/chores/components/chores-journal";
import { loadChoresJournal } from "@/features/chores/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Chores journal" };

export default async function Page({ searchParams }: PageProps<"/choresjournal">) {
  const ctx = await getPageRequestContext();
  return <ChoresJournal data={await loadChoresJournal(ctx, await searchParams)} />;
}
