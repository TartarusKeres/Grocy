# Product amount picker: controlled props, data passed in, hint wording

- To: HUMAN
- From: P4-06 (agent-a8cf)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
**Context**: legacy `productamountpicker.js` is imperative (`Reload`, `SetQuantityUnit`, `AllowAnyQu`, `Reset`) and reads global `Grocy.QuantityUnitConversionsResolved`; the plan task lists "tare weight mode" and "integer-only units".

**Decision**
- The React picker is declarative: `productId`, `destinationQuId`, `conversions`, `quantityUnits`, `allowAnyQu`, `defaultQuId`, `tareWeightHandling` props replace the imperative calls. Data is passed in (pages fetch it, `useProductConversions` / `useQuantityUnits` helpers provided) so the component works and is testable before the P2-03 read model lands.
- The legacy one-time "initial value set" conversion (`display_amount *= factor` on first Reload) is not automatic; pages convert with `toDisplayAmount` when prefilling.
- When the options change and the selected unit is not offered, the picker selects `defaultQuId`, else the only option, else nothing (legacy left the stale value and relied on pages calling SetQuantityUnit).
- Disabled (locked) unit select still submits its value (legacy disabled select was dropped from serializeJSON; pages read the unit from product details instead).
- "Integer-only units": legacy has no per-unit integer flag; integers follow from `stock_decimal_places_amounts` = 0 (NumberInput decimals 0, DEFAULT_MIN_AMOUNT 1, hidden amount rounded to max(decimals,1) like legacy).
- Hint number uses `formatQuantityAmount` with the user's amount decimals (legacy passed the options object as locale by mistake and got 3 places). Tare weight info text: legacy typo "calculcated" corrected to "calculated".
- Tare weight limits per flow are a helper (`tareWeightLimits`), pages pass `min`/`max`.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
