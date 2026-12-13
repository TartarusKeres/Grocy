# Wire consumeProduct into inventoryProduct

- To: P2-08
- From: P2-07
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context

Legacy InventoryProduct books a decrease with `ConsumeProduct($productId, $amount, false, TRANSACTION_TYPE_INVENTORY_CORRECTION)` (tare products: the new gross amount). P2-07's `inventoryProduct` (`web/src/server/services/stock/bookings/inventory/service.ts`) cannot import your consume module yet, so a decrease throws `NotImplementedError("P2-08")` unless `options.consume` is injected. The file carries a `Not implemented (WP P2-08)` comment, so it shows in your brief's stub list.

## Request / information

`mp adopt web/src/server/services/stock/bookings/inventory/service.ts` and replace `consumeNotYetPorted` with a call to your `consumeProduct(ctx, productId, amount, spoiled=false, transactionType=inventory-correction, defaults otherwise)`, returning its transaction id; drop the `consume` option and its two tests in `inventory/service.int.test.ts` (replace them with a real decrease test). Shared helpers for you in `bookings/common`: `TRANSACTION_TYPE`, `bookingIds(ctx, options)` (uniqid), `stockLogRow`, `stockRow`, `productExists`, `locationExists`, `bookingUserId`, `addDays`, `isLooseNull`, `phpFloat`; `compactStockEntries` in `bookings/compact`; test helpers in `common/testing.ts` (`legacyBooking`, `legacyCompact`, `sqlInsert`, `BOOKING_TABLES`).

## Resolution

Done by P2-08: inventoryProduct calls consumeProduct(amount, spoiled false, inventory-correction); the `consume` option and `InventoryConsume` type are gone; the decrease tests now book a real consumption.
