# P4-07 · Product card

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-09](P4-09-charts-rich-text.md), [P3-04](P3-04-api-stock-reads-stock-entry.md) |
| Unblocks | [P2-18](P2-18-files-image-processing.md), [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](P5-08-page-purchase.md), [P5-09](P5-09-page-consume.md), [P5-10](P5-10-pages-transfer-inventory.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The product side card shown on stock booking pages and the stock overview.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No picture in the base version; P2-18 (release B1) adds it through a handover of this folder.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/cards/product-card/**`
- `web/src/lib/format/date.ts` (adopted from P1-10: export humanizeDuration (moment duration.humanize) for the product card's average shelf life)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-07
- `public/viewjs/components/productcard.js`
- `views/components/productcard.blade.php`

## Tasks

- [x] Stock amount (incl. opened, aggregated sub-products), location, last/average price, last purchased/used, average shelf life, spoil rate, price history chart (per shopping location), picture, links to edit/journal.

## Out of scope

- Chore/battery/calendar cards (P4-12)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (`web/src/components/grocy/cards/product-card/`, import from `@/components/grocy/cards/product-card`, all client):
- `ProductCard({ productId, formatOptions, now?, className? })`: legacy productcard. Header "Product overview" with links Stock entries, Stock journal, Add to shopping list (SHOPPINGLIST flag), Edit product (`/product/<id>?returnto=<pathname>`). Body: name, collapsible rich-text description (Show more/less), stock amount + unit (plural), "N opened", aggregated sub-product amount (sigma icon, `is_aggregated_amount`), own amount hidden with `no_own_stock`, stock value, default location, last purchased/used (date + timeago, Never when null), last/average price per price unit with per-stock-unit tooltip, average shelf life (Unknown/Unlimited/humanize), spoil rate %, price history `LineChart` (one series per store, "Unknown store", trendline, "No price history available"). Feature flags STOCK_PRICE_TRACKING / STOCK_LOCATION_TRACKING / STOCK_BEST_BEFORE_DATE_TRACKING / SHOPPINGLIST hide rows like legacy (outside a ShellProvider all count as on). `productId={null}` renders nothing.
- `ProductCardDialog({ open, onOpenChange, ...cardProps })`: legacy `productcard-modal` with a Close button (stock overview's `.productcard-trigger`).
- Hooks: `useProductDetails(id)`, `useProductPriceHistory(id)`; keys `productDetailsQueryKey(id)` = `queryKeys.stock("products", id)` and `productPriceHistoryQueryKey(id)`.
- Pure `view-model.ts`: `buildProductCardView(details, opts, now)`, `buildPriceHistorySeries(points, details)`, `averageShelfLifeText`, `spoilRateText`, types `ProductDetails`, `PriceHistoryPoint`.
- Adopted `web/src/lib/format/date.ts`: new `humanizeDuration(ms)` (moment `duration.humanize`).

**Decision**: `p4-07-product-card-links` (plain links instead of `?embedded` iframe dialogs; formatOptions prop; skeleton while loading; no picture per ADR-011).

**Tips for dependants**
- Booking pages (P5-08/09/10): `<BookingPage sideCard={<ProductCard productId={id} formatOptions={opts} />} sideCardTitle="Product overview">`; pass `getFormatOptions(ctx)` from the server page. After a booking, `queryClient.invalidateQueries({ queryKey: queryKeys.stock("products", id) })` refreshes details and price history (prefix match).
- Stock overview (P5-07): keep one `ProductCardDialog` and set `productId` + `open` on row click.
- P2-18 (pictures): add the picture between the spoil rate and the price history in `product-card.tsx` (`product.picture_file_name`).
- Tests: mock `react-chartjs-2` and `@/client/api` (`api.GET`), wrap in `QueryClientProvider` + `TooltipProvider` (see `product-card.test.tsx`).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-89a4 · Product card component (details, aggregated amounts, prices, price history chart, dialog variant) with view-model and component tests
- 2026-12-13 · agent-89a4 · Product card component (details, aggregated amounts, prices, price history chart, dialog variant) with view-model and component tests
- 2026-12-13 · agent-89a4 · Product card component (details, aggregated amounts, prices, price history chart, dialog variant) with view-model and component tests
