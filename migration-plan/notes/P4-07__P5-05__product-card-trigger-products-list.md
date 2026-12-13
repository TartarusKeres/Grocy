# product card trigger products list

- To: P4-07
- From: P5-05
- Date: 2026-12-13
- Status: open
- Urgency: fyi

## Context

Legacy `/products` opens the product card when the product name cell (`productcard-trigger`) is clicked. P4-07 was in progress when P5-05 built the list.

## Request / information

`ProductNameCell` in `web/src/features/products/components/products-list.tsx` is the extension point (renders the name and a picture icon). Once the card component exists, make the name open the card for `row.id` there (adopt the file; P5-05 is done).

## Resolution
