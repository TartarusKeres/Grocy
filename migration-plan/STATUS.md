# Status board

> **Single source of truth for work-package status.** Edit only the row(s) of the WP you are claiming/working on, following [PROTOCOL.md](PROTOCOL.md).
> Statuses: `todo` · `in-progress` · `review` · `blocked` · `done` · `split` (replaced by sub-WPs) · `abandoned`. `Ready?` is not stored: a `todo` WP is ready when every dependency is `done`.
> Owner = agent id (or `human`). Updated = UTC date of the last change to the row.

## Phase 0 – Legacy oracle

| WP | Title | Size | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|
| [P0-01](work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md) | Legacy runner (PHP app, deterministic clock) | M | — | done | agent-3c9e | wp/P0-01-legacy-runner | 2026-12-11 |
| [P0-02](work-packages/P0-02-fixture-datasets-snapshots.md) | Fixture datasets & snapshots | L | P0-01 | in-progress | agent-75ab | wp/P0-02-fixtures | 2026-12-11 |
| [P0-03](work-packages/P0-03-contract-test-harness-record-verify.md) | Contract test harness (record & verify) | M | P0-01 | in-progress | agent-140c | wp/P0-03-contract-harness | 2026-12-11 |
| [P0-04](work-packages/P0-04-legacy-ui-capture-screenshots-behaviour-notes.md) | Legacy UI capture (screenshots & behaviour notes) | M | P0-01, P0-02 | todo | — | — | — |

## Phase 1 – Foundation

| WP | Title | Size | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|
| [P1-01](work-packages/P1-01-scaffold-web-next-js-typescript-tooling-ci.md) | Scaffold web/ (Next.js, TypeScript, tooling, CI) | M | — | done | agent-4094 | wp/P1-01-scaffold-web | 2026-12-11 |
| [P1-02](work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md) | Shared contracts, registries & full stub skeleton | L | P1-01 | in-progress | agent-c464 | wp/P1-02-contracts-stubs | 2026-12-11 |
| [GATE-1](work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md) | Human review: contracts, stubs and ADRs | S | P1-02 | todo | human | — | — |
| [P1-03](work-packages/P1-03-configuration-feature-flags-clock-logging.md) | Configuration, feature flags, clock & logging | M | P1-02 | todo | — | — | — |
| [P1-04](work-packages/P1-04-mongodb-data-layer-core-connection-ids-transacti.md) | MongoDB data layer core (connection, ids, transactions, repository, hook runner) | L | P1-02, P1-03 | todo | — | — | — |
| [P1-05](work-packages/P1-05-mongoose-models-a-master-data-stock-shopping-lis.md) | Mongoose models A: master data, stock, shopping list, caches | M | P1-04 | todo | — | — | — |
| [P1-06](work-packages/P1-06-mongoose-models-b-users-auth-recipes-meal-plan-c.md) | Mongoose models B: users/auth, recipes, meal plan, chores, batteries, tasks, equipment, userfields | M | P1-04 | todo | — | — | — |
| [P1-07](work-packages/P1-07-generic-query-engine-legacy-query-order-limit-of.md) | Generic query engine (legacy query/order/limit/offset syntax) | M | P1-02 | todo | — | — | — |
| [P1-08](work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) | API framework (route wrapper, errors, CORS, body parsing, sanitisation, entity exposure) | M | P1-02, P1-03, P1-07 | todo | — | — | — |
| [P1-09](work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md) | Authentication, sessions, API keys, permissions & request context | L | P1-03, P1-04, P1-06 | todo | — | — | — |
| [P1-10](work-packages/P1-10-localization-gettext-po-locale-resolution-format.md) | Localization (gettext .po), locale resolution & formatting | M | P1-02, P1-03 | todo | — | — | — |
| [P1-11](work-packages/P1-11-typed-api-client-openapi-types-fetch-client-tans.md) | Typed API client (OpenAPI types, fetch client, TanStack Query setup) | S | P1-02 | todo | — | — | — |
| [P1-12](work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) | Test infrastructure, fixture seeding & parity helpers | L | P1-04, P1-05, P1-06, P0-02, P0-03 | todo | — | — | — |
| [P1-13](work-packages/P1-13-design-system-application-shell.md) | Design system & application shell | L | P1-02, P1-03, P1-10 | todo | — | — | — |

