// Owner WP: P5-07
// Legacy route (reference/ui-routes.md):
//   GET /stockoverview -> StockController::Overview (views/stockoverview.blade.php, public/viewjs/stockoverview.js)
import type { Metadata } from "next";

import { StockOverview } from "@/features/stock-overview/components/stock-overview";
import { loadStockOverview } from "@/features/stock-overview/server/loaders";
import { getFormatOptions } from "@/server/i18n";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Stock overview" };

export default async function Page() {
  const ctx = await getPageRequestContext();
  const [data, formatOptions] = await Promise.all([loadStockOverview(ctx), getFormatOptions(ctx)]);
  return <StockOverview data={data} formatOptions={formatOptions} />;
}
