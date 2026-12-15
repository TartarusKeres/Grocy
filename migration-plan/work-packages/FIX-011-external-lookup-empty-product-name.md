# FIX-011 · External barcode lookup creates products without a name

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX for P2-17 (`services/barcode-lookup/external-lookup.ts`), root cause of the FIX-010 crash found in GATE-BASE testing |

## Goal

The product picker's "External barcode lookup" (`GET stock/barcodes/external-lookup/{barcode}?add=true`) must not create a product with an empty name. Open Food Facts often answers `product_name: ""`; legacy (and the port) then insert a product named `''` (NOT NULL accepts it), which the user did not knowingly create.

## Owns (exclusive write scope)

- `web/src/server/services/barcode-lookup/external-lookup.ts`
- `web/src/server/services/barcode-lookup/external-lookup.int.test.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), P2-17 handoff notes
- `plugins/OpenFoodFactsBarcodeLookupPlugin.php`, `services/StockService.php` (`ExternalBarcodeLookup`)

## Tasks

- [x] With `add`, a plugin result whose name is null, missing or blank counts as "nothing found": return `null`, create nothing (the picker then offers the normal "add as new product" flow). Without `add`, the output is unchanged.
- [x] Record the deviation from legacy with `mp decide`.
- [x] Integration test: a plugin answering `name: ""` (and `"  "`, null) with `add` creates no product or barcode and returns null.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Notes & pitfalls

## Handoff notes

**What changed**
- `externalBarcodeLookup(ctx, barcode, true)`: a plugin result whose `name` is null, missing or blank returns `null` and creates nothing (no product, barcode, conversion or picture). Without `add` the output is unchanged. Decision `fix-011-nameless-lookup` (deviation from legacy).
- Cause found in GATE-BASE: Open Food Facts answered `product_name: ""`, the picker's "External barcode lookup" created product `''`, which crashed the stock journal (FIX-010).
- Test: plugins answering `""`, `"  "` and null with `add` leave products/barcodes untouched and return null.

**Tips**
- Existing nameless products (from before this fix) still exist in a database: rename them on the product page.

## Work log

- 2026-12-15 · agent-3ee3 · External barcode lookup no longer creates nameless products (empty/null plugin name = nothing found); decision fix-011-nameless-lookup
