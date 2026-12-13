// Owner WP: P5-11
// Legacy route (reference/ui-routes.md):
//   GET /stockreports/spendings -> StockReportsController::Spendings (views/stockreportspendings.blade.php, public/viewjs/stockreportspendings.js)
import type { Metadata } from "next";

import { SpendingsReport } from "@/features/stock-journal/components/spendings-report";
import { loadSpendings } from "@/features/stock-journal/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Stock report / Spendings" };

export default async function Page({ searchParams }: PageProps<"/stockreports/spendings">) {
  const ctx = await getPageRequestContext();
  const data = await loadSpendings(ctx, await searchParams);
  // Remount on navigation so the date pickers show the new range.
  return <SpendingsReport key={`${data.startDate}|${data.endDate}`} data={data} />;
}
