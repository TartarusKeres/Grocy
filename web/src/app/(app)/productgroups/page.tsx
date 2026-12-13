// Owner WP: P5-04
// Legacy route (reference/ui-routes.md):
//   GET /productgroups -> StockController::ProductGroupsList
import { SimpleEntityList } from "@/features/master-data/components/simple-entity-list";
import { loadSimpleEntityList } from "@/features/master-data/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ searchParams }: PageProps<"/productgroups">) {
  const ctx = await getPageRequestContext();
  const includeDisabled = (await searchParams).include_disabled !== undefined;
  const rows = await loadSimpleEntityList(ctx, "product_groups", includeDisabled);
  return <SimpleEntityList kind="product-group" rows={rows} includeDisabled={includeDisabled} />;
}
