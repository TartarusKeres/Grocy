# P3-05 adopted 5 file(s)

- To: HUMAN
- From: P3-05 (agent-8305)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Adopted: web/src/app/api/stock/products/by-barcode/[barcode]/bookings.int.test.ts (from nobody); web/src/app/api/stock/products/[productId]/{add,consume,copy,inventory,open,transfer}/route.int.test.ts (from P3-04; the glob was narrowed to these six files); web/src/app/api/stock/products/[productId]/merge/[productIdToRemove]/route.int.test.ts (from P3-04); web/src/app/api/stock/bookings/[bookingId]/undo/route.int.test.ts (from P3-04); web/src/app/api/stock/transactions/[transactionId]/undo/route.int.test.ts (from P3-04).
Reason: tests next to owned routes

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
