// Owner WP: P5-10
// Legacy route (reference/ui-routes.md):
//   GET /transfer -> StockController::Transfer (views/transfer.blade.php, public/viewjs/transfer.js)
//   (query `product`, `locationId`, `stockId`, `flow`, `barcode`; `embedded` is ignored)
import type { Metadata } from "next";

import { TransferForm } from "@/features/transfer-inventory/components/transfer-form";
import { loadTransferData } from "@/features/transfer-inventory/server/load";
import type { TransferQuery } from "@/features/transfer-inventory/types";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Transfer" };

function intParam(value: string | string[] | undefined): number | null {
  return typeof value === "string" && /^\d+$/.test(value) ? Number(value) : null;
}

export default async function Page({ searchParams }: PageProps<"/transfer">) {
  const ctx = await getPageRequestContext();
  const data = await loadTransferData(ctx);
  const sp = await searchParams;
  const query: TransferQuery = {
    locationId: intParam(sp.locationId),
    stockId: typeof sp.stockId === "string" && sp.stockId !== "" ? sp.stockId : null,
  };
  return <TransferForm data={data} query={query} />;
}
