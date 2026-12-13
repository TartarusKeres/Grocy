// Owner WP: P5-04
// Legacy route (reference/ui-routes.md):
//   GET /quantityunitconversion/{quConversionId} -> StockController::QuantityUnitConversionEditForm
//   (`new` = create mode; query `qu-unit` = default conversion of that unit, `product` = override)
import { notFound } from "next/navigation";

import { QuConversionEditPage } from "@/features/master-data/components/qu-conversion-form";
import {
  loadConversion,
  loadProductRef,
  loadQuantityUnits,
  parseObjectId,
} from "@/features/master-data/server/loaders";
import { getPageRequestContext } from "@/server/auth";

function idParam(value: string | string[] | undefined): number | null {
  if (typeof value !== "string") return null;
  const id = parseObjectId(value);
  return typeof id === "number" ? id : null;
}

export default async function Page({
  params,
  searchParams,
}: PageProps<"/quantityunitconversion/[quConversionId]">) {
  const ctx = await getPageRequestContext();
  const id = parseObjectId((await params).quConversionId);
  if (id === null) notFound();
  const query = await searchParams;
  const conversion = id === "new" ? null : await loadConversion(ctx, id);
  if (id !== "new" && !conversion) notFound();
  const productId = idParam(query.product);
  const product = productId === null ? null : await loadProductRef(ctx, productId);
  const units = await loadQuantityUnits(ctx, false);
  const quUnit = idParam(query["qu-unit"]);
  return (
    <QuConversionEditPage
      key={String(id)}
      conversion={conversion}
      units={units}
      fixedFromQuId={quUnit}
      product={product}
    />
  );
}
