# P2-17 · External barcode lookup plugins

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | B4 |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md) |
| Unblocks | [P3-06](P3-06-api-printing-external-barcode-lookup.md), [P7-04b](P7-04b-documentation-admin-developer.md) |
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

- [x] TypeScript plugin interface equivalent to `BaseBarcodeLookupPlugin` (same output validation, same `__qu_factor_purchase_to_stock`, `__barcode`, `__image_url` handling).
- [x] Built-ins: OpenFoodFacts (HTTP via fetch, user agent generic, image download into product pictures), Demo.
- [x] User plugins: load ES modules from `data/plugins/*.mjs` (document the security implications); keep accepting `STOCK_BARCODE_LOOKUP_PLUGIN` names.
- [x] `externalBarcodeLookup(barcode, addFoundProduct)` creating product + barcode via the repository.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] OpenFoodFacts plugin tested against recorded HTTP fixtures (no live network in CI).

## Notes & pitfalls

- Legacy PHP user plugins cannot be loaded; document a migration guide in your handoff notes for P7-04.

## Handoff notes

**What exists**
- `web/src/server/plugins/barcode-lookup/` (barrel `@/server/plugins/barcode-lookup`): `BarcodeLookupPlugin` `{ name, lookup(barcode, ctx) }` with `BarcodeLookupContext` `{ locations, quantityUnits, userSettings, fetch }` (types.ts); `lookupWithPlugin(plugin, barcode, ctx)` = port of `BaseBarcodeLookupPlugin::Lookup` (same validation and messages, `null` passthrough); `BarcodeLookupError` (GrocyError); built-ins `openFoodFactsBarcodeLookupPlugin` ("Open Food Facts", v2 API, legacy User-Agent, `product_name_en`) and `demoBarcodeLookupPlugin` ("Demo"); `loadBarcodeLookupPlugin(ctx)` = port of `LoadExternalBarcodeLookupPlugin`; PHP helpers `phpLooseEquals`, `isPhpNumeric`, `isPhpEmpty`.
- User plugins: `<GROCY_DATAPATH>/plugins/<name>.mjs` (default export or `plugin`), preferred over built-ins, `STOCK_BARCODE_LOOKUP_PLUGIN` keeps legacy names. README.md next to the code: authoring, security, PHP to JS migration guide.
- `web/src/server/services/barcode-lookup/` (barrel `@/server/services/barcode-lookup`): `externalBarcodeLookup(ctx, barcode, addFoundProduct, { fetch? })` → validated output or `null`; with add: name check, picture download (`downloadProductPicture`), product + barcode + conversion in one transaction, output gets `id`. `getExternalBarcodeLookupPluginName(ctx)`.
- Tests: `plugins.test.ts` (validation, Demo, OFF against recorded HTTP in `__fixtures__/off-*.json`, loader incl. .mjs), `external-lookup.int.test.ts` (edge fixture, trigger parity of the created rows, pictures from data URI and recorded HTTP). `testing.ts`: `recordedExchange(name)`, `replayFetch(exchanges)` (fails any unrecorded request).

**Decisions**: `p2-17-atomic-product-creation`, `p2-17-picture-file-name`, `p2-17-user-plugins-esm`.

**Deviations**: atomic creation (legacy left product + barcode behind when the conversion insert failed); picture skipped when `IsValidFileName` rejects `<barcode>.<ext>`; English name field only; no demo/prerelease storage suffix.

**Tips for dependants**
- P3-06 (route): `add` is true only for `?add=true` or `add=1`; call `externalBarcodeLookup(ctx, barcode, add)` and answer 400 `{error_message}` for any `GrocyError` (BarcodeLookupError, ConstraintError from hooks). Permission MASTER_DATA_EDIT. Return `null` output as JSON `null`.
- Stock pages (legacy `StockController::__construct`): `getExternalBarcodeLookupPluginName(ctx)` and use `''` on error.
- P2-18 may swap the local `<dataPath>/storage/productpictures` write in `services/barcode-lookup/picture.ts` for its files service.
- P7-04 (docs/deploy): mount `data/plugins/`; legacy PHP plugins must be ported to `.mjs` (see README.md migration table).
- Tests that need HTTP: inject `fetch` via options; never let the global fetch run.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-b520 · Barcode lookup plugin interface, OpenFoodFacts and Demo built-ins, .mjs user plugins, externalBarcodeLookup service with recorded-HTTP tests