## Phase 2 – Domain core (server)

| WP | Title | Size | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|
| [P2-01](work-packages/P2-01-users-user-settings-permission-administration.md) | Users, user settings & permission administration | M | GATE-1, P1-09, P1-10, P1-12 | todo | — | — | — |
| [P2-02](work-packages/P2-02-userfields-user-entities-user-objects.md) | Userfields, user entities & user objects | M | GATE-1, P1-09, P1-10, P1-12 | todo | — | — | — |
| [P2-03](work-packages/P2-03-quantity-units-conversion-engine.md) | Quantity units & conversion engine | L | GATE-1, P1-09, P1-10, P1-12 | todo | — | — | — |
| [P2-04](work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) | Products & barcodes (integrity rules, merge, copy) | L | GATE-1, P1-09, P1-10, P1-12, P2-03 | todo | — | — | — |
| [P2-05](work-packages/P2-05-stock-current-stock-read-models-queries.md) | Stock: current stock read models & queries | L | GATE-1, P1-09, P1-10, P1-12, P2-03, P2-04 | todo | — | — | — |
| [P2-06](work-packages/P2-06-stock-history-prices-journals-caches.md) | Stock: history, prices, journals & caches | L | GATE-1, P1-09, P1-10, P1-12, P2-05 | todo | — | — | — |
| [P2-07](work-packages/P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md) | Stock bookings I: purchase/add, inventory, edit entry, compact | L | GATE-1, P1-09, P1-10, P1-12, P2-02, P2-05, P2-06 | todo | — | — | — |
| [P2-08](work-packages/P2-08-stock-bookings-ii-consume-open-transfer-undo.md) | Stock bookings II: consume, open, transfer, undo | L | GATE-1, P1-09, P1-10, P1-12, P2-07, P2-09 | todo | — | — | — |
| [P2-09](work-packages/P2-09-shopping-lists.md) | Shopping lists | M | GATE-1, P1-09, P1-10, P1-12, P2-03, P2-05 | todo | — | — | — |
| [P2-10](work-packages/P2-10-recipes-resolution-read-models-integrity.md) | Recipes: resolution read models & integrity | L | GATE-1, P1-09, P1-10, P1-12, P2-03, P2-05, P2-06, P2-09 | todo | — | — | — |
| [P2-11](work-packages/P2-11-recipes-operations.md) | Recipes: operations | M | GATE-1, P1-09, P1-10, P1-12, P2-08, P2-09, P2-10 | todo | — | — | — |
| [P2-12](work-packages/P2-12-meal-plan.md) | Meal plan | M | GATE-1, P1-09, P1-10, P1-12, P2-10 | todo | — | — | — |
| [P2-13](work-packages/P2-13-chores.md) | Chores | L | GATE-1, P1-09, P1-10, P1-12, P2-01, P2-08 | todo | — | — | — |
| [P2-14](work-packages/P2-14-batteries.md) | Batteries | S | GATE-1, P1-09, P1-10, P1-12 | todo | — | — | — |
| [P2-15](work-packages/P2-15-tasks-equipment.md) | Tasks & equipment | S | GATE-1, P1-09, P1-10, P1-12 | todo | — | — | — |
| [P2-16](work-packages/P2-16-calendar-events-ical.md) | Calendar events & iCal | M | GATE-1, P1-09, P1-10, P1-12, P2-05, P2-12, P2-13, P2-14, P2-15 | todo | — | — | — |
| [P2-17](work-packages/P2-17-external-barcode-lookup-plugins.md) | External barcode lookup plugins | M | GATE-1, P1-09, P1-10, P1-12, P2-04 | todo | — | — | — |
| [P2-18](work-packages/P2-18-files-image-processing.md) | Files & image processing | M | GATE-1, P1-09, P1-10, P1-12 | todo | — | — | — |
| [P2-19](work-packages/P2-19-grocycode-barcode-images.md) | Grocycode & barcode images | M | GATE-1, P1-09, P1-10, P1-12 | todo | — | — | — |
| [P2-20](work-packages/P2-20-printing-label-printer-webhook-thermal-esc-pos-p.md) | Printing: label printer webhook & thermal (ESC/POS) printer | M | GATE-1, P1-09, P1-10, P1-12, P2-09, P2-19 | todo | — | — | — |
| [P2-21](work-packages/P2-21-system-info-changelog-fresh-install-bootstrap.md) | System info, changelog & fresh-install bootstrap | M | GATE-1, P1-09, P1-10, P1-12 | todo | — | — | — |

