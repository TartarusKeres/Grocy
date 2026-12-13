# Transfer/inventory pages: embedded ignored, unit-aware transfer max, formatted amounts

- To: HUMAN
- From: P5-10 (agent-1b98)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- `embedded` (iframe dialogs) is ignored: pages always render full, like P4-07's plain links. `product`, `locationId`, `stockId`, `flow`/`barcode` work. `stockId` and a stock-entry grocycode preselect the entry and its location without `embedded` too.
- Transfer amount max: the From location's stock (or the chosen entry's amount) times the selected unit's factor. Legacy used the entry amount without the factor and, on a unit change, the product's total stock: both bugs.
- "There are no units available at this location" is shown as text under the amount (NumberField has one fixed validation message).
- Amounts in toasts and the inventory change preview use formatQuantityAmount (user decimals) instead of raw JS numbers.
- Inventory keeps legacy's hidden `price` 0 when price tracking is off; due date and location are required only when the new amount adds stock (legacy toggles `required`).
- ADR-011: no userfields, no stock entry label select.
- Added `notEqual` to ProductAmountPicker (adopted from P4-06) for the inventory "cannot equal current stock" rule.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
