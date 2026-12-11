# oracle/fixtures – legacy datasets and snapshots

Deterministic datasets produced by the **legacy PHP app** (P0-02), plus machine-readable snapshots of
every table and every view. Phase 1/2 tests use them as ground truth without running PHP:
`seedFixture(name)` loads `dump/`, `expectReadModelParity(view, fixture)` compares with `views/` (P1-12).
The legacy runner starts on them with `oracle/legacy-runner/reset.sh <name>` (P0-03, Phase 3, P0-04).

Everything here is generated. Do not edit fixture files by hand: change `_build/` and regenerate.

## Fixtures

| Name | What it is | Tables / rows | Views / rows | `storage/` |
|---|---|---|---|---|
| `empty` | Fresh install after all migrations: only the seed rows (user `admin`, location `Fridge`, units `Piece`/`Pack`, shopping list 1, permissions, meal plan section -1) | 37 / 299 | 45 / 142 | – |
| `demo` | Legacy demo data, as `DemoDataGeneratorService` creates it in `GROCY_MODE=dev`, locale `en` | 37 / 934 | 45 / 1537 | 12 files |
| `edge` | Hand-crafted through the legacy REST API to cover edge cases (list below) | 37 / 810 | 45 / 1205 | 5 files |

Row counts per table and view: `<name>/manifest.json`.

### Common to all fixtures

| | |
|---|---|
| Frozen instant | `2026-01-15 12:00:00` (a Thursday) – every row timestamp written by the build equals it |
| Timezone | `UTC` (PHP and SQLite `localtime`) |
| Views evaluated for | user id 1 (`admin`), i.e. `grocy_user_setting()` reads user 1's settings, defaults from `config-dist.php` |
| Settings | all from `config-dist.php` (mode `production`, auth on, all feature flags at their defaults); `demo` was generated in mode `dev`, which changes no stored data besides the demo rows |
| API key | `api_keys` row id 1, key `oracle-legacy-runner-api-key` for user 1, never expires (inserted by the runner). **Included** in every fixture, so the Next.js side gets the same key from `seedFixture` and the runner needs no extra row. `last_used` = the instant |
| Passwords | `admin` / `admin` in every fixture; `edge` users `alice`, `bob`, `carol` have password `test`; the `demo` users 2–4 have the literal `x` (no login possible), as legacy creates them |
| Sessions | none |

### `edge` coverage

Created by [`_build/edge.php`](_build/edge.php), which documents every step. Dates are relative to the instant.

- **Users & permissions:** 3 extra users (one with an empty first name, one with an empty last name), custom permission sets, user settings for user 1 (`stock_due_soon_days` = `7`, so views use a stored setting instead of the default `5`).
- **Master data:** freezer location, an inactive location, inactive shopping location, inactive product group, inactive quantity unit, units with `plural_forms`.
- **QU conversions:** default conversions incl. a chain (Kilogram → Gram → Tablespoon), product-specific conversions incl. a chain (Crate → Bottle → Milliliter for Beer), the factor-1 conversions and reverse conversions legacy triggers add on their own, and one conversion stored with `product_id = ''` (see "Legacy quirks").
- **Products:** parent with cumulated min. stock of its children (`Cheese`, below min. stock, no own stock), parent with own stock (`Pasta`), purchase/stock/consume/price units all different (`Flour`), tare weight handling (`Sugar jar`), move on open + default consume location (`Beer`), freezing/thawing (`Ground meat`), `should_not_be_frozen`, due type 2 (expiration) with expired stock (`Eggs`, `Yogurt`), `disable_open`, `hide_on_stock_overview`, `not_check_stock_fulfillment_for_recipes`, an inactive product, a product never stocked but below min. stock, barcodes with and without unit/amount/price, a product picture.
- **Stock:** due soon, overdue, expired, "never overdue" (`2999-12-31`), opened, frozen and thawed entries, price history over several purchases and shopping locations, spoiled consumption, inventory corrections, an edited stock entry (`stock_edited_entries`), an undone transaction and an undone single booking, a self-production booking, a stock entry with a userfield value, two identical stock rows (`stock_splits`), consumption by a recipe.
- **Userfields:** all 14 types on `products`, plus fields on `chores`, `batteries`, `locations`, `stock` (keyed by `stock_id`), `recipes`, `users` and a user entity; values incl. files and images; two user entities with user objects.
- **Shopping lists:** 3 lists; items with product in a non-stock unit, note-only items, a done item, items from "add missing products" and from a recipe.
- **Recipes:** nesting 3 levels deep (`Lasagne` → `Bolognese sauce` → `Tomato base`), servings scaling (base/desired/included servings), ingredient groups, `only_check_single_unit_in_stock`, `not_check_stock_fulfillment`, `round_up`, `price_factor`, `variable_amount`, `not_check_shoppinglist`, a recipe that produces a product, a recipe picture; meal plan entries of type recipe, product and note, in sections, done and not done (creates the internal `mealplan-day`/`mealplan-week` recipes).
- **Chores:** every period type (`manually`, `hourly`, `daily`, `weekly` with weekdays, `monthly` with day, `yearly` with start date, `adaptive`) and every assignment type (`no-assignment`, `who-least-did-first`, `random`, `in-alphabetical-order`); overdue, due today, rescheduled and reassigned, skipped and undone executions, rollover, track date only, product consumption on execution, an inactive chore.
- **Batteries:** overdue, due soon, OK, no charge interval, inactive; an undone charge cycle.
- **Tasks:** overdue, due today, due soon, due later, no due date, done, done and undone again; categories and assigned users.
- **Equipment:** with and without an instruction manual.

