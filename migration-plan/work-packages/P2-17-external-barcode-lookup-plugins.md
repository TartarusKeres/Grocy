# P2-17 · External barcode lookup plugins

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M (about one session) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| Unblocks | [P3-06](P3-06-api-printing-external-barcode-lookup.md), [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P6-03](P6-03-demo-mode-demo-data-generator.md), [P7-04](P7-04-documentation-admin-developer.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Pluggable barcode lookup with the built-in OpenFoodFacts and Demo plugins.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/barcode-lookup/**`
- `web/src/server/plugins/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-17
- `helpers/BaseBarcodeLookupPlugin.php`
- `plugins/*.php`
- `services/StockService.php (ExternalBarcodeLookup)`
- `docs/ (plugin notes)`

## Tasks

- [ ] TypeScript plugin interface equivalent to `BaseBarcodeLookupPlugin` (same output validation, same `__qu_factor_purchase_to_stock`, `__barcode`, `__image_url` handling).
- [ ] Built-ins: OpenFoodFacts (HTTP via fetch, user agent generic, image download into product pictures), Demo.
- [ ] User plugins: load ES modules from `data/plugins/*.mjs` (document the security implications); keep accepting `STOCK_BARCODE_LOOKUP_PLUGIN` names.
- [ ] `externalBarcodeLookup(barcode, addFoundProduct)` creating product + barcode via the repository.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] OpenFoodFacts plugin tested against recorded HTTP fixtures (no live network in CI).

## Notes & pitfalls

- Legacy PHP user plugins cannot be loaded; document a migration guide in your handoff notes for P7-04.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
