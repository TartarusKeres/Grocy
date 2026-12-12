# /shoppinglist

- Legacy: `StockController::ShoppingList`
- Blade view: `views/shoppinglist.blade.php`
- View JS: `public/viewjs/shoppinglist.js`
- Owner: P5-12. ADR-011: userfields, thermal printer printing and the label printer are dropped.
- Screenshot: `screens/shoppinglist.png`.
- Source: code (view, view JS, controller). Layout, menus, row buttons, table options dialog, status messages, `?list=` and the product-card modal checked on the runner (`demo`, fixed clock). Dialogs that post data were read from the JS only.

## Layout
- Title "Shopping list"; with price tracking, "$15.82 total value" (sum of last price total of the shown list). Buttons: List actions menu, Add item, Clear list, Clear done items, Stock actions menu.
- List select (`#selected-shopping-list`, option text "name (item count)"; runner: one list, "Shopping list (5)") and List actions menu: New shopping list, Edit shopping list, Delete shopping list, Copy, Print. The select and menu need the multiple-lists feature.
- Status message "2 products are below defined min. stock amount": click sets the Status filter to "Below min. stock amount" (only with the stock feature).
- Filters: Search, Status select (All, Below min. stock amount, Only done items, Only undone items), Clear filter.
- Table `#shoppinglist-table`, grouped by product group by default (group rows such as "01 Sweets", "Ungrouped"). Columns: Product / Note, Amount ("5 Packs"), Product group (hidden, used for grouping), Hidden status (hidden search text: `belowminstockamount`, `xxDONExx`, `xxUNDONExx`), Last price (Unit), Last price (Total), Default store, Barcodes (the last four hidden by default, shown through the Table options dialog: Hide/view columns, Group by None / Product / Note / Product group / Default store, Reset, OK). Rows below min stock are blue (`table-info`); done rows are muted and struck through.
- Row buttons: Mark this item as done (toggle), Edit this item (dialog `/shoppinglistitem/{id}?embedded&list={list}`), Delete this item (no confirm), Add this item to stock (dialog `/purchase?embedded&flow=shoppinglistitemtostock&product=&amount=&listitemid=&quId=`; disabled for note-only items). The product name opens the product card modal.
- Notes: rich text editor (summernote) bound to the list description, buttons Save and Clear (Save is disabled until the text changes).
- Hidden "print shadow table" (`#shopping-list-print-shadow-table`) feeds the print dialog.

## Query parameters
- `list=<id>`: the list to show (default 1). Changing the select reloads with `?list=`. An unknown id shows an empty table.

## Behaviour
- Done toggle: `PUT objects/shopping_list/{id}` with `done`; the row restyles in place and the Status filter is re-applied.
- Delete item: `DELETE objects/shopping_list/{id}` without confirm; removes the row.
- Clear list: confirm `Are you sure you want to empty shopping list "%s"?` (or "…the shopping list?"), `POST stock/shoppinglist/clear` (`list_id`); Clear done items does the same with `done_only` and no confirm.
- Delete shopping list: confirm `Are you sure you want to delete shopping list "%s"?`, `DELETE objects/shopping_lists/{id}`, back to `/shoppinglist`.
- Copy: `POST stock/shoppinglist/copy`, then opens the new list.
- Stock actions: "Add all list items to stock" starts the stock-add workflow (a modal that steps through the items, opening the purchase dialog for each with "Adding shopping list item %1$s of %2$s" and a Skip button); "Add products that are below defined min. stock amount" (`POST stock/shoppinglist/add-missing-products`, reload); "Add overdue/expired products" (`add-overdue-products` then `add-expired-products`, reload).
- Print: a dialog with options (Show header, Group by product group, layout Table or List, Cancel, Print); Print calls `window.print()`. The Thermal printer button is dropped.
- Messages from dialogs: `ShoppingListChanged` (reload with that list), `ShowSuccessMessage`.
