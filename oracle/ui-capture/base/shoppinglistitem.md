# /shoppinglistitem/{itemId}

- Legacy: `StockController::ShoppingListItemEditForm`
- Blade view: `views/shoppinglistitemform.blade.php`
- View JS: `public/viewjs/shoppinglistitemform.js`
- Owner: P5-12. ADR-011: userfields dropped. `/shoppinglistitem/new` is the create mode. Usually opened as a dialog (`?embedded&list=<id>`).
- Source: code (view, view JS, controller). Both modes and the `product`, `amount` prefill checked on the runner.

## Layout
- Title "Create shopping list item" / "Edit shopping list item". Fields: Shopping list (select), Product (picker with camera barcode scan button), Amount (`#display_amount`, number), Quantity unit (select, filled after a product is chosen), Note (textarea), Save.
- Either Product or Note is required (each makes the other optional). A note-only item has no product (runner: item 1, note "Some good snacks", amount 1).

## Query parameters
- `list=<id>` preselects the list; `amount=<n>` prefills the amount; `product=<id>` and `product-name=<name>` prefill the picker (runner: `?product=3&amount=2` shows "Gummy bears", amount 2).
- `barcode` with `flow=InplaceAddBarcodeToExistingProduct`: adds the barcode to the chosen product (`POST objects/product_barcodes`).
- `updateexistingproduct`: saves with `POST stock/shoppinglist/add-product` (adds to an existing line for the product) instead of creating a new item.
- `embedded`: after saving posts ShoppingListChanged (list id) and CloseLastModal to the parent; with `product` also ShowSuccessMessage `Added %1$s of %2$s to the shopping list "%3$s"`. Without it, save goes to `/shoppinglist?list=<id>`.

## Behaviour
- Save: `POST objects/shopping_list` (create), `PUT objects/shopping_list/{id}` (edit). The amount is entered in the chosen quantity unit and converted to the stock unit.
- Enter in an input saves (through the form keydown handler).
