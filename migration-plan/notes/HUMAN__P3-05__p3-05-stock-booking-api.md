# Stock booking API: request handling and deviations

- To: HUMAN
- From: P3-05 (agent-8305)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Routes are thin adapters over `web/src/server/services/stock/bookings-api.ts` (bookingByIdRoute / bookingByBarcodeRoute), which ports the body handling of StockApiController's AddProduct, ConsumeProduct, TransferProduct, InventoryProduct and OpenProduct verbatim, then answers the transaction's stock_log rows (StockTransactions).

Kept legacy quirks: ConsumeProduct checks `transaction_type` but reads `transactiontype` (so a consume is always `consume` unless both keys are sent); 'An new amount is required'; `stock_entry_id` '' or '0' means default; grocycode extra data overrides the body's stock_entry_id for consume/open/transfer by barcode; invalid dates and non-numeric price/location ids are ignored; add's purchased_date defaults to today in the route.

Deviations (checked against the oracle):
1. A non-numeric amount/new_amount/location_id_from/to is the PHP TypeError (legacy 500 with a stack trace). We answer 400 with the same message minus the namespace and call site, e.g. `StockService::AddProduct(): Argument #2 ($amount) must be of type float, string given`.
2. A non-integer {productId} on the booking routes answers 400 'Product does not exist or is inactive' (legacy 500 TypeError), as decided in p3-04-stock-read-api.
3. By-barcode routes: legacy's outer try/catch turns the delegated action's PermissionMissingException into a 400. We check the operation's permission after resolving the barcode (same order) but answer 403 like every other route.
4. Unparseable bodies use P1-08's messages ('Bad Content-Type', 'Invalid JSON in request body') instead of 'Request body could not be parsed ...'.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
