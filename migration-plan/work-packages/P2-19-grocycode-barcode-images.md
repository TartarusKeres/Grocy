# P2-19 · Grocycode & barcode images

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M (about one session) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | [P2-20](P2-20-printing-label-printer-webhook-thermal-esc-pos-p.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P4-04](P4-04-product-picker-barcode-workflows.md), [P6-03](P6-03-demo-mode-demo-data-generator.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Grocycode parsing/generation (isomorphic) and 1D/2D barcode PNG rendering.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/grocycode/**`
- `web/src/lib/grocycode/**`
- `web/src/app/(app)/product/[productId]/grocycode/route.ts`
- `web/src/app/(app)/stockentry/[entryId]/grocycode/route.ts`
- `web/src/app/(app)/recipe/[recipeId]/grocycode/route.ts`
- `web/src/app/(app)/chore/[choreId]/grocycode/route.ts`
- `web/src/app/(app)/battery/[batteryId]/grocycode/route.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-19
- `helpers/Grocycode.php`
- `controllers/GrocycodeTrait.php`
- `docs/grocycode.md`

## Tasks

- [ ] Isomorphic parser/formatter `grcy:<type>:<id>[:<extra>...]` (types p, b, c, r; product codes may carry a stock id) used by pickers and the API by-barcode routes.
- [ ] PNG rendering with `bwip-js` (Code128 for `1D`, DataMatrix for `2D` per `GROCYCODE_TYPE`, `size` query param) for the 5 UI image routes.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /product/{productId}/grocycode` -> `(app)/product/[productId]/grocycode/route.ts`
- [ ] `GET /stockentry/{entryId}/grocycode` -> `(app)/stockentry/[entryId]/grocycode/route.ts`
- [ ] `GET /recipe/{recipeId}/grocycode` -> `(app)/recipe/[recipeId]/grocycode/route.ts`
- [ ] `GET /chore/{choreId}/grocycode` -> `(app)/chore/[choreId]/grocycode/route.ts`
- [ ] `GET /battery/{batteryId}/grocycode` -> `(app)/battery/[batteryId]/grocycode/route.ts`

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Decoding the rendered PNG yields the same payload as legacy.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
