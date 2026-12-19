# Releases

[<- README](README.md) · [STATUS.md](STATUS.md) · [ADR-011](decisions/ADR-011-scope-reduction.md)

Work is delivered in releases, not phases. Phases still group WPs by kind of work; releases decide **order**: everything needed for a working base version comes first, optional features follow as independent upgrades, hardening and PHP removal come last. `mp ready` ranks by release first, so agents pick base-version work before anything else.

| Release | What the household gets | Ends with |
|---|---|---|
| `base` | Login, users and permissions, master data (locations, quantity units and conversions, product groups, shopping locations), products and barcodes, stock (overview, entries, purchase, consume, transfer, inventory, journal, spendings report), shopping lists, Docker deploy with backups | **GATE-BASE**: the human runs it on the home server and decides go-live |
| `B1` Files & pictures | Product and recipe pictures, file uploads | merge of the last B1 WP |
| `B2` Recipes & meal plan | Recipes (nesting, fulfilment), meal plan | merge of the last B2 WP |
| `B3` Chores | Chores with tracking, assignments and product consumption | merge of the last B3 WP |
| `B4` Barcode extras | External barcode lookup plugins, camera scanning, grocycode images and stock entry labels | merge of the last B4 WP |
| `B5` Runtime behaviours | Auto reload on DB change, wake lock, sounds, header clock, custom CSS/JS, PWA manifest | merge of the last B5 WP |
| `C` Hardening & cutover | Full E2E and security review, performance smoke check, UX review, docs, PHP removal | **GATE-2**, then P8-06 |

Rules:

- A WP may only depend on WPs of its own or an earlier release (`mp lint` checks this).
- Every release is deployable on its own: features of later releases stay behind their feature flags and the "not migrated" placeholder until their release lands.
- Dropped features (ADR-011) are not in any release: languages other than English, batteries, tasks, equipment, calendar/iCal, LDAP, label and thermal printing, demo mode, userfields and user entities, third-party API compatibility, SQLite import and config.php conversion.

## Work per release

Generated from STATUS.md by `mp graph`.

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
### Base version

1 of 63 WPs left (S 1 · M 0 · L 0; opus 1).

