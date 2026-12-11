# How the legacy PHP app works

Read this once, before your first WP, if you do not know the codebase.

## Request lifecycle

1. **`public/index.php`.** Resolves `GROCY_DATAPATH` (env, `$_SERVER`, or `embedded.txt` for the Windows desktop build) and sets `GROCY_IS_EMBEDDED_INSTALL`.
2. **`app.php`.**
   - Loads `data/config.php`, then `config-dist.php`. `Setting()` defines `GROCY_*` constants only if they are not yet defined, and override files and environment variables win.
   - Validates the config.
   - Clears the view cache and redirects to `/` when the version, base URL or base path changed. **Migrations run on the `/` route.**
3. **Slim 4 app.**
   - PHP-DI container.
   - Middleware order: error middleware → routing → body parsing → auth middleware (`GROCY_AUTH_CLASS`) → locale middleware.
   - Routes come from `routes.php`. The `/api` group adds `JsonMiddleware` and `CorsMiddleware`.
4. **Auth middleware** (`middleware/Auth/BaseAuthMiddleware.php`).
   - The `root` and `login` routes are public.
   - dev/demo/prerelease/embedded/`DISABLE_AUTH` use the default user.
   - Otherwise the concrete middleware authenticates and **defines `GROCY_USER_ID`** (a global constant, read everywhere).
5. **Controllers.**
   - UI controllers (`controllers/*Controller.php`) query the DB through LessQL and render Blade views (`views/*.blade.php`) inside `views/layout/default.blade.php`. The layout bootstraps the `Grocy` global JS object with settings, permissions, feature flags and translations. Each page loads `public/viewjs/<view>.js` (jQuery).
   - API controllers (`controllers/Api/*`) call services and return JSON.
6. **Services** (`services/*.php`). Singletons (`GetInstance()`) holding the business logic. They use LessQL (`$this->getDatabase()->table()->where(...)`) and raw SQL. `StockService` (1.9k lines) is the core.
7. **Database.** One SQLite file. **Much of the logic is in SQL:**
   - 45 views compute current stock, missing products, prices, chores schedules, recipe fulfillment and more;
   - 58 triggers enforce integrity, cascade deletes and maintain the `cache__*` tables.
   - `DatabaseService` registers the PHP-implemented SQL functions `regexp`, `grocy_user_setting` and `ceil`.
8. **Errors.** `ExceptionController` returns JSON `{error_message, error_details}` for `/api` paths and error pages (404/403/500) otherwise.

## Frontend

- Bootstrap 4 + jQuery. Each page has its own JS file. Shared components live in `public/viewjs/components/*.js` and their Blade partials in `views/components/*.blade.php`.
- The frontend writes **through the public REST API** (`Grocy.Api.Get/Post/Put/Delete`). It reads mostly through server-rendered data, plus API calls for dynamic parts (product details etc.).
- Many edit forms open inside **iframes in bootbox dialogs** (`?embedded`). Workflows chain pages through query parameters (`?flow=…&returnto=…`).
- Translations are passed to JS as gettext JSON (`Grocy.LocalizationStrings`) and used with `__t` and `__n`.
- DataTables state (column order, visibility, grouping) is stored in user settings.

## Important concepts

| Concept | Meaning |
|---|---|
| Quantity units (QU) | Every product has stock, purchase, consume and price QUs. Conversions can be default (global) or product-specific and are resolved transitively (`quantity_unit_conversions_resolved`). |
| Stock entries | Rows in `stock`. Each has a `stock_id` (a stable id across bookings), an amount, a due date (`best_before_date`), an opened flag, a location and a price. |
| Stock log | Rows in `stock_log`. Every booking writes rows with a `transaction_id` (groups the rows of one booking) and a `correlation_id` (links related bookings such as transfer from/to). Undo marks rows `undone` and restores stock. |
| Parent/child products | Child products can be consumed for a parent ("substitution"); min stock can be cumulated over children. |
| Grocycode | `grcy:p:<productId>`, `grcy:p:<productId>:<stockId>`, `grcy:c:<choreId>`, `grcy:b:<batteryId>`, `grcy:r:<recipeId>`. Printed as 1D or 2D barcodes. See `docs/grocycode.md`. |
| Userfields | Custom fields per entity (`userfields` + `userfield_values`). Userentities/userobjects are fully user-defined entities. |
| Meal plan internal recipes | Triggers create hidden recipes per day and week so that the meal plan can reuse the recipe fulfillment logic. |
| Feature flags | `FEATURE_FLAG_*` settings hide whole areas: UI, routes and menu. |
| Due date `2999-12-31` | Means "never overdue". |
