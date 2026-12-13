// Owner WP: P5-07
// Legacy route (reference/ui-routes.md):
//   GET /stockentries -> StockController::Stockentries (views/stockentries.blade.php, public/viewjs/stockentries.js)
import type { Metadata } from "next";

import { StockEntries } from "@/features/stock-overview/components/stock-entries";
import { loadStockEntries } from "@/features/stock-overview/server/loaders";
import { getFormatOptions } from "@/server/i18n";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Stock entries" };

export default async function Page({ searchParams }: PageProps<"/stockentries">) {
  const ctx = await getPageRequestContext();
  const [data, formatOptions] = await Promise.all([
    loadStockEntries(ctx, await searchParams),
    getFormatOptions(ctx),
  ]);
  return <StockEntries data={data} formatOptions={formatOptions} />;
}
