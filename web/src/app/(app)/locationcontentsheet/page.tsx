// Owner WP: P5-07
// Legacy route (reference/ui-routes.md):
//   GET /locationcontentsheet -> StockController::LocationContentSheet (views/locationcontentsheet.blade.php, public/viewjs/locationcontentsheet.js)
import type { Metadata } from "next";

import { LocationContentSheet } from "@/features/stock-overview/components/location-content-sheet";
import { loadLocationContentSheet } from "@/features/stock-overview/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Location Content Sheet" };

export default async function Page({ searchParams }: PageProps<"/locationcontentsheet">) {
  const ctx = await getPageRequestContext();
  return <LocationContentSheet data={await loadLocationContentSheet(ctx, await searchParams)} />;
}