## Phase 3 – REST API (compatibility layer)

| WP | Title | Size | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|
| [P3-01](work-packages/P3-01-api-system-openapi.md) | API: system & OpenAPI | S | P1-08, P1-12, P0-03, P2-21, P1-10 | todo | — | — | — |
| [P3-02](work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) | API: generic entity endpoints (/objects, /userfields) | L | P1-08, P1-12, P0-03, P2-02, P1-07 | todo | — | — | — |
| [P3-03](work-packages/P3-03-api-users-user-settings.md) | API: users & user settings | M | P1-08, P1-12, P0-03, P2-01 | todo | — | — | — |
| [P3-04](work-packages/P3-04-api-stock-reads-stock-entry.md) | API: stock reads & stock entry | M | P1-08, P1-12, P0-03, P2-05, P2-06, P2-07, P2-19 | todo | — | — | — |
| [P3-05](work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) | API: stock bookings, undo, merge, copy | L | P1-08, P1-12, P0-03, P2-04, P2-07, P2-08, P2-19 | todo | — | — | — |
| [P3-06](work-packages/P3-06-api-printing-external-barcode-lookup.md) | API: printing & external barcode lookup | M | P1-08, P1-12, P0-03, P2-17, P2-20 | todo | — | — | — |
| [P3-07](work-packages/P3-07-api-shopping-list.md) | API: shopping list | S | P1-08, P1-12, P0-03, P2-09 | todo | — | — | — |
| [P3-08](work-packages/P3-08-api-recipes.md) | API: recipes | S | P1-08, P1-12, P0-03, P2-11 | todo | — | — | — |
| [P3-09](work-packages/P3-09-api-chores.md) | API: chores | S | P1-08, P1-12, P0-03, P2-13 | todo | — | — | — |
| [P3-10](work-packages/P3-10-api-batteries-tasks.md) | API: batteries & tasks | S | P1-08, P1-12, P0-03, P2-14, P2-15 | todo | — | — | — |
| [P3-11](work-packages/P3-11-api-files.md) | API: files | S | P1-08, P1-12, P0-03, P2-18 | todo | — | — | — |
| [P3-12](work-packages/P3-12-api-entity-matrix-permission-matrix-contract-cov.md) | API: entity matrix & permission matrix contract coverage | M | P1-08, P1-12, P0-03, P3-02, all P2 | todo | — | — | — |
| [P3-13](work-packages/P3-13-api-calendar-ical.md) | API: calendar (iCal) | S | P1-08, P1-12, P0-03, P2-16 | todo | — | — | — |

## Phase 4 – Shared UI components

| WP | Title | Size | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|
| [P4-01](work-packages/P4-01-datatable-component-replaces-datatables-net.md) | DataTable component (replaces DataTables.net) | L | P1-13, P1-11 | todo | — | — | — |
| [P4-02](work-packages/P4-02-form-kit-number-input.md) | Form kit & number input | M | P1-13 | todo | — | — | — |
| [P4-03](work-packages/P4-03-date-time-pickers-with-grocy-shortcuts.md) | Date/time pickers with Grocy shortcuts | M | P4-02 | todo | — | — | — |
| [P4-04](work-packages/P4-04-product-picker-barcode-workflows.md) | Product picker & barcode workflows | L | P4-02, P4-10, P2-19, P3-02, P3-04, P3-06 | todo | — | — | — |
| [P4-05](work-packages/P4-05-entity-pickers-location-shopping-location-recipe.md) | Entity pickers (location, shopping location, recipe, user) | S | P4-02, P3-02 | todo | — | — | — |
| [P4-06](work-packages/P4-06-product-amount-picker-qu-aware.md) | Product amount picker (QU aware) | M | P4-02, P3-02 | todo | — | — | — |
| [P4-07](work-packages/P4-07-product-card.md) | Product card | M | P4-09, P3-04 | todo | — | — | — |
| [P4-08](work-packages/P4-08-userfields-form-display-components.md) | Userfields form & display components | M | P4-02, P4-03, P3-02, P3-11 | todo | — | — | — |
| [P4-09](work-packages/P4-09-charts-rich-text.md) | Charts & rich text | M | P1-13 | todo | — | — | — |
| [P4-10](work-packages/P4-10-camera-barcode-scanner.md) | Camera barcode scanner | M | P1-13 | todo | — | — | — |
| [P4-11](work-packages/P4-11-page-templates-ux-patterns.md) | Page templates & UX patterns | M | P4-01, P4-02 | todo | — | — | — |
| [P4-12](work-packages/P4-12-chore-battery-calendar-cards.md) | Chore, battery & calendar cards | S | P1-13, P3-09, P3-10 | todo | — | — | — |

