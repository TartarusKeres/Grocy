# FIX-010 · Stock journal pages crash on a product with an empty name

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX for P5-11 (`stock-journal/server/loaders.ts`), found in GATE-BASE testing (Docker build behind a reverse proxy) |

## Goal

`/stockjournal` and `/stockjournal/summary` must render when a product (or location) has an empty name. Today they answer 500 ("Minified React error #441"): the repository returns `''` as `null` (`emptyAsNull`), and `byNameNoCase` calls `.replace` on it.

## Owns (exclusive write scope)

- `web/src/features/stock-journal/server/loaders.ts`
- `web/src/features/stock-journal/server/loaders.int.test.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), P5-11 handoff notes
- `web/src/server/db/columns.ts` (`documentToRow`, `emptyAsNull`)

## Tasks

- [x] Map product and location names with `text()` (null → `''`) before sorting, so `NamedOption.name` is always a string; empty names sort first like SQLite `ORDER BY name COLLATE NOCASE`.
- [x] Integration test: an active product and a location with `name = ''` load the journal and the summary without error, listed first with an empty name.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] `/stockjournal` and `/stockjournal/summary` answer 200 with an empty-named product in a production build.

## Notes & pitfalls

- Legacy `products.name` is `TEXT NOT NULL`, which accepts `''`; the API (`POST /api/objects/products` with `"name": ""`) creates one.

## Handoff notes

**What changed**
- `loaders.ts`: product, location and product-group names go through `text()` (null → `''`) before `byNameNoCase`, so `NamedOption.name` is always a string. Cause: the repository reads `''` as `null` (`emptyAsNull`), legacy `name TEXT NOT NULL` accepts `''` (the API creates such a product), and the comparator called `.replace` on null: `/stockjournal` and `/stockjournal/summary` answered 500 (React #441 in production).
- `loaders.int.test.ts`: an empty-named product and location are listed first (SQLite `COLLATE NOCASE` order), journal and summary load.

**Checks**
- Production build (standalone) with an empty-named product: both pages 200; before: 500 with the same stack as the GATE-BASE report.

**Tips**
- Other loaders that sort repository rows by name with a `.replace`/`localeCompare` comparator should map names with a null-safe `text()` first.

## Work log

- 2026-12-15 · agent-3ee3 · Stock journal + summary no longer crash on empty product/location names (null-safe name sort); regression test
