// Owner WP: P5-07
// Legacy route (reference/ui-routes.md):
//   GET /stocksettings -> StockController::StockSettings (views/stocksettings.blade.php, public/viewjs/stocksettings.js)
import type { Metadata } from "next";

import { StockSettingsForm } from "@/features/stock-overview/components/stock-settings-form";
import { loadStockSettings } from "@/features/stock-overview/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Stock settings" };

export default async function Page() {
  const ctx = await getPageRequestContext();
  return <StockSettingsForm data={await loadStockSettings(ctx)} />;
}
