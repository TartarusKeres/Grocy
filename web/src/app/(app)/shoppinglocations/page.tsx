// Owner WP: P5-04
// Legacy route (reference/ui-routes.md):
//   GET /shoppinglocations -> StockController::ShoppingLocationsList
import { SimpleEntityList } from "@/features/master-data/components/simple-entity-list";
import { loadSimpleEntityList } from "@/features/master-data/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ searchParams }: PageProps<"/shoppinglocations">) {
  const ctx = await getPageRequestContext();
  const includeDisabled = (await searchParams).include_disabled !== undefined;
  const rows = await loadSimpleEntityList(ctx, "shopping_locations", includeDisabled);
  return (
    <SimpleEntityList kind="shopping-location" rows={rows} includeDisabled={includeDisabled} />
  );
}
