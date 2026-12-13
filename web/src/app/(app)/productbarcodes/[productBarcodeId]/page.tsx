// Owner WP: P5-05
// Legacy route (reference/ui-routes.md):
//   GET /productbarcodes/{productBarcodeId} -> StockController::ProductBarcodesEditForm (views/productbarcodeform.blade.php, public/viewjs/productbarcodeform.js)
//   (`new` = create mode; query `product` = the barcode's product, `returnto` = where Save goes)
import { notFound } from "next/navigation";

import { BarcodeEditPage } from "@/features/products/components/barcode-form";
import { safeReturnPath } from "@/features/products/query";
import { loadBarcodeFormData, parsePageId } from "@/features/products/server/load";
import { getPageRequestContext } from "@/server/auth";

function first(value: string | string[] | undefined): string | null {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

export default async function Page({
  params,
  searchParams,
}: PageProps<"/productbarcodes/[productBarcodeId]">) {
  const ctx = await getPageRequestContext();
  const id = parsePageId((await params).productBarcodeId);
  if (id === null) notFound();
  const query = await searchParams;
  const productParam = first(query.product);
  const productId =
    productParam !== null && /^\d+$/.test(productParam) ? Number(productParam) : null;
  const data = await loadBarcodeFormData(ctx, id, productId);
  if (!data) notFound();
  const owner = data.product?.id ?? data.barcode?.product_id ?? null;
  const returnTo =
    safeReturnPath(first(query.returnto)) ?? (owner === null ? "/products" : `/product/${owner}`);
  return <BarcodeEditPage key={String(id)} data={data} returnTo={returnTo} />;
}
