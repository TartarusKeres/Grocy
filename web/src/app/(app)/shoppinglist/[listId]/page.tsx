// Owner WP: P5-12
// Legacy route (reference/ui-routes.md):
//   GET /shoppinglist/{listId} -> StockController::ShoppingListEditForm (views/shoppinglistform.blade.php, public/viewjs/shoppinglistform.js)
import { notFound } from "next/navigation";

import { ShoppingListEditPage } from "@/features/shopping-list/components/shopping-list-form";
import { loadShoppingList, parseListArgument } from "@/features/shopping-list/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export default async function Page({ params }: PageProps<"/shoppinglist/[listId]">) {
  const ctx = await getPageRequestContext();
  const id = parseListArgument((await params).listId);
  if (id === null) notFound();
  const list = id === "new" ? null : await loadShoppingList(ctx, id);
  if (id !== "new" && !list) notFound();
  return <ShoppingListEditPage key={String(id)} list={list} />;
}