Not covered (empty in every fixture): `sessions`. Large datasets for performance tests are P8-03 (`oracle/fixtures-large/`).

## Files per fixture

```text
oracle/fixtures/<name>/
├── grocy.db             the legacy SQLite database (as the legacy app left it, see "Determinism")
├── storage/             uploaded files (productpictures/, recipepictures/, equipmentmanuals/, userfiles/, userpictures/), if any
├── manifest.json        fixture name, instant, timezone, user id, API key, PHP/SQLite versions, row counts
├── dump/<table>.json    every table (37: the 36 data tables plus `migrations`; `sqlite_sequence` is left out)
└── views/<view>.json    every view (45): SELECT * FROM <view> at the instant, for user id 1
```

### Snapshot format (`dump/*.json`, `views/*.json`)

```json
{
"name": "users",
"type": "table",
"columns": ["id","username","first_name","last_name","password","row_created_timestamp","picture_file_name"],
"empty_strings": {"first_name":[3],"last_name":[2],"picture_file_name":[1,2,3]},
"rows": [
{"id":1,"username":"admin","first_name":null, ...},
...
]
}
```

- `columns`: the column names in their SQL order (also for empty results). Read models must return exactly these (conventions: "`columns` must list the legacy column names in order").
- `rows`: one JSON object per line, keys in column order. **Values are what the legacy app gets from PDO** (`services/DatabaseService.php`): integers as JSON integers, REAL values as JSON numbers with a fraction (`1.0`, encoded with `JSON_PRESERVE_ZERO_FRACTION`, so int vs float stays visible), TEXT as strings (numeric-looking text stays a string, e.g. `user_settings.value` `"7"`), NULL as `null`, and **empty strings as `null`** (`PDO::NULL_EMPTY_STRING`).
- `empty_strings`: per column, the 0-based indexes into `rows` of the cells whose stored value is `''` (shown as `null` in `rows`). It makes the snapshot lossless, see "Legacy quirks". Columns without such cells are omitted; `{}` when there are none.
- Row order: tables by `rowid` (= `id` for all tables except `migrations`). Views in SQLite's natural order for `SELECT * FROM <view>` without `ORDER BY`. That order is what unsorted legacy API calls return, but it is **not** a contract for read models: compare views as multisets unless a consumer relies on the order.
- Encoding: UTF-8, unescaped slashes and Unicode, one trailing newline.

## Regenerating

```bash
oracle/fixtures/_build/build.sh               # all fixtures (about 15 s); or: build.sh edge
oracle/fixtures/_build/check.sh               # rebuild + byte-identical check + cross-check with the API (about 40 s)
oracle/fixtures/_build/check.sh --no-rebuild  # cross-check only
```

Requirements are those of the legacy runner (Docker, or PHP 8.5 + libfaketime locally, see
[`../legacy-runner/README.md`](../legacy-runner/README.md)); every PHP script runs in the runner's image
(`grocy-oracle-legacy:latest`, built on first use). The build uses port `8131` (`FIXTURES_PORT`) and the
git-ignored work dir `_build/.work/` (`FIXTURES_WORK_DIR`). It refuses non-default `ORACLE_NOW`,
`ORACLE_TZ` or `ORACLE_CLOCK`, and ignores `GROCY_*` variables of the calling shell.

What `build.sh` does per fixture:

1. Creates a data dir with a `config.php` that changes no setting but seeds PHP's Mt19937 generator ([`_build/config.php.tpl`](_build/config.php.tpl)).
2. Starts legacy Grocy on it with `oracle/legacy-runner/start.sh` (fake clock, migrations, API key). For `demo`: in `GROCY_MODE=dev`, with the demo pictures pre-copied into `storage/`, so the migration request generates the demo data without downloading anything.
3. For `edge`: runs [`_build/edge.php`](_build/edge.php) against the API.
4. Stops the runner, runs [`_build/postprocess.php`](_build/postprocess.php), copies `grocy.db` and `storage/` here.
5. Runs [`_build/export.php`](_build/export.php) under libfaketime: `dump/`, `views/`, `manifest.json`.