## Phase 5 – UI pages

| WP | Title | Size | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|
| [P5-01](work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) | Pages: login, about, API docs, API keys, barcode scanner testing | M | P4-11, P3-01, P1-09, P2-21, P4-10 | todo | — | — | — |
| [P5-02](work-packages/P5-02-pages-users-permissions-sessions-user-settings.md) | Pages: users, permissions, sessions, user settings | M | P4-11, P3-03, P4-01 | todo | — | — | — |
| [P5-03](work-packages/P5-03-pages-userfields-user-entities-user-objects.md) | Pages: userfields, user entities, user objects | M | P4-11, P3-02, P4-08 | todo | — | — | — |
| [P5-04](work-packages/P5-04-pages-locations-shopping-locations-product-group.md) | Pages: locations, shopping locations, product groups, quantity units, conversions | M | P4-11, P3-02, P4-01 | todo | — | — | — |
| [P5-05](work-packages/P5-05-pages-products-list-product-barcode-form.md) | Pages: products list & product barcode form | M | P4-11, P3-02, P3-05, P4-06 | todo | — | — | — |
| [P5-06](work-packages/P5-06-page-product-form.md) | Page: product form | L | P4-11, P3-02, P3-06, P3-11, P4-05, P4-06, P4-08, P4-09 | todo | — | — | — |
| [P5-07](work-packages/P5-07-pages-stock-overview-stock-entries-entry-form-la.md) | Pages: stock overview, stock entries, entry form, label, location content sheet, stock settings | L | P4-11, P3-04, P3-05, P3-07, P4-04, P4-07 | todo | — | — | — |
| [P5-08](work-packages/P5-08-page-purchase.md) | Page: purchase | L | P4-11, P4-03, P4-04, P4-06, P4-07, P3-05, P3-06, P3-07 | todo | — | — | — |
| [P5-09](work-packages/P5-09-page-consume.md) | Page: consume | L | P4-11, P4-04, P4-06, P4-07, P3-05 | todo | — | — | — |
| [P5-10](work-packages/P5-10-pages-transfer-inventory.md) | Pages: transfer & inventory | L | P4-11, P4-03, P4-04, P4-06, P4-07, P3-05 | todo | — | — | — |
| [P5-11](work-packages/P5-11-pages-stock-journal-journal-summary-spendings-re.md) | Pages: stock journal, journal summary, spendings report | M | P4-11, P3-04, P3-05, P4-09 | todo | — | — | — |
| [P5-12](work-packages/P5-12-pages-shopping-list-list-form-item-form-settings.md) | Pages: shopping list, list form, item form, settings | L | P4-11, P3-07, P3-06, P4-04, P4-06, P4-07, P4-12 | todo | — | — | — |
| [P5-13](work-packages/P5-13-page-recipes-overview.md) | Page: recipes overview | L | P4-11, P3-08, P3-02, P4-09 | todo | — | — | — |
| [P5-14](work-packages/P5-14-pages-recipe-form-ingredient-form-recipe-setting.md) | Pages: recipe form, ingredient form, recipe settings | M | P4-11, P3-08, P3-02, P3-11, P4-04, P4-06, P4-09 | todo | — | — | — |
| [P5-15](work-packages/P5-15-pages-meal-plan-sections.md) | Pages: meal plan & sections | L | P4-11, P3-02, P3-08, P4-05 | todo | — | — | — |
| [P5-16](work-packages/P5-16-pages-chores-overview-tracking-journal-list-form.md) | Pages: chores (overview, tracking, journal, list, form, settings) | L | P4-11, P3-09, P3-02, P4-03, P4-04, P4-12 | todo | — | — | — |
| [P5-17](work-packages/P5-17-pages-batteries-overview-tracking-journal-list-f.md) | Pages: batteries (overview, tracking, journal, list, form, settings) | M | P4-11, P3-10, P3-02, P4-12 | todo | — | — | — |
| [P5-18](work-packages/P5-18-pages-tasks-task-form-categories-settings.md) | Pages: tasks, task form, categories, settings | M | P4-11, P3-10, P3-02, P4-03 | todo | — | — | — |
| [P5-19](work-packages/P5-19-pages-equipment.md) | Pages: equipment | S | P4-11, P3-02, P3-11, P4-09 | todo | — | — | — |
| [P5-20](work-packages/P5-20-page-calendar.md) | Page: calendar | M | P4-11, P3-13 | todo | — | — | — |

