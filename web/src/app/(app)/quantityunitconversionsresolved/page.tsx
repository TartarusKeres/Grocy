// Owner WP: P5-04
// Legacy route (reference/ui-routes.md):
//   GET /quantityunitconversionsresolved -> StockController::QuantityUnitConversionsResolved
import { notFound } from "next/navigation";

import { QuConversionsResolved } from "@/features/master-data/components/qu-conversions-resolved";
import {
  loadProductRef,
  loadQuantityUnits,
  loadResolvedConversions,
  parseObjectId,
} from "@/features/master-data/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({
  searchParams,
}: PageProps<"/quantityunitconversionsresolved">) {
  const ctx = await getPageRequestContext();
  const raw = (await searchParams).product;
  let product = null;
  if (typeof raw === "string") {
    const id = parseObjectId(raw);
    product = typeof id === "number" ? await loadProductRef(ctx, id) : null;
    if (!product) notFound();
  }
  const [units, rows] = await Promise.all([
    loadQuantityUnits(ctx, false),
    loadResolvedConversions(ctx, product ? product.id : null),
  ]);
  return <QuConversionsResolved product={product} units={units} rows={rows} />;
}