| WP | Title | Size | Model | Effort | Status |
|---|---|---|---|---|---|
| [P0-01](work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md) | Legacy runner (PHP app, deterministic clock) | M | — | — | done |
| [P0-02](work-packages/P0-02-fixture-datasets-snapshots.md) | Fixture datasets & snapshots | L | — | — | done |
| [P0-03](work-packages/P0-03-contract-test-harness-record-verify.md) | Contract test harness (record & verify) | M | — | — | done |
| [P0-04a](work-packages/P0-04a-legacy-ui-capture-base-pages.md) | Legacy UI capture: base-version pages (text notes, few screenshots) | M | haiku | medium | done |
| [P1-01](work-packages/P1-01-scaffold-web-next-js-typescript-tooling-ci.md) | Scaffold web/ (Next.js, TypeScript, tooling, CI) | M | — | — | done |
| [P1-02](work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md) | Shared contracts, registries & full stub skeleton | L | — | — | done |
| [GATE-1](work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md) | Human review: contracts, stubs and ADRs | S | human | — | done |
| [P1-03](work-packages/P1-03-configuration-feature-flags-clock-logging.md) | Configuration, feature flags, clock & logging | M | sonnet | medium | done |
| [P1-04](work-packages/P1-04-mongodb-data-layer-core-connection-ids-transacti.md) | MongoDB data layer core (connection, ids, transactions, repository, hook runner) | L | opus | xhigh | done |
| [P1-05](work-packages/P1-05-mongoose-models-a-master-data-stock-shopping-lis.md) | Mongoose models A: master data, stock, shopping list, caches | M | opus | xhigh | done |
| [P1-06](work-packages/P1-06-mongoose-models-b-users-auth-recipes-meal-plan-c.md) | Mongoose models B: users/auth, recipes, meal plan, chores | M | opus | xhigh | done |
| [P1-07](work-packages/P1-07-generic-query-engine-legacy-query-order-limit-of.md) | Generic query engine (filter/order/limit/offset for /objects) | S | sonnet | medium | done |
| [P1-08](work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) | API framework (route wrapper, errors, body parsing, sanitisation, entity exposure) | M | sonnet | medium | done |
| [P1-09](work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md) | Authentication, sessions, permissions & request context | M | opus | xhigh | done |
| [P1-10](work-packages/P1-10-localization-gettext-po-locale-resolution-format.md) | English strings & formatting | S | opus | xhigh | done |
| [P1-11](work-packages/P1-11-typed-api-client-openapi-types-fetch-client-tans.md) | Typed API client (OpenAPI types, fetch client, TanStack Query setup) | S | sonnet | low | done |
| [P1-12](work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) | Test infrastructure, fixture seeding & parity helpers | M | opus | xhigh | done |
| [P1-13](work-packages/P1-13-design-system-application-shell.md) | Design system & application shell | L | opus | xhigh | done |
| [P2-01](work-packages/P2-01-users-user-settings-permission-administration.md) | Users, user settings & permission administration (+ API, merged P3-03) | L | opus | xhigh | done |
| [P2-03](work-packages/P2-03-quantity-units-conversion-engine.md) | Quantity units & conversion engine | L | opus | xhigh | done |
| [P2-04](work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) | Products & barcodes (integrity rules, merge, copy) | L | opus | xhigh | done |
| [P2-05](work-packages/P2-05-stock-current-stock-read-models-queries.md) | Stock: current stock read models & queries | L | opus | xhigh | done |
| [P2-06](work-packages/P2-06-stock-history-prices-journals-caches.md) | Stock: history, prices, journals & caches | L | opus | xhigh | done |
| [P2-07](work-packages/P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md) | Stock bookings I: purchase/add, inventory, edit entry, compact | L | opus | xhigh | done |
| [P2-08](work-packages/P2-08-stock-bookings-ii-consume-open-transfer-undo.md) | Stock bookings II: consume, open, transfer, undo | L | opus | xhigh | done |
| [P2-09](work-packages/P2-09-shopping-lists.md) | Shopping lists (+ API, merged P3-07) | L | opus | xhigh | done |
| [P2-19a](work-packages/P2-19a-grocycode-parse-format.md) | Grocycode parse & format | S | opus | xhigh | done |
| [P2-21](work-packages/P2-21-system-info-changelog-fresh-install-bootstrap.md) | System info, changelog & fresh-install bootstrap (+ system API, merged P3-01) | L | opus | xhigh | done |
| [P3-02](work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) | API: generic entity endpoints (/objects) | M | opus | xhigh | done |
| [P3-04](work-packages/P3-04-api-stock-reads-stock-entry.md) | API: stock reads & stock entry | M | opus | xhigh | done |
| [P3-05](work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) | API: stock bookings, undo, merge, copy | M | opus | xhigh | done |
| [P4-01](work-packages/P4-01-datatable-component-replaces-datatables-net.md) | DataTable component (replaces DataTables.net) | L | opus | xhigh | done |
| [P4-02](work-packages/P4-02-form-kit-number-input.md) | Form kit & number input | M | opus | xhigh | done |
| [P4-03](work-packages/P4-03-date-time-pickers-with-grocy-shortcuts.md) | Date/time pickers with Grocy shortcuts | M | opus | xhigh | done |
| [P4-04](work-packages/P4-04-product-picker-barcode-workflows.md) | Product picker & barcode workflows | L | opus | xhigh | done |
| [P4-05](work-packages/P4-05-entity-pickers-location-shopping-location-recipe.md) | Entity pickers (location, shopping location, recipe, user) | S | opus | xhigh | done |
| [P4-06](work-packages/P4-06-product-amount-picker-qu-aware.md) | Product amount picker (QU aware) | M | opus | xhigh | done |
| [P4-07](work-packages/P4-07-product-card.md) | Product card | M | opus | xhigh | done |
| [P4-09](work-packages/P4-09-charts-rich-text.md) | Charts & rich text | M | opus | xhigh | done |
| [P4-11](work-packages/P4-11-page-templates-ux-patterns.md) | Page templates & UX patterns | M | opus | xhigh | done |
| [P5-01](work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) | Pages: login, about | S | opus | xhigh | done |
| [P5-02](work-packages/P5-02-pages-users-permissions-sessions-user-settings.md) | Pages: users, permissions, sessions, user settings | M | opus | xhigh | done |
| [P5-04](work-packages/P5-04-pages-locations-shopping-locations-product-group.md) | Pages: locations, shopping locations, product groups, quantity units, conversions | M | opus | xhigh | done |
| [P5-05](work-packages/P5-05-pages-products-list-product-barcode-form.md) | Pages: products list & product barcode form | M | opus | xhigh | done |
| [P5-06](work-packages/P5-06-page-product-form.md) | Page: product form | L | opus | xhigh | done |
| [P5-07](work-packages/P5-07-pages-stock-overview-stock-entries-entry-form-la.md) | Pages: stock overview, stock entries, entry form, location content sheet, stock settings | L | opus | xhigh | done |
| [P5-08](work-packages/P5-08-page-purchase.md) | Page: purchase | L | opus | xhigh | done |
| [P5-09](work-packages/P5-09-page-consume.md) | Page: consume | L | opus | xhigh | done |
| [P5-10](work-packages/P5-10-pages-transfer-inventory.md) | Pages: transfer & inventory | L | opus | xhigh | done |
| [P5-11](work-packages/P5-11-pages-stock-journal-journal-summary-spendings-re.md) | Pages: stock journal, journal summary, spendings report | M | opus | xhigh | done |
| [P5-12](work-packages/P5-12-pages-shopping-list-list-form-item-form-settings.md) | Pages: shopping list, list form, item form, settings | L | opus | xhigh | done |
| [P7-03](work-packages/P7-03-docker-compose-backups-upgrades.md) | Docker, compose & backups | M | opus | xhigh | done |
| [P7-04a](work-packages/P7-04a-deployment-guide-base.md) | Deployment guide (base version) | S | opus | xhigh | done |
| [P8-02a](work-packages/P8-02a-e2e-journeys-base.md) | E2E journeys: base version | M | opus | xhigh | done |
| [P8-04a](work-packages/P8-04a-security-smoke-review-base.md) | Security smoke review: base version | M | opus | xhigh | done |
| [GATE-BASE](work-packages/GATE-BASE-human-go-no-go-base-version.md) | Human go/no-go: base version live | S | human | — | todo |
| [FIX-001](work-packages/FIX-001-verify-base-ui-capture-notes.md) | Verify base UI capture notes against the runner | M | sonnet | medium | done |
| [FIX-002](work-packages/FIX-002-toolchain-follow-ups.md) | Toolchain follow-ups: API type generation scripts, harness CI | S | opus | xhigh | done |
| [FIX-004](work-packages/FIX-004-docker-image-version-json-changelog.md) | Ship version.json and changelog/ in the Docker image | S | opus | xhigh | done |
| [FIX-005](work-packages/FIX-005-standalone-traces-whole-project.md) | Stop next build tracing the whole project into the standalone output | S | opus | xhigh | done |
| [FIX-006](work-packages/FIX-006-csrf-guard-unsafe-api-methods.md) | Reject cross-origin writes to the cookie-authenticated API | S | opus | xhigh | done |
| [FIX-010](work-packages/FIX-010-stock-journal-empty-name-crash.md) | Stock journal pages crash on a product with an empty name | S | opus | xhigh | done |
| [FIX-011](work-packages/FIX-011-external-lookup-empty-product-name.md) | External barcode lookup creates products without a name | S | opus | xhigh | done |
| [FIX-012](work-packages/FIX-012-upc-a-leading-zero-and-scan-camera-options.md) | UPC-A barcodes gain a leading 0 when scanned; camera options on /scan | S | opus | xhigh | done |
| [FIX-013](work-packages/FIX-013-zxing-wasm-camera-fallback.md) | Camera scanning fallback: zxing-wasm instead of @zxing/browser | S | opus | xhigh | todo |