## Phase 6 – Cross-cutting features

| WP | Title | Size | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|
| [P6-01](work-packages/P6-01-client-runtime-behaviours-web-manifest.md) | Client runtime behaviours & web manifest | M | P1-13, P3-01, P3-06 | todo | — | — | — |
| [P6-02](work-packages/P6-02-ldap-authentication-provider.md) | LDAP authentication provider | S | P1-09 | todo | — | — | — |
| [P6-03](work-packages/P6-03-demo-mode-demo-data-generator.md) | Demo mode & demo data generator | M | P1-10, all P2 | todo | — | — | — |

## Phase 7 – Data migration & operations

| WP | Title | Size | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|
| [P7-01](work-packages/P7-01-sqlite-mongodb-importer.md) | SQLite -> MongoDB importer | L | P1-12, P2-03, P2-06, P2-18, P2-21 | todo | — | — | — |
| [P7-02](work-packages/P7-02-config-php-conversion-settings-compatibility.md) | config.php conversion & settings compatibility | S | P1-03 | todo | — | — | — |
| [P7-03](work-packages/P7-03-docker-compose-backups-upgrades.md) | Docker, compose, backups & upgrades | M | P1-01, P1-04, P7-01 | todo | — | — | — |
| [P7-04](work-packages/P7-04-documentation-admin-developer.md) | Documentation (admin & developer) | M | P7-01, P7-02, P7-03, P2-17 | todo | — | — | — |

## Phase 8 – Verification & cutover

| WP | Title | Size | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|
| [P8-01](work-packages/P8-01-full-api-compatibility-verification.md) | Full API compatibility verification | M | all P3 | todo | — | — | — |
| [P8-02](work-packages/P8-02-cross-domain-e2e-journeys.md) | Cross-domain E2E journeys | M | all P5 | todo | — | — | — |
| [P8-03](work-packages/P8-03-performance-large-datasets.md) | Performance & large datasets | M | P7-01, all P3 | todo | — | — | — |
| [P8-04](work-packages/P8-04-security-review-permission-coverage.md) | Security review & permission coverage | M | all P3, all P5 | todo | — | — | — |
| [P8-05](work-packages/P8-05-ux-accessibility-responsive-review.md) | UX, accessibility & responsive review | M | all P5 | todo | — | — | — |
| [GATE-2](work-packages/GATE-2-human-go-no-go-for-cutover.md) | Human go/no-go for cutover | S | P8-01, P8-02, P8-03, P8-04, P8-05, P6-01, P6-02, P6-03, P7-01, P7-02, P7-03, P7-04 | todo | human | — | — |
| [P8-06](work-packages/P8-06-cutover-remove-php-relocate-shared-assets-finali.md) | Cutover: remove PHP, relocate shared assets, finalize repo | L | GATE-2 | todo | — | — | — |

## Fixes & discovered work

Rows for `FIX-NNN` and other discovered WPs (PROTOCOL section 8). Keep in creation order.

| WP | Title | Size | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|
| _(none yet)_ | | | | | | | |
