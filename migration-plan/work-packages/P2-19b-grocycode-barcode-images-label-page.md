# P2-19b · Grocycode & barcode images, stock entry label page

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | B4 |
| Depends on | [P2-19a](P2-19a-grocycode-parse-format.md), [P4-11](P4-11-page-templates-ux-patterns.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P2-19 (ADR-011); also takes the stock entry label page from P5-07 |

## Goal

Barcode PNG rendering for grocycodes and the printable stock entry label page.

## Owns (exclusive write scope)

- `web/src/server/services/grocycode-images/**`
- `web/src/app/(app)/product/[productId]/grocycode/route.ts`
- `web/src/app/(app)/stockentry/[entryId]/grocycode/route.ts`
- `web/src/app/(app)/recipe/[recipeId]/grocycode/route.ts`
- `web/src/app/(app)/chore/[choreId]/grocycode/route.ts`
- `web/src/app/(app)/stockentry/[entryId]/label/page.tsx`
- `web/src/features/stock-entry-label/print-button.tsx` (adopted from nobody: client print button of the label page (P2-19b))
- `web/tests/e2e/stock-entry-label.spec.ts` (adopted from nobody: page smoke test (P2-19b))

## Read first

- `mp brief P2-19b` (includes PROTOCOL rules, dependency handoffs and notes)
- [P2-19](P2-19-grocycode-barcode-images.md) (parent)
- [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md) task text for the label page

## Tasks

- [ ] PNG rendering with `bwip-js` (Code128 for `1D`, DataMatrix for `2D` per `GROCYCODE_TYPE`, `size` query param) for the 4 image routes. The battery route is dropped. _(not applicable: ADR-011)_
- [x] `/stockentry/{entryId}/label` page (browser print), with a Playwright smoke test.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Decoding a rendered PNG yields the grocycode payload.

## Notes & pitfalls

## Handoff notes

**What exists**
- `web/src/server/services/grocycode-images/index.ts` (`@/server/services/grocycode-images`): `renderGrocycodePng(code, "1D"|"2D", size?)` → PNG Buffer; `serveGrocycodeImage(ctx, code, url)` → Response (port of GrocycodeTrait::ServeGrocycodeImage: `?size=`, `?download=` as `Grocycode.png` attachment, no-cache); `grocycodeImageType(setting)`, `parseSize`, `getStockEntryGrocycode(ctx, entryId)`, `getStockEntryLabel(ctx, entryId)`.
- Image routes (page auth, redirect to /login): `/product/{id}/grocycode`, `/stockentry/{id}/grocycode`, `/recipe/{id}/grocycode`, `/chore/{id}/grocycode`. Battery route stays dropped.
- `/stockentry/{entryId}/label` page: grocycode (size=100, CSS max-height 25px), product name, "DD: <due date>" with due date tracking; print CSS hides the app shell; "Print" button (`web/src/features/stock-entry-label/print-button.tsx`).
- Tests: `index.test.ts` (zxing decode of DataMatrix and Code128 for p/stock/r/c codes, legacy dimensions, headers), `index.int.test.ts` (edge stock entries), e2e `web/tests/e2e/stock-entry-label.spec.ts` (run with `GROCY_DISABLE_AUTH=1` until P5-01 login lands).

**Decision**: `p2-19b-grocycode-images` (legacy sizing checked on the runner; own greyscale PNG encoder; unknown stock entry 404, bad size 400 instead of legacy 500; Print button).

**Tips for dependants**
- Forms (P5-07 stock entries, P5-14 recipe, P5-16 chore, product form): image `${basePath}/<obj>/<id>/grocycode?size=60`, Download link `…/grocycode?download=true`.
- Stock entries "print label": open `/stockentry/{id}/label` in a new tab.
- Import bwip-js as `import bwipjs from "bwip-js/node"` and call `bwipjs.raw`: the bare `bwip-js` has no TS types under bundler resolution, and the ESM named `raw` export is the BWIPP "raw" symbology.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-55d4 · Grocycode PNG rendering (DataMatrix/Code128, legacy sizing) for product/stockentry/recipe/chore routes; printable stock entry label page with e2e smoke test
