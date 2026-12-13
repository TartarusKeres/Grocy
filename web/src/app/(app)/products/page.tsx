// Owner WP: P5-05
// Legacy route (reference/ui-routes.md):
//   GET /products -> StockController::ProductsList (views/products.blade.php, public/viewjs/products.js)
//   (query `include_disabled`, `filter`, `product-group`)
import { ProductsList } from "@/features/products/components/products-list";
import { parseProductsListQuery } from "@/features/products/query";
import { loadProductsList } from "@/features/products/server/load";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ searchParams }: PageProps<"/products">) {
  const ctx = await getPageRequestContext();
  const query = parseProductsListQuery(await searchParams);
  const data = await loadProductsList(ctx, query);
  return <ProductsList key={JSON.stringify(query)} data={data} query={query} />;
}
