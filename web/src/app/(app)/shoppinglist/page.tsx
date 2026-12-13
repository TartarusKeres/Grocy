// Owner WP: P5-12
// Legacy route (reference/ui-routes.md):
//   GET /shoppinglist -> StockController::ShoppingList (views/shoppinglist.blade.php, public/viewjs/shoppinglist.js)
import type { Metadata } from "next";

import { ShoppingListPage } from "@/features/shopping-list/components/shopping-list-page";
import {
  loadItemFormData,
  loadShoppingListPage,
  parseSelectedListId,
} from "@/features/shopping-list/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Shopping list" };

export default async function Page({ searchParams }: PageProps<"/shoppinglist">) {
  const ctx = await getPageRequestContext();
  const listId = parseSelectedListId((await searchParams).list);
  const [data, itemForm] = await Promise.all([
    loadShoppingListPage(ctx, listId),
    loadItemFormData(ctx, "new"),
  ]);
  // `key`: a new list resets filters, dialogs and the notes editor.
  return <ShoppingListPage key={listId} data={data} itemForm={itemForm!} />;
}