### B1 · Files & pictures

0 of 2 WPs left (S 0 · M 0 · L 0; —).

| WP | Title | Size | Model | Effort | Status |
|---|---|---|---|---|---|
| [P0-04b](work-packages/P0-04b-legacy-ui-capture-upgrade-pages.md) | Legacy UI capture: upgrade pages | S | haiku | medium | done |
| [P2-18](work-packages/P2-18-files-image-processing.md) | Files & image processing (+ API, merged P3-11) | L | opus | xhigh | done |

### B2 · Recipes & meal plan

0 of 7 WPs left (S 0 · M 0 · L 0; —).

| WP | Title | Size | Model | Effort | Status |
|---|---|---|---|---|---|
| [P2-10](work-packages/P2-10-recipes-resolution-read-models-integrity.md) | Recipes: resolution read models & integrity | L | opus | xhigh | done |
| [P2-11](work-packages/P2-11-recipes-operations.md) | Recipes: operations | M | opus | xhigh | done |
| [P2-12](work-packages/P2-12-meal-plan.md) | Meal plan | M | opus | xhigh | done |
| [P3-08](work-packages/P3-08-api-recipes.md) | API: recipes | S | opus | xhigh | done |
| [P5-13](work-packages/P5-13-page-recipes-overview.md) | Page: recipes overview | L | opus | xhigh | done |
| [P5-14](work-packages/P5-14-pages-recipe-form-ingredient-form-recipe-setting.md) | Pages: recipe form, ingredient form, recipe settings | M | opus | xhigh | done |
| [P5-15](work-packages/P5-15-pages-meal-plan-sections.md) | Pages: meal plan & sections | L | opus | xhigh | done |