`check.sh` proves that a rebuild reproduces every committed file byte for byte, and that, for every entity
`GET /api/objects/{entity}` lists (34 tables and views), the snapshot equals the API response of the
runner started on the fixture (same rows, same order, same values; int/float compared numerically).

### Determinism

| Source of variation | How it is removed |
|---|---|
| Clock | Runner step clock (`@2026-01-15 12:00:00`, +1 µs per time call); `uniqid()` ids (`stock_id`, `transaction_id`) are reproducible for an identical request sequence. `edge.php` computes dates from the instant, never from the wall clock; the exporter runs under the same libfaketime spec. |
| `mt_rand()` / `array_rand()` | Seeded by the data dir's `config.php` (`mt_srand(20260115)`, `FIXTURES_RNG_SEED`) on every request: demo prices, demo chore executors, `random` chore assignment. |
| Password hashes | `password_hash()` salts randomly (migration 0027, `UsersService`). `postprocess.php` replaces each hash by a fixed, valid argon2id hash of the **same** password and fails on unknown passwords. This is the only change made to a database after the legacy app wrote it. |
| Demo pictures | Downloaded once by [`_build/fetch-demo-resources.sh`](_build/fetch-demo-resources.sh) from `releases.grocy.info` and committed **scaled down** (max. 480 px, about 330 KB instead of 6.5 MB) in `_build/demo-resources/`; the generator skips existing files. The file names are the legacy ones; contents are smaller images than upstream. |
| Settings | Only `config-dist.php` defaults; inherited `GROCY_*` variables are unset. |

## Legacy quirks the snapshots make visible

Found while building the fixtures. They matter for every port that must match these snapshots.

1. **The API stores `''` for `null`.** `BaseApiController::GetParsedAndFilteredRequestBody` passes every non-bool, non-array value through HTMLPurifier, which turns a JSON `null` into `''`. Reading back through PDO (`NULL_EMPTY_STRING`) shows `null` again, but the SQL views do not: `''` is not `NULL` for `IS NULL`, `IFNULL()` and joins. Example in `edge`: the conversion Cup → Tablespoon was posted with `product_id: null`, is stored with `product_id = ''`, and is therefore neither a default nor a product-specific conversion in `quantity_units_resolved`, `quantity_unit_conversions_resolved` and `product_qu_relations`. Even a seed row has it (`meal_plan_sections` id -1, `name`). `empty_strings` records every such cell, so seeding can reproduce it if the data model keeps the distinction.
2. **Creating a product adds conversions.** A trigger inserts factor-1 product-specific conversions for its purchase, consume and price units when none resolves, and inserting a conversion adds the reverse one. A later `POST` of the "real" conversion then fails with `QU conversion already exists`; `edge.php` updates the existing row instead.
3. **Stock is compacted after purchases and edits** (`StockService::CompactStockEntries`), so `stock_splits` is empty unless rows are split by other bookings (`edge` uses a transfer away and back).
4. **Consuming from an inactive location fails** with `Location does not exist`, although purchasing into it succeeded (seen while writing `edge.php`, which therefore keeps its stocked locations active).
5. **`yearly` chores take month and day from `start_date`**, not from the last execution (`chores_current`).

## Using the fixtures

- **Legacy runner:** `eval "$(oracle/legacy-runner/reset.sh edge 8112)"` starts PHP Grocy on a copy (`grocy.db` + `storage/`). Set nothing else: the fixtures need the default instant and timezone.
- **Contract scenarios (P0-03 harness, Phase 3):** `fixture: empty|demo|edge`. Every timestamp the build wrote (`row_created_timestamp`, `row_updated_timestamp`, `api_keys.last_used`, …) equals the fixture instant `2026-01-15 12:00:00`, which is also the harness default `now`. The harness masks `row_created_timestamp >= now`, so with the default `now` the fixture's own row timestamps are masked as well. To check them, give the scenario a later `now` (e.g. `2026-01-15 12:00:01`; a later **day** also moves "today", so due states and other date-relative results change). The API key row is already in every fixture.
- **Seeding MongoDB (P1-12):** load `dump/*.json` (`rows`, collections named like the tables), copy `storage/`, set the fake clock to `manifest.json` `now`. Decide what to do with `empty_strings` (see quirk 1); `migrations` is not a domain table.
- **Read model parity (P1-12, Phase 2):** compare with `views/<view>.json` for user id 1 at `now`; compare as multisets; numbers numerically (`1` = `1.0`). The `id` column of many views is a dummy (`-1`, `1`), keep it.
- **Questions about other states:** build them in a scenario (P0-03) instead of adding fixtures; a new fixture means a new step in `_build/` and a rebuild of all fixtures.
