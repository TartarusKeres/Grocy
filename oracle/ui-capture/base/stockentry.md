# /stockentry/{entryId}

- Legacy: `StockController::StockEntryEditForm`
- Blade view: `views/stockentryform.blade.php`
- View JS: `public/viewjs/stockentryform.js`
- Owner: P5-07. ADR-011: the "Reprint stock entry label" checkbox and userfields are dropped. The page is only opened as a dialog (`?embedded`) from the stock entries page.
- Source: code (view, view JS, controller). Form fields and values for entry 1 checked on the runner.

## Layout
- Title "Edit stock entry". Fields: Amount (with the stock unit as unit label, min 0.0001, required; runner: "Amount Pack"), Purchased date (date picker, required "A purchased date is required"), Due date (date picker with a "Never overdue" checkbox, required "A due date is required"; warns "The given date is earlier than today, are you sure?"), Price (per stock quantity unit), Store, Location (required), Note, Opened (checkbox), button OK.
- Due date field only with due date tracking, Location only with location tracking, Price and Store only with price tracking. Without location tracking, `location_id` is sent as 1.

## Behaviour
- Save: `PUT stock/entry/{rowId}` with `amount`, `best_before_date`, `purchased_date`, `price` (formatted to the "price input" decimal places), `open`, `shopping_location_id`, `location_id`, `note`. This creates "Stock entry edited (old values)" and "(new values)" journal rows.
- On success it posts ShowSuccessMessage "Stock entry successfully updated" with an Undo link (`UndoStockBookingEntry`), a ProductChanged broadcast and CloseLastModal to the parent. Opened as a plain page, saving shows nothing.
- Enter in any input saves; the date inputs revalidate on change and key press. Changing the due date can tick the label reprint box (dropped).
