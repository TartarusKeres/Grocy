// Owner WP: P5-04
// Legacy route (reference/ui-routes.md):
//   GET /productgroup/{productGroupId} -> StockController::ProductGroupEditForm (`new` = create mode)
import { notFound } from "next/navigation";

import { SimpleEntityEditPage } from "@/features/master-data/components/simple-entity-form";
import { loadSimpleEntity, parseObjectId } from "@/features/master-data/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ params }: PageProps<"/productgroup/[productGroupId]">) {
  const ctx = await getPageRequestContext();
  const id = parseObjectId((await params).productGroupId);
  if (id === null) notFound();
  const row = id === "new" ? null : await loadSimpleEntity(ctx, "product_groups", id);
  if (id !== "new" && !row) notFound();
  return <SimpleEntityEditPage key={String(id)} kind="product-group" row={row} />;
}
