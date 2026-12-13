// Owner WP: P5-04
// Legacy route (reference/ui-routes.md):
//   GET /location/{locationId} -> StockController::LocationEditForm (`new` = create mode)
import { notFound } from "next/navigation";

import { SimpleEntityEditPage } from "@/features/master-data/components/simple-entity-form";
import { loadSimpleEntity, parseObjectId } from "@/features/master-data/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ params }: PageProps<"/location/[locationId]">) {
  const ctx = await getPageRequestContext();
  const id = parseObjectId((await params).locationId);
  if (id === null) notFound();
  const row = id === "new" ? null : await loadSimpleEntity(ctx, "locations", id);
  if (id !== "new" && !row) notFound();
  return <SimpleEntityEditPage key={String(id)} kind="location" row={row} />;
}
