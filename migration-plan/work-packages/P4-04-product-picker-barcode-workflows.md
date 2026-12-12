# P4-04 · Product picker & barcode workflows

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | L |
| Model | sonnet |
| Effort | high |
| Release | base |
| Depends on | [P4-02](P4-02-form-kit-number-input.md), [P2-19a](P2-19a-grocycode-parse-format.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-04](P3-04-api-stock-reads-stock-entry.md) |
| Unblocks | [P4-10](P4-10-camera-barcode-scanner.md), [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](P5-08-page-purchase.md), [P5-09](P5-09-page-consume.md), [P5-10](P5-10-pages-transfer-inventory.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md), [P5-14](P5-14-pages-recipe-form-ingredient-form-recipe-setting.md), [P5-16](P5-16-pages-chores-overview-tracking-journal-list-form.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The most-used input in Grocy.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Base version: keyboard/USB-scanner input, grocycode handling, unknown barcode → create product / add barcode to existing product. **No camera button and no external-lookup flow**; P4-10 (release B4) adds both through a handover of this folder. Keep one clearly named extension point for each (for example a `barcodeSources` prop or registry).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/product-picker/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-04
- `public/viewjs/components/productpicker.js`
- `views/components/productpicker.blade.php`
- `public/viewjs/purchase.js (product picker interplay)`

## Tasks

- [ ] Combobox searching name/barcodes, keyboard and USB-scanner friendly (fast typing + Enter), camera scan button, grocycode handling (product and stock entry codes).
- [ ] Unknown barcode/name workflows: create product inline (dialog), external lookup (plugin) then create, add barcode to existing product, with return-to-origin behaviour (replaces legacy `?flow=...&returnto=...` iframe flows).
- [ ] Emits the selected product + optional stock entry; exposes product details loading state.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] E2E-like component tests for each workflow branch.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
