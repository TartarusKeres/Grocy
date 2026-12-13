// Owner WP: P1-13
// Legacy route (reference/ui-routes.md):
//   GET / -> SystemController::Root
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { entryPagePath } from "@/components/layout/navigation";
import { loadShellData } from "@/components/layout/shell-data";

/**
 * Port of `SystemController::Root`: redirects to the `ENTRY_PAGE`. The schema migration and demo
 * data steps of legacy Root are not done here (MongoDB has no migrations; demo mode is dropped by
 * ADR-011; first-run bootstrap is P2-21).
 */
export default async function Page() {
  await connection(); // the entry page is runtime configuration, never prerendered
  const shell = await loadShellData();
  redirect(entryPagePath(shell.entryPage, shell.featureFlags));
}
