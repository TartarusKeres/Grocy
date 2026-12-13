// Owner WP: P5-04
// Legacy route (reference/ui-routes.md):
//   GET /quantityunit/{quantityunitId} -> StockController::QuantityUnitEditForm (`new` = create mode)
import { notFound } from "next/navigation";

import { QuantityUnitEditPage } from "@/features/master-data/components/quantity-unit-form";
import {
  loadDefaultConversions,
  loadQuantityUnit,
  loadQuantityUnits,
  parseObjectId,
} from "@/features/master-data/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ params }: PageProps<"/quantityunit/[quantityunitId]">) {
  const ctx = await getPageRequestContext();
  const id = parseObjectId((await params).quantityunitId);
  if (id === null) notFound();
  const unit = id === "new" ? null : await loadQuantityUnit(ctx, id);
  if (id !== "new" && !unit) notFound();
  const allUnits = unit ? await loadQuantityUnits(ctx, true) : [];
  const conversions = unit ? await loadDefaultConversions(ctx, unit.id) : [];
  return (
    <QuantityUnitEditPage
      key={String(id)}
      unit={unit}
      conversions={conversions}
      allUnits={allUnits}
      activeUnits={allUnits.filter((u) => u.active === 1)}
    />
  );
}
