# P2-19a · Grocycode parse & format

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | [P2-19b](P2-19b-grocycode-barcode-images-label-page.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P4-04](P4-04-product-picker-barcode-workflows.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P2-19 (ADR-011) |

## Goal

Isomorphic grocycode parsing and formatting, used by pickers and by the API by-barcode routes.

## Owns (exclusive write scope)

- `web/src/lib/grocycode/**`
- `web/src/server/services/grocycode/**`

## Read first

- `mp brief P2-19a` (includes PROTOCOL rules, dependency handoffs and notes)
- [P2-19](P2-19-grocycode-barcode-images.md) (parent, shared background)
- `mp php Grocycode` (legacy helper)

## Tasks

- [ ] Parser/formatter for `grcy:<type>:<id>[:<extra>...]` with types `p` (product, may carry a stock id), `c` (chore), `r` (recipe). Type `b` (battery) is dropped: parse it as "unsupported". _(not applicable: ADR-011)_
- [x] Server helper resolving a grocycode to product / stock entry for the stock API.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Unit tests cover every legacy grocycode form in the fixtures.

## Notes & pitfalls

## Handoff notes

**What exists**
- `web/src/lib/grocycode/index.ts` (isomorphic, port of helpers/Grocycode.php): `parseGrocycode(code)` → `{ ok: true, grocycode: { type, id, extra } } | { ok: false, error: "not-grocycode" | "unknown-type" | "unsupported-type", type? }`; `tryParseGrocycode`, `isGrocycode` (legacy Validate), `formatGrocycode(type, id, extra?)` (legacy __toString), `productGrocycode`, `stockEntryGrocycode({ product_id, stock_id })`, `choreGrocycode`, `recipeGrocycode`, `grocycodeIdForType(input, type)` (picker rule: only codes of the picker's type select), `GROCYCODE_TYPE` (`p`, `c`, `r`), `GROCYCODE_MAGIC`.
- `web/src/server/services/grocycode/index.ts`: `resolveStockGrocycode(barcode)` → `{ product_id: number, stock_entry_id: string | null } | null` (null = not a grocycode, look up product_barcodes); throws `ValidationError("Invalid Grocycode")` for c/r/b codes, `NotFoundError("Product does not exist")` for a non-numeric id. `productIdFromGrocycode(barcode)`.
- Tests: `lib/grocycode/index.test.ts` (all forms, quirks), `server/services/grocycode/index.test.ts` (resolver + every generated form over empty/demo/edge: product_barcodes_view grcy rows, stock entries, chores, recipes).

**Decision**: `p2-19a-grocycode-forms` (legacy quirks kept: missing id = '', `grcy:p:1:` targets stock_entry_id ''; battery = unsupported but still "Invalid Grocycode" in the stock resolver; non-numeric product id → "Product does not exist").

**Not in scope here**: PNG rendering and the 5 image routes stay with P2-19 (parent). The battery image route is dropped by ADR-011.

**Tips for dependants**
- P2-04 `getProductIdFromBarcode`: call `productIdFromGrocycode(barcode)` first; if null, do the `product_barcodes` lookup (`barcode = :1 COLLATE NOCASE`, ASCII case-insensitive, lowest id), else throw `No product with barcode ${barcode} found`.
- P3-05 by-barcode consume/open/transfer: `const gc = resolveStockGrocycode(barcode)`; if `gc?.stock_entry_id !== null && gc` set body `stock_entry_id = gc.stock_entry_id` (the stock_id).
- P4-04 pickers: `isGrocycode(input)` then `grocycodeIdForType(input, GROCYCODE_TYPE.PRODUCT)`; keep the scanned code as the barcode for stock-entry targeting.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-267a · Grocycode parser/formatter (lib) and stock grocycode resolver (server), fixture-wide unit tests
