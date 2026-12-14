// Owner WP: P5-06
// Legacy route (reference/ui-routes.md):
//   GET /product/{productId} -> StockController::ProductEditForm (views/productform.blade.php, public/viewjs/productform.js)
//   (`new` = create mode; query `flow`, `name`, `returnto`, `closeAfterCreation`)
import { notFound } from "next/navigation";

import { ProductForm } from "@/features/product-form/components/product-form";
import { loadProductFormData, parseProductId } from "@/features/product-form/server/load";
import type { ProductFormQuery } from "@/features/product-form/types";
import { safeReturnPath } from "@/lib/return-path";
import { getPageRequestContext } from "@/server/auth";

function param(value: string | string[] | undefined): string | null {
  return typeof value === "string" ? value : null;
}

export default async function Page({ params, searchParams }: PageProps<"/product/[productId]">) {
  const ctx = await getPageRequestContext();
  const id = parseProductId((await params).productId);
  if (id === null) notFound();
  const data = await loadProductFormData(ctx, id);
  if (!data) notFound();
  const sp = await searchParams;
  const query: ProductFormQuery = {
    flow: param(sp.flow),
    name: param(sp.name),
    returnto: safeReturnPath(param(sp.returnto)),
    closeAfterCreation: sp.closeAfterCreation !== undefined,
  };
  return <ProductForm key={String(id)} data={data} query={query} />;
}
