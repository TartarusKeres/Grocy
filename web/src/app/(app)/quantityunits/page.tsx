// Owner WP: P5-04
// Legacy route (reference/ui-routes.md):
//   GET /quantityunits -> StockController::QuantityUnitsList
import { QuantityUnitList } from "@/features/master-data/components/quantity-unit-list";
import { loadQuantityUnits } from "@/features/master-data/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ searchParams }: PageProps<"/quantityunits">) {
  const ctx = await getPageRequestContext();
  const includeDisabled = (await searchParams).include_disabled !== undefined;
  const rows = await loadQuantityUnits(ctx, includeDisabled);
  return <QuantityUnitList rows={rows} includeDisabled={includeDisabled} />;
}
