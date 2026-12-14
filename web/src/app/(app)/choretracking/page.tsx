// Owner WP: P5-16
// Legacy route (reference/ui-routes.md):
//   GET /choretracking -> ChoresController::TrackChoreExecution (views/choretracking.blade.php, public/viewjs/choretracking.js)
import type { Metadata } from "next";

import { ChoreTracking } from "@/features/chores/components/chore-tracking";
import { loadChoreTracking } from "@/features/chores/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Chore tracking" };

export default async function Page() {
  const ctx = await getPageRequestContext();
  return <ChoreTracking data={await loadChoreTracking(ctx)} />;
}
