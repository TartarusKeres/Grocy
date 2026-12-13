// Owner WP: P5-10
// Legacy route (reference/ui-routes.md):
//   GET /inventory -> StockController::Inventory (views/inventory.blade.php, public/viewjs/inventory.js)
//   (query `product`, `flow`, `barcode`; `embedded` is ignored)
import type { Metadata } from "next";

import { InventoryForm } from "@/features/transfer-inventory/components/inventory-form";
import { loadInventoryData } from "@/features/transfer-inventory/server/load";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Inventory" };

export default async function Page() {
  const ctx = await getPageRequestContext();
  return <InventoryForm data={await loadInventoryData(ctx)} />;
}
