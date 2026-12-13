// Owner WP: P5-11
// Legacy route (reference/ui-routes.md):
//   GET /stockjournal -> StockController::Journal (views/stockjournal.blade.php, public/viewjs/stockjournal.js)
import type { Metadata } from "next";

import { StockJournal } from "@/features/stock-journal/components/stock-journal";
import { loadStockJournal } from "@/features/stock-journal/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Stock journal" };

export default async function Page({ searchParams }: PageProps<"/stockjournal">) {
  const ctx = await getPageRequestContext();
  const data = await loadStockJournal(ctx, await searchParams);
  return <StockJournal data={data} />;
}
