// Owner WP: P5-08
// Legacy route (reference/ui-routes.md):
//   GET /purchase -> StockController::Purchase (views/purchase.blade.php, public/viewjs/purchase.js)
import type { Metadata } from "next";

import { PurchasePage } from "@/features/purchase/components/purchase-page";
import { loadPurchasePage } from "@/features/purchase/server/load";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Purchase" };

export default async function Page({ searchParams }: PageProps<"/purchase">) {
  const ctx = await getPageRequestContext();
  const data = await loadPurchasePage(ctx, await searchParams);
  return <PurchasePage data={data} />;
}
