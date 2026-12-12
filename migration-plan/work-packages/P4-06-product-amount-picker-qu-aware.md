# P4-06 · Product amount picker (QU aware)

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M |
| Model | sonnet |
| Effort | medium |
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

- [ ] QU dropdown from `quantity_unit_conversions_resolved`, conversion hint text ("This equals X Pieces"), tare weight mode, min amount rules, integer-only units.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
