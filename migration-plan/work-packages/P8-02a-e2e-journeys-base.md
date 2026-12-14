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

- [ ] Journeys: create product with barcode → purchase by barcode → consume → below min stock → shopping list → purchase from list; transfer and inventory; undo a booking from the journal; user with restricted permissions cannot book.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] All journeys green in CI against a fresh MongoDB.

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