### B3 · Chores

0 of 4 WPs left (S 0 · M 0 · L 0; —).

| WP | Title | Size | Model | Effort | Status |
|---|---|---|---|---|---|
| [P2-13](work-packages/P2-13-chores.md) | Chores | L | opus | xhigh | done |
| [P3-09](work-packages/P3-09-api-chores.md) | API: chores | S | opus | xhigh | done |
| [P4-12](work-packages/P4-12-chore-battery-calendar-cards.md) | Chore card | S | opus | xhigh | done |
| [P5-16](work-packages/P5-16-pages-chores-overview-tracking-journal-list-form.md) | Pages: chores (overview, tracking, journal, list, form, settings) | L | opus | xhigh | done |

### B4 · Barcode extras

0 of 5 WPs left (S 0 · M 0 · L 0; —).

| WP | Title | Size | Model | Effort | Status |
|---|---|---|---|---|---|
| [P2-17](work-packages/P2-17-external-barcode-lookup-plugins.md) | External barcode lookup plugins | M | opus | xhigh | done |
| [P2-19b](work-packages/P2-19b-grocycode-barcode-images-label-page.md) | Grocycode & barcode images, stock entry label page | M | opus | xhigh | done |
| [P3-06](work-packages/P3-06-api-printing-external-barcode-lookup.md) | API: external barcode lookup | S | opus | xhigh | done |
| [P4-10](work-packages/P4-10-camera-barcode-scanner.md) | Camera barcode scanner & barcode extras in the product picker | M | opus | xhigh | done |
| [ADD-001](work-packages/ADD-001-quick-scan-page.md) | Quick scan page for back-to-back stock actions | L | opus | xhigh | done |

### B5 · Runtime behaviours

0 of 1 WPs left (S 0 · M 0 · L 0; —).

| WP | Title | Size | Model | Effort | Status |
|---|---|---|---|---|---|
| [P6-01](work-packages/P6-01-client-runtime-behaviours-web-manifest.md) | Client runtime behaviours & web manifest | M | opus | xhigh | done |

