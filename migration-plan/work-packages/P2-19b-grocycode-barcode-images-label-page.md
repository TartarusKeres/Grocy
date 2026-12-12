# P2-19b · Grocycode & barcode images, stock entry label page

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M |
| Model | sonnet |
| Effort | low |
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

## Read first

- `mp brief P2-19b` (includes PROTOCOL rules, dependency handoffs and notes)
- [P2-19](P2-19-grocycode-barcode-images.md) (parent)
- [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md) task text for the label page

## Tasks

- [ ] PNG rendering with `bwip-js` (Code128 for `1D`, DataMatrix for `2D` per `GROCYCODE_TYPE`, `size` query param) for the 4 image routes. The battery route is dropped.
- [ ] `/stockentry/{entryId}/label` page (browser print), with a Playwright smoke test.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Decoding a rendered PNG yields the grocycode payload.

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
