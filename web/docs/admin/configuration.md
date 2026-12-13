<!-- Owner WP: P7-04b -->

# Configuration reference

Grocy keeps the setting names of legacy `config.php`. Each setting can come from four places;
the first one that has it wins:

1. `<data>/settingoverrides/<NAME>.txt`: one file per setting, the file content is the value
2. the environment variable `GROCY_<NAME>`
3. `<data>/config.json`: one JSON object, for example `{"CURRENCY": "EUR", "ENERGY_UNIT": "kJ"}`
4. the default listed below

`<data>` is the data directory (see [below](#data-directory)). Settings are read once, when the
server starts: restart it after a change (`docker compose up -d` with Docker).

**Values.** In override files and environment variables `true`/`false` (any case) are switches,
integer text becomes a number for numeric settings, and list settings take `ADMIN,STOCK` or a JSON
array `["ADMIN","STOCK"]`. Trailing line breaks in override files are ignored. In `config.json` use
JSON types.

**Errors.** An invalid value stops Grocy: every page shows the error and the log names the setting.
Unknown keys in `config.json` are logged as a warning and ignored.

## Settings

The list is `DEFAULT_SETTINGS` in `src/server/config/defaults.ts`.

**General**

| Setting                       | Default                            | Meaning                                                                                                          |
| ----------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `MODE`                        | `production`                       | `production`. `dev` and `prerelease` skip authentication (everyone is the first user); use them only for testing |
| `DEFAULT_LOCALE`              | `en`                               | Must stay `en`: this version is English only                                                                     |
| `CURRENCY`                    | `USD`                              | Three-letter ISO 4217 code for prices                                                                            |
| `ENERGY_UNIT`                 | `kcal`                             | Unit label for product energy                                                                                    |
| `ENTRY_PAGE`                  | `stock`                            | Start page: `stock`, `shoppinglist`, `recipes`, `chores` or `mealplan`                                           |
| `CALENDAR_FIRST_DAY_OF_WEEK`  | empty                              | First day in date pickers, `0` (Sunday) to `6`; empty = locale default                                           |
| `CALENDAR_SHOW_WEEK_OF_YEAR`  | `true`                             | Show week numbers in date pickers                                                                                |
| `MEAL_PLAN_FIRST_DAY_OF_WEEK` | empty                              | First day of the meal plan week, `-1` (today) or `0` to `6`; empty = locale default                              |
| `STOCK_BARCODE_LOOKUP_PLUGIN` | `OpenFoodFactsBarcodeLookupPlugin` | Lookup used for unknown barcodes: see [Barcode lookup plugins](barcode-lookup-plugins.md)                        |

**Authentication** (details: [Authentication](authentication.md))

| Setting                      | Default       | Meaning                                                                                |
| ---------------------------- | ------------- | -------------------------------------------------------------------------------------- |
| `DISABLE_AUTH`               | `false`       | `true` = no login, everyone acts as the first user                                     |
| `AUTH_CLASS`                 | `default`     | `default` (login form) or `reverse-proxy`. The legacy PHP class names are accepted too |
| `REVERSE_PROXY_AUTH_HEADER`  | `REMOTE_USER` | Request header (or environment variable) holding the username                          |
| `REVERSE_PROXY_AUTH_USE_ENV` | `false`       | Read the username from the server's environment instead of a request header            |
| `DEFAULT_PERMISSIONS`        | `ADMIN`       | Permissions given to users that reverse-proxy authentication creates (a list)          |

**Features.** Each switch turns a part of the app on or off (`true` = on).

| Setting                                                | Default | Feature                                       |
| ------------------------------------------------------ | ------- | --------------------------------------------- |
| `FEATURE_FLAG_STOCK`                                   | `true`  | Stock: products, purchase, consume, inventory |
| `FEATURE_FLAG_STOCK_PRICE_TRACKING`                    | `true`  | Prices                                        |
| `FEATURE_FLAG_STOCK_LOCATION_TRACKING`                 | `true`  | Locations                                     |
| `FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_TRACKING`         | `true`  | Due dates                                     |
| `FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD` | `true`  | Number pad on due date fields                 |
| `FEATURE_FLAG_STOCK_PRODUCT_OPENED_TRACKING`           | `true`  | Opened products                               |
| `FEATURE_FLAG_STOCK_PRODUCT_FREEZING`                  | `true`  | Freezing and thawing                          |
| `FEATURE_FLAG_SHOPPINGLIST`                            | `true`  | Shopping list                                 |
| `FEATURE_FLAG_SHOPPINGLIST_MULTIPLE_LISTS`             | `true`  | More than one shopping list                   |
| `FEATURE_FLAG_RECIPES`                                 | `true`  | Recipes                                       |
| `FEATURE_FLAG_RECIPES_MEALPLAN`                        | `true`  | Meal plan                                     |
| `FEATURE_FLAG_CHORES`                                  | `true`  | Chores                                        |
| `FEATURE_FLAG_CHORES_ASSIGNMENTS`                      | `true`  | Assigning chores to users                     |
| `FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING` | `false` | `true` hides camera barcode scanning          |
| `FEATURE_FLAG_AUTO_TORCH_ON_WITH_CAMERA`               | `true`  | Switch the torch on when scanning             |

**Legacy settings that do nothing here.** A `config.php` from legacy Grocy may hold settings for
parts that this version does not include. They are accepted and ignored, so an old
`settingoverrides/` directory does no harm; switching such a feature flag on logs a warning and the
feature stays off. `DISABLE_URL_REWRITING` logs a warning. `BASE_PATH` and `BASE_URL` are replaced by
the build-time variable `GROCY_BASE_PATH` below. Legacy `DefaultUserSetting()` lines cannot be
set in a file: each user changes their own settings on the settings pages.

## Environment-only variables

These are not legacy settings: only the environment sets them.

| Variable            | Default                                                                         | Meaning                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `GROCY_MONGODB_URI` | `mongodb://127.0.0.1:27017/grocy?replicaSet=rs0` (Compose: the bundled `mongo`) | MongoDB connection string. Must be a replica set: Grocy needs transactions. `config.json` key `MONGODB_URI` works too |
| `GROCY_DATAPATH`    | `/data` in Docker, `../data` otherwise                                          | Data directory                                                                                                        |
| `GROCY_BASE_PATH`   | empty                                                                           | Sub-path such as `/grocy`. **Build time**: Next.js puts it into the browser code, so rebuild after a change           |
| `GROCY_LOG_LEVEL`   | `info` (`debug` in mode `dev`)                                                  | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent`. Logs are JSON lines on stdout                         |
| `GROCY_LOG_QUERIES` | `false`                                                                         | `true` logs every database query at level `debug`                                                                     |
| `PORT` / `HOSTNAME` | `8080` / `0.0.0.0` in Docker                                                    | Where the server listens                                                                                              |
| `TZ`                | `UTC` in Docker                                                                 | Time zone. Due dates and "today" are local dates, so set it to your own zone                                          |

Development and test only: `GROCY_FAKE_NOW` (freezes the clock), `GROCY_TEST_MONGODB_URI`,
`GROCY_UI_GALLERY=1` (the component gallery at `/ui-gallery` in a production build). Never set them
on a real installation.

The Docker Compose variables (`GROCY_PORT`, `GROCY_DATA`, `GROCY_UID`, ...) are listed in
[Deploying Grocy](../deploy.md#1-install).

## Data directory

| Path                          | Content                                                             |
| ----------------------------- | ------------------------------------------------------------------- |
| `config.json`                 | Settings (optional)                                                 |
| `settingoverrides/<NAME>.txt` | One setting per file (optional)                                     |
| `plugins/<Name>.mjs`          | Your [barcode lookup plugins](barcode-lookup-plugins.md) (optional) |
| `storage/`                    | Uploaded files, for example product pictures                        |
| `backups/`                    | Backups written by `grocy backup`                                   |

Everything else lives in MongoDB. A backup contains both (see
[Backup and restore](../deploy.md#5-backup-and-restore)). The server process must be able to write
`storage/` and `backups/`; `config.json`, `settingoverrides/` and `plugins/` only need to be
readable, and keeping them read-only is safer.