### C · Hardening & cutover

2 of 11 WPs left (S 0 · M 1 · L 1; opus 2).

| WP | Title | Size | Model | Effort | Status |
|---|---|---|---|---|---|
| [P7-04b](work-packages/P7-04b-documentation-admin-developer.md) | Documentation (admin & developer) | S | opus | xhigh | done |
| [P8-02b](work-packages/P8-02b-e2e-journeys-upgrades.md) | E2E journeys: upgrades | M | opus | xhigh | done |
| [P8-03](work-packages/P8-03-performance-large-datasets.md) | Performance smoke check | S | opus | xhigh | done |
| [P8-04b](work-packages/P8-04b-security-review-full.md) | Security review & permission coverage (full) | M | opus | xhigh | done |
| [P8-05](work-packages/P8-05-ux-accessibility-responsive-review.md) | UX, accessibility & responsive review | M | opus | xhigh | done |
| [GATE-2](work-packages/GATE-2-human-go-no-go-for-cutover.md) | Human go/no-go for cutover | S | human | — | todo |
| [P8-06](work-packages/P8-06-cutover-remove-php-relocate-shared-assets-finali.md) | Cutover: remove PHP, relocate shared assets, finalize repo | L | opus | xhigh | todo |
| [FIX-003](work-packages/FIX-003-stock-write-round-trips.md) | Cut MongoDB round trips of stock bookings and product details | S | opus | xhigh | done |
| [FIX-007](work-packages/FIX-007-auth-hardening-follow-ups.md) | Auth hardening: login throttling, proxy header trust, cookie and response headers | M | opus | xhigh | done |
| [FIX-008](work-packages/FIX-008-accessibility-fixes-from-ux-review.md) | Accessibility fixes from the UX review | M | opus | xhigh | done |
| [FIX-009](work-packages/FIX-009-phone-ergonomics-touch-targets-filters.md) | Phone ergonomics: touch targets and collapsible filters | M | opus | xhigh | done |
| [ADD-002](work-packages/ADD-002-back-navigation.md) | Back navigation: a way back from every second-level screen | M | opus | xhigh | todo |

### Dropped or merged (ADR-011)

[P2-02](work-packages/P2-02-userfields-user-entities-user-objects.md), [P2-14](work-packages/P2-14-batteries.md), [P2-15](work-packages/P2-15-tasks-equipment.md), [P2-16](work-packages/P2-16-calendar-events-ical.md), [P2-20](work-packages/P2-20-printing-label-printer-webhook-thermal-esc-pos-p.md), [P3-01](work-packages/P3-01-api-system-openapi.md), [P3-03](work-packages/P3-03-api-users-user-settings.md), [P3-07](work-packages/P3-07-api-shopping-list.md), [P3-10](work-packages/P3-10-api-batteries-tasks.md), [P3-11](work-packages/P3-11-api-files.md), [P3-12](work-packages/P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P3-13](work-packages/P3-13-api-calendar-ical.md), [P4-08](work-packages/P4-08-userfields-form-display-components.md), [P5-03](work-packages/P5-03-pages-userfields-user-entities-user-objects.md), [P5-17](work-packages/P5-17-pages-batteries-overview-tracking-journal-list-f.md), [P5-18](work-packages/P5-18-pages-tasks-task-form-categories-settings.md), [P5-19](work-packages/P5-19-pages-equipment.md), [P5-20](work-packages/P5-20-page-calendar.md), [P6-02](work-packages/P6-02-ldap-authentication-provider.md), [P6-03](work-packages/P6-03-demo-mode-demo-data-generator.md), [P7-01](work-packages/P7-01-sqlite-mongodb-importer.md), [P7-02](work-packages/P7-02-config-php-conversion-settings-compatibility.md), [P8-01](work-packages/P8-01-full-api-compatibility-verification.md)
<!-- mp:generated:end -->
