# P8-02a · E2E journeys: base version

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P5-01](P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md), [P5-02](P5-02-pages-users-permissions-sessions-user-settings.md), [P5-04](P5-04-pages-locations-shopping-locations-product-group.md), [P5-05](P5-05-pages-products-list-product-barcode-form.md), [P5-06](P5-06-page-product-form.md), [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](P5-08-page-purchase.md), [P5-09](P5-09-page-consume.md), [P5-10](P5-10-pages-transfer-inventory.md), [P5-11](P5-11-pages-stock-journal-journal-summary-spendings-re.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md) |
| Unblocks | [GATE-BASE](GATE-BASE-human-go-no-go-base-version.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P8-02 (ADR-011) |

## Goal

End-to-end confidence for the base version before it goes live.

## Owns (exclusive write scope)

- `web/tests/e2e/journeys/base/**`
- `web/src/components/grocy/product-picker/flows.ts` (adopted from P4-04, P4-10: P8-02a journey found the picker strips flow=shoppinglistitemtostock, breaking purchase from the shopping list)
- `web/src/components/grocy/product-picker/flows.test.ts` (adopted from P4-04, P4-10: P8-02a journey found the picker strips flow=shoppinglistitemtostock, breaking purchase from the shopping list)
- `web/src/components/grocy/product-picker/product-picker.tsx` (adopted from P4-04, P4-10: keep non-picker flow params (P8-02a journey: shopping list to purchase))

## Read first

- `mp brief P8-02a` (includes PROTOCOL rules, dependency handoffs and notes)
- [P8-02](P8-02-cross-domain-e2e-journeys.md) (parent)

## Tasks

- [x] Journeys: create product with barcode → purchase by barcode → consume → below min stock → shopping list → purchase from list; transfer and inventory; undo a booking from the journal; user with restricted permissions cannot book.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] All journeys green in CI against a fresh MongoDB.

## Notes & pitfalls

## Handoff notes

**What exists**
- `web/tests/e2e/journeys/base/stock-journeys.spec.ts` (edge fixture, real login, serial, one DB state through all tests): (1) create product "E2E Kiwi" (min stock 2) + barcode on the product form → purchase by barcode → consume 2 → below-min chip on the stock overview → shopping list 2 "Add products that are below defined min. stock amount" → "Add this item to stock" → purchase page (shopping list flow) → back on the list, item gone; (2) transfer Fridge→Pantry + stock entries, inventory 2→5; (3) consume 1, undo it from the stock journal; (4) carol (SHOPPINGLIST, STOCK_PURCHASE, STOCK_CONSUME): no Transfer/Inventory nav links, transfer POST answers 403.
- Run: `mp e2e tests/e2e/journeys/base/stock-journeys.spec.ts` with a replica-set mongod; 4 passed twice locally.

**Fix outside Owns (adopted from P4-04)**
- Product picker stripped every `flow` param on mount, so `/purchase?flow=shoppinglistitemtostock` lost its flow: the list item was not deleted and no return to the list. `withoutFlowParams` now removes `flow` only for picker flows; the picker replaces the URL only when it changes. Test added in `flows.test.ts`. Decision `p8-02a-picker-keeps-foreign-flows`.

**Findings (no change)**
- Undoing a positive inventory correction (or a purchase) deletes every stock entry sharing its stock_id; after compaction that can be all of a product's stock. Legacy does the same (checked on the oracle).
- Booking forms apply product defaults asynchronously after the product card appears: wait for the default amount before typing, or values get overwritten.
- Running several spec files in one `mp e2e` call is flaky even with `--workers=1` on this base (seed E11000 in cache__quantity_unit_conversions_resolved, consume/barcode-scanner timeouts), also without this WP's change. `shopping-list.spec.ts` (demo fixture + useLogin) fails: demo user 1 is not "admin".

**Tips**: P8-02b can copy the spec structure (useFixture edge + useLogin, a nested describe with `useLogin(test, "carol")` for a second user).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-14 · agent-4908 · Base stock journeys e2e (4 journeys) + product picker keeps non-picker flow params
