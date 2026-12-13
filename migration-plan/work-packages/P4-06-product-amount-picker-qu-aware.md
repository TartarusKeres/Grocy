# P4-06 · Product amount picker (QU aware)

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-02](P4-02-form-kit-number-input.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md) |
| Unblocks | [P5-05](P5-05-pages-products-list-product-barcode-form.md), [P5-06](P5-06-page-product-form.md), [P5-08](P5-08-page-purchase.md), [P5-09](P5-09-page-consume.md), [P5-10](P5-10-pages-transfer-inventory.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md), [P5-14](P5-14-pages-recipe-form-ingredient-form-recipe-setting.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Amount + quantity unit input that converts to the stock unit.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/product-amount-picker/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-06
- `public/viewjs/components/productamountpicker.js`
- `views/components/productamountpicker.blade.php`

## Tasks

- [x] QU dropdown from `quantity_unit_conversions_resolved`, conversion hint text ("This equals X Pieces"), tare weight mode, min amount rules, integer-only units.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (`web/src/components/grocy/product-amount-picker/`, import from `@/components/grocy/product-amount-picker`):
- `ProductAmountPicker<T>` (client, inside `<GrocyForm>`): amount `NumberField` (kind amount) + "Quantity unit" select + "This equals X Pieces" hint. Props: `productId`, `destinationQuId` (stock unit), `conversions` (rows of `quantity_unit_conversions_resolved`), `quantityUnits`, field names `displayAmountName`="display_amount", `quIdName`="qu_id", `amountName`="amount", `defaultQuId`, `allowAnyQu`, `label`="Amount", `required`=true, `allowZero`, `min`, `max`, `tareWeightHandling`, `contextHelp`, `children`, `disabled`, `onAmountKeyDown`.
- It writes the destination-unit amount into `amountName` (legacy hidden `#amount`) on every change, registers the "A quantity unit is required" validator, locks the unit select when there is one option or tare weight handling (value still submitted).
- Pure helpers (`conversions.ts`): `buildQuOptions`, `anyQuOptions`, `toDestinationAmount`, `toDisplayAmount`, `conversionHint`, `defaultMinAmount` (legacy DEFAULT_MIN_AMOUNT), `tareWeightLimits(flow, tare, stock, decimals)`, `TARE_WEIGHT_INFO`, `QU_REQUIRED_MESSAGE`.
- Data hooks: `useProductConversions(productId)` and `useQuantityUnits()` (TanStack Query over `/api/objects`).

**Deviations / decisions**: `p4-06-amount-picker` (declarative props instead of Reload/SetQuantityUnit/AllowAnyQu; no automatic initial-value conversion; auto-selects defaultQuId/only option; integer-only = decimals 0; hint formatted with user decimals; tare text typo fixed).

**Tips for dependants**
- Add `display_amount`, `qu_id`, `amount` to your form schema (all `number | null`); post `amount` (stock unit) and `qu_id` like legacy.
- Purchase: `defaultQuId={product.qu_id_purchase}`; with tare weight pass `tareWeightHandling` plus `min`/`max` from `tareWeightLimits("purchase"|"consume"|"inventory", ...)`.
- Prefilling an amount given in stock units: `setValue("display_amount", toDisplayAmount(amount, option.factor, decimals))`.
- Recipe ingredient / shopping list "any unit" checkbox: `allowAnyQu`.
- `useProductConversions` returns 501 until P2-03's read model is done; tests pass rows directly.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-a8cf · Product amount picker: QU options from resolved conversions, stock-unit conversion + hint, min/tare/any-unit modes, data hooks, 16 tests
