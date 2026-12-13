// Owner WP: P5-12
// Legacy route (reference/ui-routes.md):
//   GET /shoppinglistitem/{itemId} -> StockController::ShoppingListItemEditForm (views/shoppinglistitemform.blade.php, public/viewjs/shoppinglistitemform.js)
import { notFound } from "next/navigation";

import { ShoppingListItemEditPage } from "@/features/shopping-list/components/item-form";
import { loadItemFormData, parseListArgument } from "@/features/shopping-list/server/loaders";
import { getPageRequestContext } from "@/server/auth";

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function numberParam(value: string | string[] | undefined): number | null {
  const raw = first(value);
  if (raw === undefined || raw.trim() === "") return null;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : null;
}

export default async function Page({
  params,
  searchParams,
}: PageProps<"/shoppinglistitem/[itemId]">) {
  const ctx = await getPageRequestContext();
  const id = parseListArgument((await params).itemId);
  if (id === null) notFound();
  const data = await loadItemFormData(ctx, id);
  if (!data) notFound();
  const query = await searchParams;
  return (
    <ShoppingListItemEditPage
      key={String(id)}
      data={data}
      query={{
        list: numberParam(query.list),
        amount: numberParam(query.amount),
        updateExistingProduct: query.updateexistingproduct !== undefined,
      }}
    />
  );
}
