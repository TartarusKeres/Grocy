// Owner WP: P5-12
// Legacy route (reference/ui-routes.md):
//   GET /shoppinglistsettings -> StockController::ShoppingListSettings (views/shoppinglistsettings.blade.php, public/viewjs/shoppinglistsettings.js)
import type { Metadata } from "next";

import { ShoppingListSettingsForm } from "@/features/shopping-list/components/settings-form";
import { loadShoppingLists } from "@/features/shopping-list/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Shopping list settings" };

export default async function Page() {
  const ctx = await getPageRequestContext();
  const lists = (await loadShoppingLists(ctx)).map(({ id, name }) => ({ id, name }));
  return <ShoppingListSettingsForm lists={lists} />;
}
